import { AudioDirector } from './audioDirector.js';
import { SpeechController } from './speechController.js';
import { StageDirector } from './stageDirector.js';

const SESSION_STORAGE_KEY = 'altp_2026_active_session_id';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const MILESTONES = new Set([5, 10, 15]);

const $ = (id) => document.getElementById(id);

function formatVnd(amount) {
  if (!amount || amount <= 0) return '0 đồng';
  return `${Number(amount).toLocaleString('vi-VN')} đồng`;
}

function formatVndUpper(amount) {
  if (!amount || amount <= 0) return '0 ĐỒNG';
  return `${Number(amount).toLocaleString('vi-VN')} ĐỒNG`;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

class AltpApp {
  constructor() {
    this.state = null;
    this.sessionId = null;
    this.busy = false;
    this.reqSeq = 0;
    this.ladderOpen = false;
    this.introTimeout = null;
    this.lifelineTimerInterval = null;
    this.lifelineSecondsLeft = 0;
    this.silenceTimer = null;
    this.silenceNudgedQuestion = null;
    this.lastUnlockedWiseNotified = false;
    this.pendingTranscript = null;
    this.toastTimer = null;

    this.audio = new AudioDirector();
    this.stage = new StageDirector($('stageCanvas'), $('broadcastFrame'));
    this.speech = new SpeechController(this.audio, {
      onSpeakingChange: (speaking, role) => this.handleSpeakingVisual(speaking, role),
      onListeningChange: (listening, paused) => this.handleListeningVisual(listening, paused),
      onAiRecordingChange: (recording, level) => this.handleAiRecordingVisual(recording, level),
      onInterim: (text) => this.handleInterimPreview(text),
      onTranscript: (text) => this.handleVoiceTranscript(text),
      onStatus: (label, kind) => this.setStatusPill(label, kind),
      onTtsSource: (info) => this.handleTtsSourceInfo(info)
    });

    this.bindEvents();
    this.syncAudioSlidersFromPrefs();
    this.initApp();
  }

  async initApp() {
    this.renderPrizeLadder(null);
    await this.refreshHealthStatus();
    await this.checkResumableSession();
  }

  // ==================== API HELPER ====================

  async api(path, { method = 'GET', body = null } = {}) {
    const opts = { method, headers: {} };
    if (body !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    const data = await res.json().catch(() => ({ ok: false, error: 'Phản hồi máy chủ không hợp lệ.' }));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.error || `Lỗi máy chủ (${res.status})`);
      err.status = res.status;
      err.code = data.code || null;
      throw err;
    }
    return data;
  }

  async refreshHealthStatus() {
    try {
      const health = await this.api('/api/health');
      const pill = $('aiEnginePill');
      const detail = $('geminiStatusDetail');
      if (health.chat?.configured) {
        pill.textContent = `Gemini AI · ${health.tts?.hostVoice || 'Algenib'}`;
        pill.className = 'ai-pill connected';
        detail.textContent = `Đã kết nối Gemini (${health.chat.activeModel} · TTS: ${health.tts.ttsModel}, giọng MC: ${health.tts.hostVoice}). Kho âm thanh: ${health.audioFilesCount} tệp gốc.`;
      } else {
        pill.textContent = 'Hội thoại dự phòng (Chưa có Key)';
        pill.className = 'ai-pill fallback';
        detail.textContent = `Chưa cấu hình GEMINI_API_KEY — hệ thống đang chạy chế độ hội thoại tiếng Việt dự phòng & giọng đọc trình duyệt. Bạn có thể dán API Key bên dưới để bật Gemini hội thoại + Gemini TTS. Kho âm thanh: ${health.audioFilesCount} tệp gốc.`;
      }
      if (health.tts?.hostVoice) {
        $('selectHostVoice').value = health.tts.hostVoice;
      }
    } catch {
      $('aiEnginePill').textContent = 'Mất kết nối server';
    }
  }

  async checkResumableSession() {
    const savedId = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!savedId) return;
    try {
      const res = await this.api(`/api/session/${savedId}`);
      if (res.state && res.state.phase !== 'LOBBY' && res.state.phase !== 'SUMMARY') {
        $('resumeBanner').classList.remove('hidden');
        this.resumableSessionId = savedId;
        this.resumableState = res.state;
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }

  // ==================== BIND EVENTS ====================

  bindEvents() {
    // Lobby
    $('profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.startNewShowFromLobby();
    });

    $('btnResumeSession').addEventListener('click', () => this.resumeSavedShow());
    $('btnDiscardSession').addEventListener('click', () => {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      $('resumeBanner').classList.add('hidden');
      this.resumableSessionId = null;
    });

    $('btnLobbySettings').addEventListener('click', () => this.openSettingsModal());
    $('btnSkipIntro').addEventListener('click', () => this.finishIntroAndEnterSeat());

    // Topbar utilities
    $('btnToggleLadder').addEventListener('click', () => this.setLadderOpen(!this.ladderOpen));
    $('btnOpenTranscript').addEventListener('click', () => {
      this.renderTranscript();
      $('transcriptDrawer').classList.remove('hidden');
    });
    $('btnCloseTranscript').addEventListener('click', () => $('transcriptDrawer').classList.add('hidden'));
    $('btnOpenSettings').addEventListener('click', () => this.openSettingsModal());
    $('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));

    // Edit profile mid-game
    $('btnEditProfile').addEventListener('click', () => this.openEditProfileModal());
    $('btnCloseEditProfile').addEventListener('click', () => $('editProfileModal').classList.add('hidden'));
    $('btnSaveProfileEdit').addEventListener('click', () => this.saveProfileEdit());

    // Subtitle controls
    $('btnReplaySpeech').addEventListener('click', () => this.speech.replayLast());
    $('btnSkipSpeech').addEventListener('click', () => this.speech.stopSpeaking());

    // Mic & chat form
    $('btnAiMic').addEventListener('click', () => {
      this.audio.unlock();
      this.speech.toggleAiMic();
    });
    $('btnMic').addEventListener('click', () => {
      this.audio.unlock();
      this.speech.toggleMic();
    });

    // Đóng modal khi click ra ngoài nền tối
    for (const modalId of ['settingsModal', 'pafPickerModal', 'editProfileModal']) {
      $(modalId).addEventListener('click', (e) => {
        if (e.target === $(modalId)) $(modalId).classList.add('hidden');
      });
    }

    // Phím tắt toàn cục: Escape đóng modal/drawer, Space bật Thu âm AI, A/B/C/D chọn nhanh phương án
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        $('settingsModal').classList.add('hidden');
        $('pafPickerModal').classList.add('hidden');
        $('editProfileModal').classList.add('hidden');
        $('transcriptDrawer').classList.add('hidden');
        return;
      }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return;

      const anyModalOpen =
        !$('settingsModal').classList.contains('hidden') ||
        !$('pafPickerModal').classList.contains('hidden') ||
        !$('editProfileModal').classList.contains('hidden');
      if (anyModalOpen) return;

      if (e.code === 'Space') {
        if (!this.state || ['LOBBY', 'INTRO', 'SUMMARY', 'LOCKED_REVEAL'].includes(this.state.phase)) return;
        e.preventDefault();
        this.audio.unlock();
        this.speech.toggleAiMic();
        return;
      }

      const keyUpper = e.key.toUpperCase();
      const optIdx = OPTION_LETTERS.indexOf(keyUpper);
      if (
        optIdx >= 0 &&
        this.state &&
        ['QUESTION_THINKING', 'CONFIRM_ANSWER'].includes(this.state.phase) &&
        this.state.lockedOption === null &&
        !this.state.eliminatedOptions?.includes(optIdx)
      ) {
        e.preventDefault();
        this.audio.unlock();
        this.handleOptionClick(optIdx);
      }
    });

    $('chkNoBrowserFallback').checked = this.speech.ttsPrefs.noBrowserFallbackWhenQuota;
    $('chkNoBrowserFallback').addEventListener('change', (e) => {
      this.speech.setTtsPrefs({ noBrowserFallbackWhenQuota: e.target.checked });
    });
    $('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('chatInput');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      this.submitPlayerText(text);
    });

    // 4 Options click
    for (let i = 0; i < 4; i++) {
      $(`optBtn${i}`).addEventListener('click', () => this.handleOptionClick(i));
    }

    // 4 Lifelines click
    $('btnLife5050').addEventListener('click', () => this.triggerFiftyFifty());
    $('btnLifePAF').addEventListener('click', () => this.openPhonePicker());
    $('btnLifeCompanion').addEventListener('click', () => this.triggerCompanion());
    $('btnLifeWise').addEventListener('click', () => this.triggerWiseExperts());

    // PAF picker modal
    $('btnClosePafPicker').addEventListener('click', () => $('pafPickerModal').classList.add('hidden'));
    $('btnConfirmStartPaf').addEventListener('click', () => this.confirmStartPhoneAFriend());

    // Lifeline stage overlay controls
    $('btnPafStartClock').addEventListener('click', () => this.startPafClock30s());
    $('btnPafHostRead').addEventListener('click', () => this.sendPafTalk('', true));
    $('btnLifelineSend').addEventListener('click', () => this.handleLifelineSend());
    $('lifelineInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleLifelineSend();
      }
    });
    $('btnLifelineEnd').addEventListener('click', () => this.endActiveLifeline('ended_early'));

    // Summary
    $('btnPlayAgain').addEventListener('click', () => this.resetToLobby());
    $('btnSummaryTranscript').addEventListener('click', () => {
      this.renderTranscript();
      $('transcriptDrawer').classList.remove('hidden');
    });

    // Audio & Gemini settings
    $('volMusic').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      $('volMusicVal').textContent = `${Math.round(v * 100)}%`;
      this.audio.setPrefs({ music: v });
    });
    $('volSfx').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      $('volSfxVal').textContent = `${Math.round(v * 100)}%`;
      this.audio.setPrefs({ sfx: v });
    });
    $('volVoice').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      $('volVoiceVal').textContent = `${Math.round(v * 100)}%`;
      this.audio.setPrefs({ voice: v });
    });
    $('chkMuteAll').addEventListener('change', (e) => {
      this.audio.setPrefs({ muted: e.target.checked });
    });
    $('chkSettingsFastMode').addEventListener('change', async (e) => {
      $('chkFastMode').checked = e.target.checked;
      if (this.sessionId) {
        try {
          const res = await this.api(`/api/session/${this.sessionId}/settings`, {
            method: 'PATCH',
            body: { fastMode: e.target.checked }
          });
          this.applyState(res.state);
        } catch {
          // ignore
        }
      }
    });

    $('btnSaveApiKey').addEventListener('click', async () => {
      const apiKey = $('inputApiKey').value.trim();
      const hostVoice = $('selectHostVoice').value;
      try {
        await this.api('/api/config', { method: 'POST', body: { apiKey, hostVoice } });
        $('inputApiKey').value = '';
        await this.refreshHealthStatus();
        this.setStatusPill('Đã cập nhật cấu hình Gemini', 'idle');
        this.showToast('Đã cập nhật cấu hình Gemini thành công.', 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    $('selectHostVoice').addEventListener('change', async (e) => {
      try {
        await this.api('/api/config', { method: 'POST', body: { hostVoice: e.target.value } });
        await this.refreshHealthStatus();
      } catch {
        // ignore
      }
    });

    $('btnTestVoice').addEventListener('click', async () => {
      this.audio.unlock();
      const voice = $('selectHostVoice').value;
      const sample =
        'Xin kính chào quý vị khán giả đang theo dõi Ai là triệu phú 2026! Phương án B có phải là câu trả lời cuối cùng của bạn không? Chúc mừng bạn, đó là một đáp án hoàn toàn chính xác!';
      this.showSubtitle('THỬ GIỌNG MC', sample);
      await this.speech.speak({ text: sample, role: 'host', voice, speakerName: `MC (${voice})` });
    });
  }

  syncAudioSlidersFromPrefs() {
    const p = this.audio.prefs;
    $('volMusic').value = p.music;
    $('volMusicVal').textContent = `${Math.round(p.music * 100)}%`;
    $('volSfx').value = p.sfx;
    $('volSfxVal').textContent = `${Math.round(p.sfx * 100)}%`;
    $('volVoice').value = p.voice;
    $('volVoiceVal').textContent = `${Math.round(p.voice * 100)}%`;
    $('chkMuteAll').checked = p.muted;
  }

  openSettingsModal() {
    this.syncAudioSlidersFromPrefs();
    $('chkSettingsFastMode').checked = this.state ? this.state.fastMode : $('chkFastMode').checked;
    $('settingsModal').classList.remove('hidden');
  }

  openEditProfileModal() {
    if (!this.state) return;
    $('editProfName').value = this.state.profile.name || '';
    $('editProfAddressAs').value = this.state.profile.addressAs || '';
    $('editProfOcc').value = this.state.profile.occupation || '';
    $('editProfMajor').value = this.state.profile.major || '';
    $('editProfGoal').value = this.state.profile.prizeGoal || '';
    $('editProfileModal').classList.remove('hidden');
  }

  async saveProfileEdit() {
    if (!this.sessionId) return;
    try {
      const res = await this.api(`/api/session/${this.sessionId}/profile`, {
        method: 'PATCH',
        body: {
          name: $('editProfName').value,
          addressAs: $('editProfAddressAs').value,
          occupation: $('editProfOcc').value,
          major: $('editProfMajor').value,
          prizeGoal: $('editProfGoal').value
        }
      });
      this.applyState(res.state);
      $('editProfileModal').classList.add('hidden');
      this.showToast('Đã cập nhật hồ sơ người chơi.', 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // ==================== BẮT ĐẦU & KHÔI PHỤC PHIÊN ====================

  collectProfileFromLobby() {
    const fd = new FormData($('profileForm'));
    const obj = {};
    for (const [k, v] of fd.entries()) {
      obj[k] = String(v || '').trim();
    }
    return obj;
  }

  async startNewShowFromLobby() {
    if (this.busy) return;
    this.busy = true;
    this.audio.unlock();

    try {
      const profile = this.collectProfileFromLobby();
      const fastMode = $('chkFastMode').checked;
      const created = await this.api('/api/session', { method: 'POST', body: { profile, fastMode } });
      this.sessionId = created.state.id;
      localStorage.setItem(SESSION_STORAGE_KEY, this.sessionId);

      const started = await this.api(`/api/session/${this.sessionId}/start-intro`, { method: 'POST', body: {} });
      this.applyState(started.state);

      $('lobbyOverlay').classList.add('hidden');
      $('introOverlay').classList.remove('hidden');
      this.stage.setMood('intro');
      this.stage.setCamera('wide');
      this.audio.playClassicIntro();

      const introDuration = fastMode ? 5500 : 12000;
      clearTimeout(this.introTimeout);
      this.introTimeout = setTimeout(() => {
        if (this.state && this.state.phase === 'INTRO') {
          this.finishIntroAndEnterSeat();
        }
      }, introDuration);
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
    }
  }

  async resumeSavedShow() {
    if (!this.resumableSessionId) return;
    this.audio.unlock();
    try {
      const res = await this.api(`/api/session/${this.resumableSessionId}`);
      this.sessionId = res.state.id;
      $('lobbyOverlay').classList.add('hidden');
      $('introOverlay').classList.add('hidden');
      this.applyState(res.state);

      const lastHost = [...(res.state.conversationHistory || [])].reverse().find((m) => m.role === 'host');
      if (lastHost) {
        this.showSubtitle('MC TRƯỜNG QUAY', lastHost.text);
      }

      if (res.state.phase === 'INTRO') {
        await this.finishIntroAndEnterSeat();
      } else if (res.state.phase === 'RULES') {
        this.audio.playRulesBed();
        if ($('chkAutoVoice')?.checked) this.speech.ensureContinuousListening();
      } else if (res.state.currentQuestionNumber >= 1 && ['QUESTION_THINKING', 'CONFIRM_ANSWER', 'QUESTION_INTRO'].includes(res.state.phase)) {
        this.audio.ensureQuestionBed(res.state.currentQuestionNumber);
        if (res.state.phase === 'QUESTION_INTRO') {
          const r = await this.api(`/api/session/${this.sessionId}/question-ready`, { method: 'POST', body: {} });
          this.applyState(r.state);
        }
        if ($('chkAutoVoice')?.checked) this.speech.ensureContinuousListening();
      } else if (res.state.phase === 'LIFELINE_PAF') {
        const active = res.state.activeLifeline;
        if (active?.subState === 'ACTIVE_30S' && active.startedAtMs) {
          const elapsed = Math.floor((Date.now() - active.startedAtMs) / 1000);
          const remaining = Math.max(0, (active.durationSec || 30) - elapsed);
          if (remaining > 0) {
            this.audio.playPhoneClock30s();
            this.startLifelineCountdown(remaining, true);
          } else {
            await this.endActiveLifeline('timeout');
          }
        } else {
          this.audio.playPhoneReady();
        }
      } else if (res.state.phase === 'LIFELINE_COMPANION') {
        this.audio.playCompanionReady();
      } else if (res.state.phase === 'LIFELINE_WISE') {
        this.audio.playWiseExpertsStart();
        const active = res.state.activeLifeline;
        if (active?.startedAtMs) {
          const elapsed = Math.floor((Date.now() - active.startedAtMs) / 1000);
          const remaining = Math.max(0, (active.durationSec || 30) - elapsed);
          if (remaining > 0) this.startLifelineCountdown(remaining, false);
        }
      } else if (res.state.phase === 'POST_ANSWER_CORRECT' && res.state.reveal) {
        this.showPrizeBanner(
          `CHÍNH XÁC · CÂU HỎI SỐ ${res.state.currentQuestionNumber}`,
          formatVndUpper(res.state.reveal.prizeWon)
        );
      } else if (res.state.phase === 'LOCKED_REVEAL') {
        await this.performRevealFlow();
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  async finishIntroAndEnterSeat() {
    clearTimeout(this.introTimeout);
    if (!this.sessionId || this.busy) return;
    if (this.state && this.state.phase !== 'INTRO') return;
    this.busy = true;

    try {
      $('introOverlay').classList.add('hidden');
      this.stage.setMood('interview');
      this.stage.setCamera('wide');
      await this.audio.playToHotSeat();

      const res = await this.api(`/api/session/${this.sessionId}/enter-seat`, { method: 'POST', body: {} });
      this.applyState(res.state);
      this.stage.setCamera('host');
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host', mood: res.mood });
      this.stage.setCamera('wide');
      // Tự động bật micro nghe liên tục khi bước lên ghế nóng (nếu người chơi chọn chế độ rảnh tay)
      if ($('chkAutoVoice')?.checked && this.speech.sttSupported) {
        this.speech.ensureContinuousListening();
      }
    } catch (err) {
      console.error(err);
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  // ==================== CHUYỂN GIAI ĐOẠN LUẬT CHƠI & CÂU HỎI ====================

  async goToRules() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      const res = await this.api(`/api/session/${this.sessionId}/proceed-rules`, { method: 'POST', body: {} });
      this.applyState(res.state);
      await this.playRulesPresentation(res.hostSpeech);
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async playRulesPresentation(rulesSpeech) {
    this.setLadderOpen(true);
    this.stage.setMood('rules');
    this.stage.setCamera('host');
    this.audio.playRulesBed();
    this.showSubtitle('MC TRƯỜNG QUAY', rulesSpeech);

    // Chạy đồng thời hiệu ứng lần lượt sáng 3 quyền ban đầu cùng cue tương ứng
    this.runRulesLifelineCueSequence();

    await this.speech.speak({ text: rulesSpeech, role: 'host', mood: 'clear broadcast explanation' });
    this.stage.setCamera('wide');
  }

  async runRulesLifelineCueSequence() {
    const seq = [
      { id: 'btnLife5050', key: 'fiftyFifty', delay: 2400 },
      { id: 'btnLifePAF', key: 'phoneAFriend', delay: 2200 },
      { id: 'btnLifeCompanion', key: 'companion', delay: 2200 }
    ];
    for (const item of seq) {
      await sleep(item.delay);
      if (!this.state || this.state.phase !== 'RULES') return;
      const el = $(item.id);
      el.classList.add('highlight-cue');
      this.audio.playRuleLifelineIcon(item.key);
      setTimeout(() => el.classList.remove('highlight-cue'), 1700);
    }
  }

  async confirmReadyForQ1() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/confirm-ready`, { method: 'POST', body: {} });
      await this.presentQuestionFlow(res);
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async goToNextQuestion() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      $('prizeBanner').classList.add('hidden');
      $('chequeBanner').classList.add('hidden');
      const res = await this.api(`/api/session/${this.sessionId}/next-question`, { method: 'POST', body: {} });
      await this.presentQuestionFlow(res);
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async presentQuestionFlow(payload) {
    this.applyState(payload.state);
    const qNum = payload.state.currentQuestionNumber;
    const fast = Boolean(payload.state.fastMode);

    this.setLadderOpen(false);
    this.stage.setCamera('question');
    this.stage.setMood(qNum <= 5 ? 'q_low' : qNum <= 10 ? 'q_mid' : 'q_high');
    this.audio.playQuestionStart(qNum);

    // Ẩn tạm 4 đáp án rồi hiện lần lượt từng phương án theo format TV
    for (let i = 0; i < 4; i++) {
      $(`optBtn${i}`).classList.add('reveal-hidden');
    }

    this.showSubtitle('MC TRƯỜNG QUAY', payload.hostSpeech);

    // Hiện lần lượt A, B, C, D trong khi MC giới thiệu & đọc câu hỏi
    const stepDelay = fast ? 220 : 520;
    (async () => {
      await sleep(fast ? 350 : 1200);
      for (let i = 0; i < 4; i++) {
        $(`optBtn${i}`).classList.remove('reveal-hidden');
        await sleep(stepDelay);
      }
    })();

    await this.speech.speak({ text: payload.hostSpeech, role: 'host', mood: payload.mood });

    // Đảm bảo cả 4 đáp án đều hiện rõ
    for (let i = 0; i < 4; i++) $(`optBtn${i}`).classList.remove('reveal-hidden');

    if (this.state && this.state.phase === 'QUESTION_INTRO') {
      const ready = await this.api(`/api/session/${this.sessionId}/question-ready`, { method: 'POST', body: {} });
      this.applyState(ready.state);
    }

    this.startSilenceWatcher(qNum);
  }

  // ==================== CHỌN, XÁC NHẬN, CHỐT VÀ CÔNG BỐ ====================

  async handleOptionClick(index) {
    if (!this.state || this.busy) return;
    if (!['QUESTION_THINKING', 'CONFIRM_ANSWER', 'QUESTION_INTRO'].includes(this.state.phase)) return;
    if (this.state.lockedOption !== null) return;
    if (this.state.eliminatedOptions?.includes(index)) return;

    this.busy = true;
    this.clearSilenceWatcher();
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/select`, {
        method: 'POST',
        body: { optionIndex: index }
      });
      this.applyState(res.state);
      this.stage.setCamera('host');
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host', mood: res.mood });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async cancelOptionConfirmation() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/cancel-confirm`, {
        method: 'POST',
        body: { clearSelection: false }
      });
      this.applyState(res.state);
      this.stage.setCamera('question');
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async confirmLockInAnswer() {
    if (!this.sessionId || !this.state || this.busy) return;
    if (this.state.selectedOption === null || this.state.lockedOption !== null) return;
    this.busy = true;
    this.clearSilenceWatcher();

    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/lock`, {
        method: 'POST',
        body: { phaseVersion: this.state.phaseVersion }
      });
      this.applyState(res.state);
      await this.performRevealFlow(res.hostSpeech, res.mood);
    } catch (err) {
      if (err.code === 'VERSION_CONFLICT') {
        const fresh = await this.api(`/api/session/${this.sessionId}`);
        this.applyState(fresh.state);
      } else {
        this.showToast(err.message, 'error');
      }
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async performRevealFlow(lockSpeech = '', lockMood = '') {
    const qNum = this.state.currentQuestionNumber;
    const fast = Boolean(this.state.fastMode);

    this.stage.setCamera('suspense');
    this.stage.setMood('suspense');
    await this.audio.playFinalAnswerLock(qNum);

    // Chặng 1 (câu 1–5): tiết tấu nhanh gọn đúng truyền hình — không đọc lời khóa dài dòng trước khi mở xanh/đỏ
    if (lockSpeech && qNum >= 6) {
      this.showSubtitle('MC TRƯỜNG QUAY', lockSpeech);
      await this.speech.speak({ text: lockSpeech, role: 'host', mood: lockMood });
    }

    // Khoảng dừng kịch tính đúng nhịp truyền hình (câu 1-5 mở gần như ngay lập tức, câu 6-10 vừa, câu 11-15 kịch tính)
    const suspenseWait = qNum <= 5 ? (fast ? 220 : 420) : fast ? 550 : qNum <= 10 ? 2200 : 3400;
    await sleep(suspenseWait);

    // Công bố kết quả từ server (idempotent)
    const revRes = await this.api(`/api/session/${this.sessionId}/reveal`, { method: 'POST', body: {} });
    const reveal = revRes.reveal;

    // Ngắt nhạc hồi hộp -> phát cue đúng/sai ĐỒNG BỘ với hiển thị xanh/đỏ
    await this.audio.playRevealResult(qNum, reveal.isCorrect);
    this.applyState(revRes.state);

    if (reveal.isCorrect) {
      this.stage.setMood(qNum === 15 ? 'victory' : 'correct');
      this.stage.setCamera(qNum === 15 ? 'victory' : 'wide');
      this.showPrizeBanner(
        qNum === 15
          ? 'CHÚC MỪNG TÂN TRIỆU PHÚ 2026'
          : reveal.reachedMilestone
            ? `CHÚC MỪNG VƯỢT MỐC AN TOÀN CÂU ${qNum}`
            : `CHÍNH XÁC · CÂU HỎI SỐ ${qNum}`,
        formatVndUpper(reveal.prizeWon)
      );

      if (qNum === 5 || qNum === 10 || qNum === 15) {
        this.stage.triggerCelebration(qNum === 15 ? 160 : 85);
        this.showChequeBanner(
          revRes.state.profile.name || 'Người chơi',
          formatVndUpper(reveal.prizeWon),
          qNum === 15
            ? 'CHINH PHỤC ĐỈNH CAO 15/15 CÂU HỎI'
            : qNum === 10
              ? 'Mốc an toàn thứ hai · Chắc chắn 22 triệu đồng'
              : 'Mốc an toàn đầu tiên · Mở khóa Hai nhà thông thái'
        );
      }

      if (reveal.newlyUnlockedWise) {
        this.setLadderOpen(true);
        const wiseBtn = $('btnLifeWise');
        wiseBtn.classList.add('just-unlocked');
        setTimeout(() => wiseBtn.classList.remove('just-unlocked'), 4500);
      } else if (qNum === 10 || qNum === 15) {
        this.setLadderOpen(true);
      }
    } else {
      this.stage.setMood('wrong');
      this.stage.setCamera('host');
      this.setLadderOpen(true);
    }

    if (revRes.hostSpeech) {
      this.showSubtitle('MC TRƯỜNG QUAY', revRes.hostSpeech);
      await this.speech.speak({ text: revRes.hostSpeech, role: 'host', mood: revRes.mood });
    }

    // 5 câu khởi động đầu (đúng câu 1–4): tự động chuyển thẳng sang câu tiếp theo, từ câu 5 trở đi mới dừng giao tiếp!
    if (revRes.autoAdvanceNext && this.state?.phase === 'POST_ANSWER_CORRECT' && qNum <= 4) {
      await sleep(fast ? 240 : 600);
      if (this.state?.phase === 'POST_ANSWER_CORRECT' && this.state.currentQuestionNumber === qNum) {
        $('prizeBanner').classList.add('hidden');
        $('chequeBanner').classList.add('hidden');
        const nextRes = await this.api(`/api/session/${this.sessionId}/next-question`, { method: 'POST', body: {} });
        await this.presentQuestionFlow(nextRes);
      }
    }
  }

  // ==================== HỘI THOẠI HAI CHIỀU (/chat) ====================

  handleVoiceTranscript(text) {
    if (!text) return;
    const input = $('chatInput');
    input.classList.remove('interim-live');
    if (this.busy) {
      // Không bao giờ bỏ sót lời người chơi vừa nói nếu hệ thống đang hoàn tất bước trước
      this.pendingTranscript = text;
      this.setStatusPill(`Đã nghe: "${text.slice(0, 36)}" — đang xử lý...`, 'thinking');
      return;
    }
    // Nếu đang ở trong khung trợ giúp tương tác, gửi thẳng cho nhân vật trợ giúp
    if (this.state && ['LIFELINE_PAF', 'LIFELINE_COMPANION', 'LIFELINE_WISE'].includes(this.state.phase)) {
      $('lifelineInput').value = text;
      this.handleLifelineSend();
      return;
    }
    this.submitPlayerText(text);
  }

  flushPendingTranscriptIfAny() {
    if (this.pendingTranscript && !this.busy) {
      const queued = this.pendingTranscript;
      this.pendingTranscript = null;
      this.handleVoiceTranscript(queued);
    }
  }

  handleInterimPreview(text) {
    const input = $('chatInput');
    if (!input) return;
    if (text) {
      input.value = text;
      input.classList.add('interim-live');
    } else if (input.classList.contains('interim-live')) {
      input.value = '';
      input.classList.remove('interim-live');
    }
  }

  handleAiRecordingVisual(recording, level) {
    const btn = $('btnAiMic');
    btn.classList.toggle('recording', recording);
    $('playerAvatarRing').classList.toggle('speaking', recording && level > 0.15);
    $('aiMicLabel').textContent = recording ? (level > 0.2 ? 'Đang nghe rõ...' : 'Đang thu (bấm gửi)') : 'Thu âm AI';
  }

  handleTtsSourceInfo(info) {
    const pill = $('aiEnginePill');
    if (!pill || !info) return;
    if (info.source === 'gemini') {
      const shortModel = (info.model || '').replace('gemini-', '').replace('-preview', '');
      pill.textContent = `Gemini · ${info.voice || 'Algenib'} (${shortModel})`;
      pill.className = 'ai-pill connected';
    } else if (info.source === 'subtitle_only') {
      pill.textContent = 'TTS tạm hết quota · Hiện phụ đề';
      pill.className = 'ai-pill fallback';
    } else if (info.source === 'browser') {
      pill.textContent = 'Giọng đọc trình duyệt (dự phòng)';
      pill.className = 'ai-pill fallback';
    }
  }

  async submitPlayerText(text) {
    if (!this.sessionId || !this.state || this.busy) return;
    if (['LOBBY', 'INTRO', 'LOCKED_REVEAL', 'SUMMARY'].includes(this.state.phase)) return;

    this.busy = true;
    this.clearSilenceWatcher();
    const mySeq = ++this.reqSeq;
    this.speech.stopSpeaking();
    this.setStatusPill('MC đang lắng nghe & suy nghĩ...', 'thinking');
    this.stage.setCamera('player');

    try {
      const res = await this.api(`/api/session/${this.sessionId}/chat`, {
        method: 'POST',
        body: { text }
      });
      if (mySeq !== this.reqSeq) return; // Bỏ qua kết quả API cũ nếu có request mới hơn

      this.applyState(res.state);

      // Xử lý hiệu ứng âm thanh / hình ảnh tương ứng intent mà engine đã thực thi
      if (res.intentExecuted === 'PROCEED_TO_RULES') {
        await this.playRulesPresentation(res.hostSpeech);
        return;
      }
      if (res.intentExecuted === 'CONFIRM_READY_FOR_Q1' || res.intentExecuted === 'NEXT_QUESTION') {
        $('prizeBanner').classList.add('hidden');
        $('chequeBanner').classList.add('hidden');
        await this.presentQuestionFlow(res);
        return;
      }
      if (res.intentExecuted === 'CONFIRM_LOCK_IN' && res.triggerReveal) {
        await this.performRevealFlow(res.hostSpeech, 'intense suspense');
        return;
      }
      if (res.intentExecuted === 'USE_FIFTY_FIFTY') {
        this.audio.playFiftyFifty();
      } else if (res.intentExecuted === 'USE_PHONE_A_FRIEND') {
        this.audio.playPhoneReady();
        this.renderLifelineOverlay();
      } else if (res.intentExecuted === 'USE_COMPANION') {
        this.audio.playCompanionReady();
        this.renderLifelineOverlay();
      } else if (res.intentExecuted === 'USE_WISE_EXPERTS') {
        this.audio.playWiseExpertsStart();
        this.renderLifelineOverlay();
      } else if (res.intentExecuted === 'FINISH_SHOW') {
        await this.audio.playEndOfRun();
      }

      this.stage.setCamera(res.state.currentQuestionNumber >= 1 && res.state.phase === 'QUESTION_THINKING' ? 'question' : 'host');
      if (res.hostSpeech) {
        this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
        await this.speech.speak({ text: res.hostSpeech, role: 'host' });
      }

      if (res.characterReply) {
        this.showSubtitle(res.characterReply.speakerName, res.characterReply.speech);
        await this.speech.speak({ text: res.characterReply.speech, role: 'companion', speakerName: res.characterReply.speakerName });
      }
      if (res.discussion?.turns) {
        if (this.state?.phase === 'LIFELINE_WISE') {
          this.startLifelineCountdown(30, false);
        }
        await this.speakWiseTurns(res.discussion.turns);
      }
    } catch (err) {
      this.setStatusPill(err.message || 'Lỗi kết nối hội thoại', 'idle');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  // ==================== DỪNG CUỘC CHƠI ====================

  async requestWalkAway() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    this.clearSilenceWatcher();
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/walk-away/request`, { method: 'POST', body: {} });
      this.applyState(res.state);
      this.stage.setCamera('host');
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async cancelWalkAway() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/walk-away/cancel`, { method: 'POST', body: {} });
      this.applyState(res.state);
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async confirmWalkAway() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      await this.audio.playEndOfRun();
      const res = await this.api(`/api/session/${this.sessionId}/walk-away/confirm`, { method: 'POST', body: {} });
      this.applyState(res.state);
      this.setLadderOpen(true);
      this.stage.setCamera('wide');
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async sendWalkAwayGuess(optionIndex = null) {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/walk-away/guess`, {
        method: 'POST',
        body: { optionIndex }
      });
      this.applyState(res.state);
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async finishShowToSummary() {
    if (!this.sessionId || this.busy) return;
    this.busy = true;
    try {
      this.speech.stopSpeaking();
      await this.audio.playEndOfRun();
      const res = await this.api(`/api/session/${this.sessionId}/finish-show`, { method: 'POST', body: {} });
      this.applyState(res.state);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
    }
  }

  // ==================== 4 QUYỀN TRỢ GIÚP ====================

  canActivateLifelineUi(key) {
    return (
      this.state &&
      !this.busy &&
      this.state.lifelines?.[key]?.status === 'available' &&
      ['QUESTION_THINKING', 'CONFIRM_ANSWER'].includes(this.state.phase) &&
      this.state.lockedOption === null
    );
  }

  async triggerFiftyFifty() {
    if (!this.canActivateLifelineUi('fiftyFifty')) return;
    this.busy = true;
    this.clearSilenceWatcher();
    try {
      this.speech.stopSpeaking();
      this.audio.playPreLifelineCue();
      await sleep(this.state.fastMode ? 300 : 850);
      const res = await this.api(`/api/session/${this.sessionId}/lifeline/5050`, { method: 'POST', body: {} });
      this.audio.playFiftyFifty();
      this.applyState(res.state);
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  openPhonePicker() {
    if (!this.canActivateLifelineUi('phoneAFriend')) return;
    const contacts = this.state.profile.phoneContacts || [];
    const quick = $('pafQuickContacts');
    quick.innerHTML = '';
    if (contacts.length > 0) {
      $('pafTargetName').value = contacts[0].name || '';
      $('pafTargetRelation').value = contacts[0].relation || '';
      for (const c of contacts) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tv-btn tv-btn-ghost';
        btn.textContent = `${c.name}${c.relation ? ` (${c.relation})` : ''}`;
        btn.onclick = () => {
          $('pafTargetName').value = c.name;
          $('pafTargetRelation').value = c.relation || '';
        };
        quick.appendChild(btn);
      }
    } else {
      $('pafTargetName').value = 'Anh Minh';
      $('pafTargetRelation').value = 'Người thân';
    }
    $('pafPickerModal').classList.remove('hidden');
  }

  async confirmStartPhoneAFriend() {
    $('pafPickerModal').classList.add('hidden');
    if (!this.canActivateLifelineUi('phoneAFriend')) return;
    this.busy = true;
    this.clearSilenceWatcher();
    try {
      this.speech.stopSpeaking();
      this.audio.playPreLifelineCue();
      await sleep(this.state.fastMode ? 300 : 750);
      await this.audio.playPhoneReady();
      const res = await this.api(`/api/session/${this.sessionId}/lifeline/phone/start`, {
        method: 'POST',
        body: {
          targetName: $('pafTargetName').value,
          relation: $('pafTargetRelation').value
        }
      });
      this.applyState(res.state);
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async startPafClock30s() {
    if (!this.sessionId || this.state?.phase !== 'LIFELINE_PAF') return;
    try {
      this.speech.stopSpeaking();
      const res = await this.api(`/api/session/${this.sessionId}/lifeline/phone/clock-start`, { method: 'POST', body: {} });
      this.applyState(res.state);
      this.audio.playPhoneClock30s();
      this.startLifelineCountdown(30, true);
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  async sendPafTalk(text, hostReadsQuestion = false) {
    if (!this.sessionId || this.state?.phase !== 'LIFELINE_PAF' || this.busy) return;
    this.busy = true;
    try {
      if (this.state.activeLifeline?.subState === 'CONNECTING') {
        const clk = await this.api(`/api/session/${this.sessionId}/lifeline/phone/clock-start`, { method: 'POST', body: {} });
        this.applyState(clk.state);
        this.audio.playPhoneClock30s();
        this.startLifelineCountdown(30, true);
      }

      const res = await this.api(`/api/session/${this.sessionId}/lifeline/phone/talk`, {
        method: 'POST',
        body: { text, hostReadsQuestion }
      });
      // Kiểm tra nếu đã hết giờ trong lúc đang gọi AI thì hủy phát để không kéo dài vượt hạn!
      if (!this.state || this.state.phase !== 'LIFELINE_PAF') return;
      this.applyState(res.state);
      if (res.characterReply) {
        this.showSubtitle(res.characterReply.speakerName, res.characterReply.speech);
        await this.speech.speak({
          text: res.characterReply.speech,
          role: 'friend',
          speakerName: res.characterReply.speakerName
        });
      }
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Lỗi kết nối đường dây người thân.', 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async triggerCompanion() {
    if (!this.canActivateLifelineUi('companion')) return;
    this.busy = true;
    this.clearSilenceWatcher();
    try {
      this.speech.stopSpeaking();
      this.audio.playPreLifelineCue();
      await sleep(this.state.fastMode ? 300 : 750);
      await this.audio.playCompanionReady();
      const res = await this.api(`/api/session/${this.sessionId}/lifeline/companion/start`, { method: 'POST', body: {} });
      this.applyState(res.state);
      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
      if (res.characterReply && this.state?.phase === 'LIFELINE_COMPANION') {
        this.showSubtitle(res.characterReply.speakerName, res.characterReply.speech);
        await this.speech.speak({
          text: res.characterReply.speech,
          role: 'companion',
          speakerName: res.characterReply.speakerName
        });
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async triggerWiseExperts() {
    if (this.state?.lifelines?.wiseExperts?.status === 'locked') {
      this.setStatusPill('Quyền Hai nhà thông thái mở khóa sau câu hỏi số 5', 'idle');
      return;
    }
    if (!this.canActivateLifelineUi('wiseExperts')) return;
    this.busy = true;
    this.clearSilenceWatcher();
    try {
      this.speech.stopSpeaking();
      this.audio.playPreLifelineCue();
      await sleep(this.state.fastMode ? 300 : 750);
      await this.audio.playWiseExpertsStart();
      const res = await this.api(`/api/session/${this.sessionId}/lifeline/wise/start`, { method: 'POST', body: {} });
      this.applyState(res.state);

      if (res.discussion?.turns?.[0]) {
        const first = res.discussion.turns[0];
        this.speech.prefetch({
          text: first.speech,
          role: first.expertId === 'expert_2' ? 'expert2' : 'expert1',
          voice: first.voice
        });
      }

      this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
      await this.speech.speak({ text: res.hostSpeech, role: 'host' });
      if (res.discussion?.turns && this.state?.phase === 'LIFELINE_WISE') {
        this.startLifelineCountdown(30, false);
        await this.speakWiseTurns(res.discussion.turns);
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  async speakWiseTurns(turns) {
    for (let i = 0; i < turns.length; i++) {
      if (!this.state || this.state.phase !== 'LIFELINE_WISE') return;
      const turn = turns[i];
      const nextTurn = turns[i + 1];
      if (nextTurn) {
        this.speech.prefetch({
          text: nextTurn.speech,
          role: nextTurn.expertId === 'expert_2' ? 'expert2' : 'expert1',
          voice: nextTurn.voice
        });
      }
      const role = turn.expertId === 'expert_2' ? 'expert2' : 'expert1';
      this.showSubtitle(turn.speakerName, turn.speech);
      await this.speech.speak({ text: turn.speech, role, voice: turn.voice, speakerName: turn.speakerName });
    }
  }

  async handleLifelineSend() {
    const input = $('lifelineInput');
    const text = input.value.trim();
    if (!text || !this.state || this.busy) return;
    input.value = '';

    if (this.state.phase === 'LIFELINE_PAF') {
      await this.sendPafTalk(text, false);
    } else if (this.state.phase === 'LIFELINE_COMPANION') {
      this.busy = true;
      try {
        const res = await this.api(`/api/session/${this.sessionId}/lifeline/companion/talk`, {
          method: 'POST',
          body: { text }
        });
        this.applyState(res.state);
        if (res.characterReply) {
          this.showSubtitle(res.characterReply.speakerName, res.characterReply.speech);
          await this.speech.speak({
            text: res.characterReply.speech,
            role: 'companion',
            speakerName: res.characterReply.speakerName
          });
        }
      } catch (err) {
        this.showToast(err.message, 'error');
      } finally {
        this.busy = false;
        this.flushPendingTranscriptIfAny();
      }
    } else if (this.state.phase === 'LIFELINE_WISE') {
      this.busy = true;
      try {
        const res = await this.api(`/api/session/${this.sessionId}/lifeline/wise/followup`, {
          method: 'POST',
          body: { text }
        });
        this.applyState(res.state);
        if (res.discussion?.turns) {
          await this.speakWiseTurns(res.discussion.turns);
        }
      } catch (err) {
        this.showToast(err.message, 'error');
      } finally {
        this.busy = false;
        this.flushPendingTranscriptIfAny();
      }
    }
  }

  startLifelineCountdown(seconds = 30, autoEndOnZero = true) {
    this.stopLifelineCountdown();
    this.lifelineSecondsLeft = seconds;
    const total = seconds;
    const box = $('lifelineTimerBox');
    const val = $('timerValue');
    const prog = $('timerProgress');
    box.classList.remove('hidden');

    const updateUi = () => {
      val.textContent = String(Math.max(0, this.lifelineSecondsLeft));
      const frac = Math.max(0, this.lifelineSecondsLeft / total);
      prog.style.strokeDashoffset = String(176 * (1 - frac));
      prog.classList.toggle('urgent', this.lifelineSecondsLeft <= 7);
    };
    updateUi();

    this.lifelineTimerInterval = setInterval(() => {
      this.lifelineSecondsLeft -= 1;
      updateUi();
      if (this.lifelineSecondsLeft <= 0) {
        this.stopLifelineCountdown();
        if (autoEndOnZero) {
          this.speech.stopSpeaking();
          this.endActiveLifeline('timeout');
        }
      }
    }, 1000);
  }

  stopLifelineCountdown() {
    if (this.lifelineTimerInterval) {
      clearInterval(this.lifelineTimerInterval);
      this.lifelineTimerInterval = null;
    }
  }

  async endActiveLifeline(reason = 'completed') {
    this.stopLifelineCountdown();
    if (!this.sessionId || !this.state) return;
    if (!['LIFELINE_PAF', 'LIFELINE_COMPANION', 'LIFELINE_WISE'].includes(this.state.phase)) return;

    this.speech.stopSpeaking();
    this.busy = true;
    try {
      const res = await this.api(`/api/session/${this.sessionId}/lifeline/end`, {
        method: 'POST',
        body: { reason }
      });
      this.applyState(res.state);
      if (res.endedType === 'companion') {
        this.audio.playCompanionDone();
      }
      await this.audio.stopClockAndResumeQuestion(res.state.currentQuestionNumber);
      this.stage.setCamera('question');
      if (res.hostSpeech) {
        this.showSubtitle('MC TRƯỜNG QUAY', res.hostSpeech);
        await this.speech.speak({ text: res.hostSpeech, role: 'host' });
      }
    } catch (err) {
      console.error(err);
    } finally {
      this.busy = false;
      this.flushPendingTranscriptIfAny();
    }
  }

  // ==================== NHẮC NHẸ KHI IM LẶNG LÂU (1 LẦN) ====================

  startSilenceWatcher(qNum) {
    this.clearSilenceWatcher();
    if (this.silenceNudgedQuestion === qNum) return;
    this.silenceTimer = setTimeout(() => {
      if (this.state && this.state.phase === 'QUESTION_THINKING' && this.state.currentQuestionNumber === qNum && !this.speech.isSpeaking && !this.busy) {
        this.silenceNudgedQuestion = qNum;
        const nudge = 'Bạn cứ thoải mái suy nghĩ nhé, không giới hạn thời gian đâu — có thể chia sẻ hướng suy luận cùng tôi hoặc cân nhắc quyền trợ giúp bất cứ lúc nào!';
        this.showSubtitle('MC TRƯỜNG QUAY', nudge);
        this.speech.speak({ text: nudge, role: 'host' });
      }
    }, 45000);
  }

  clearSilenceWatcher() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  // ==================== RENDER TRẠNG THÁI GIAO DIỆN ====================

  applyState(state) {
    this.state = state;
    const frame = $('broadcastFrame');

    // Tên người chơi trên ghế nóng
    $('playerSeatName').textContent = (state.profile?.name || 'NGƯỜI CHƠI').toUpperCase();

    // Nút sửa hồ sơ chỉ hiện sau khi vào chương trình
    $('btnEditProfile').classList.toggle('hidden', state.phase === 'LOBBY' || state.phase === 'SUMMARY');

    // Control dock & Subtitle bar
    const inActiveStage = !['LOBBY', 'INTRO', 'SUMMARY'].includes(state.phase);
    $('controlDock').classList.toggle('hidden', !inActiveStage);
    $('subtitleBar').classList.toggle('hidden', !inActiveStage);

    // Hiển thị câu hỏi hay không
    const hasQuestionGraphics =
      Boolean(state.question) &&
      [
        'QUESTION_INTRO',
        'QUESTION_THINKING',
        'CONFIRM_ANSWER',
        'CONFIRM_WALK_AWAY',
        'LIFELINE_PAF',
        'LIFELINE_COMPANION',
        'LIFELINE_WISE',
        'LOCKED_REVEAL',
        'POST_ANSWER_CORRECT',
        'POST_ANSWER_WRONG',
        'WALK_AWAY_EPILOGUE',
        'VICTORY_EPILOGUE'
      ].includes(state.phase);

    $('questionLowerThird').classList.toggle('hidden', !hasQuestionGraphics);
    frame.classList.toggle('no-question', !hasQuestionGraphics);

    if (hasQuestionGraphics) {
      this.renderQuestionGraphics(state);
    }

    // Thang tiền & 4 biểu tượng trợ giúp
    this.renderPrizeLadder(state);
    this.renderLifelineBadges(state);

    // Khung trợ giúp tương tác
    this.renderLifelineOverlay();

    // Quick actions hợp lệ theo giai đoạn
    this.renderQuickActions(state);
    this.updateVoicePromptHints(state);

    // Màn hình tổng kết
    if (state.phase === 'SUMMARY') {
      this.renderSummaryScreen(state);
    } else {
      $('summaryOverlay').classList.add('hidden');
    }

    // Cập nhật nhật ký hội thoại nếu đang mở
    if (!$('transcriptDrawer').classList.contains('hidden')) {
      this.renderTranscript();
    }
  }

  renderQuestionGraphics(state) {
    const q = state.question;
    $('questionNumberChip').textContent = `CÂU HỎI ${q.number}`;
    $('questionPrizeChip').textContent = formatVndUpper(q.prize);
    $('questionTopicChip').textContent = q.topic || 'Tổng hợp';
    $('questionText').textContent = q.question;

    const lockedOrEnded =
      state.lockedOption !== null ||
      !['QUESTION_THINKING', 'CONFIRM_ANSWER', 'QUESTION_INTRO'].includes(state.phase);

    for (let i = 0; i < 4; i++) {
      const opt = q.options[i];
      const btn = $(`optBtn${i}`);
      $(`optText${i}`).textContent = opt.eliminated ? '' : opt.text;

      btn.classList.remove('selected', 'locked', 'correct', 'wrong', 'eliminated');
      btn.disabled = lockedOrEnded || opt.eliminated;

      if (opt.eliminated) {
        btn.classList.add('eliminated');
      }

      if (state.reveal) {
        if (i === state.reveal.correctIndex) {
          btn.classList.add('correct');
        } else if (state.reveal.selectedOption === i && !state.reveal.isCorrect) {
          btn.classList.add('wrong');
        }
      } else {
        if (state.lockedOption === i) {
          btn.classList.add('locked');
        } else if (state.selectedOption === i) {
          btn.classList.add('selected');
        }
      }
    }
  }

  renderPrizeLadder(state) {
    const list = $('prizeLadderList');
    const ladder = state?.prizeLadder || [
      1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000, 6_000_000, 8_000_000, 10_000_000,
      14_000_000, 22_000_000, 30_000_000, 60_000_000, 120_000_000, 250_000_000, 500_000_000
    ];
    const currentQ = state?.currentQuestionNumber || 0;
    const passed = state?.highestPassedQuestion || 0;

    list.innerHTML = '';
    for (let num = 15; num >= 1; num--) {
      const li = document.createElement('li');
      li.className = 'ladder-row';
      if (MILESTONES.has(num)) li.classList.add('milestone');
      if (num <= passed) li.classList.add('passed');
      if (num === currentQ) li.classList.add('active');

      li.innerHTML = `
        <span class="l-num">${num}</span>
        <span class="l-dot">◆</span>
        <span class="l-amt">${ladder[num - 1].toLocaleString('vi-VN')}</span>
      `;
      list.appendChild(li);
    }
  }

  renderLifelineBadges(state) {
    const map = [
      { id: 'btnLife5050', key: 'fiftyFifty' },
      { id: 'btnLifePAF', key: 'phoneAFriend' },
      { id: 'btnLifeCompanion', key: 'companion' },
      { id: 'btnLifeWise', key: 'wiseExperts' }
    ];
    const inPlay = ['QUESTION_THINKING', 'CONFIRM_ANSWER'].includes(state.phase) && state.lockedOption === null;

    for (const item of map) {
      const el = $(item.id);
      const st = state.lifelines?.[item.key]?.status || 'available';
      el.classList.remove('locked', 'used');
      if (st === 'locked') el.classList.add('locked');
      if (st === 'used') el.classList.add('used');
      el.disabled = !inPlay || st !== 'available';
    }
  }

  renderLifelineOverlay() {
    const overlay = $('lifelineStageOverlay');
    const st = this.state;
    if (!st || !st.activeLifeline || !['LIFELINE_PAF', 'LIFELINE_COMPANION', 'LIFELINE_WISE'].includes(st.phase)) {
      overlay.classList.add('hidden');
      this.stopLifelineCountdown();
      return;
    }

    overlay.classList.remove('hidden');
    const active = st.activeLifeline;
    const preRow = $('pafPreClockRow');
    const timerBox = $('lifelineTimerBox');

    if (st.phase === 'LIFELINE_PAF') {
      $('lifelineBadge').textContent = 'GỌI ĐIỆN THOẠI CHO NGƯỜI THÂN';
      $('lifelineTitle').textContent = `Đường dây tới: ${active.targetName}`;
      $('lifelineSub').textContent = `${active.relation || 'Người thân'} · Đồng hồ 30 giây chỉ chạy sau khi bắt đầu hỏi`;
      preRow.classList.toggle('hidden', active.subState !== 'CONNECTING');
      timerBox.classList.toggle('hidden', active.subState === 'CONNECTING');
      $('btnLifelineEnd').textContent = 'Kết thúc cuộc gọi sớm';
    } else if (st.phase === 'LIFELINE_COMPANION') {
      $('lifelineBadge').textContent = 'HỎI Ý KIẾN BẠN ĐỒNG HÀNH';
      $('lifelineTitle').textContent = `${active.targetName} — Tại sân khấu trường quay`;
      $('lifelineSub').textContent = `${active.relation || 'Bạn đồng hành'} · Trao đổi trực tiếp, không có bình chọn khán giả`;
      preRow.classList.add('hidden');
      timerBox.classList.add('hidden');
      $('btnLifelineEnd').textContent = 'Cảm ơn & Quay lại ghế nóng';
    } else if (st.phase === 'LIFELINE_WISE') {
      $('lifelineBadge').textContent = 'HỎI Ý KIẾN HAI NHÀ THÔNG THÁI (TỪ CÂU 6)';
      const [e1, e2] = active.experts || [];
      $('lifelineTitle').textContent = `${e1?.name || 'Nhà thông thái 1'} & ${e2?.name || 'Nhà thông thái 2'}`;
      $('lifelineSub').textContent = '30 giây phân tích và phản biện từ hai chuyên gia độc lập';
      preRow.classList.add('hidden');
      timerBox.classList.remove('hidden');
      $('btnLifelineEnd').textContent = 'Cảm ơn hai nhà thông thái';
    }

    const box = $('lifelineDialogueBox');
    box.textContent = '';
    const msgs = active.messages || [];
    if (msgs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'muted-note';
      empty.textContent = 'Đường dây đã sẵn sàng. Hãy bấm nút hoặc nói/gõ để bắt đầu trao đổi!';
      box.appendChild(empty);
    } else {
      for (const m of msgs) {
        const div = document.createElement('div');
        div.className = `life-msg ${m.role === 'player' ? 'player' : m.expertId === 'expert_2' ? 'expert2' : ''}`;
        const label = m.role === 'player' ? (st.profile.name || 'Bạn') : (m.speakerName || 'Trợ giúp');
        const strong = document.createElement('strong');
        strong.textContent = label;
        const span = document.createElement('span');
        span.textContent = m.text || m.speech || '';
        div.appendChild(strong);
        div.appendChild(span);
        box.appendChild(div);
      }
      box.scrollTop = box.scrollHeight;
    }
  }

  renderQuickActions(state) {
    const bar = $('quickActionsBar');
    bar.innerHTML = '';

    const addBtn = (label, cls, onClick) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tv-btn ${cls}`;
      btn.textContent = label;
      btn.addEventListener('click', onClick);
      bar.appendChild(btn);
    };

    switch (state.phase) {
      case 'INTERVIEW':
        addBtn('Chuyển sang Phổ biến Luật chơi →', 'tv-btn-amber', () => this.goToRules());
        break;
      case 'RULES':
        addBtn('Tôi đã hiểu luật & Sẵn sàng vào Câu 1!', 'tv-btn-primary', () => this.confirmReadyForQ1());
        break;
      case 'QUESTION_THINKING':
        if (state.selectedOption !== null) {
          addBtn(`Chốt đáp án ${OPTION_LETTERS[state.selectedOption]}`, 'tv-btn-primary', () => this.confirmLockInAnswer());
        }
        addBtn(`Dừng cuộc chơi (Nhận ${formatVnd(state.walkAwayAmount)})`, 'tv-btn-ghost', () => this.requestWalkAway());
        break;
      case 'CONFIRM_ANSWER':
        addBtn(`Xác nhận CHỐT ${OPTION_LETTERS[state.selectedOption]} là đáp án cuối cùng`, 'tv-btn-primary', () => this.confirmLockInAnswer());
        addBtn('Chưa chốt · Nghĩ thêm / Đổi ý', 'tv-btn-ghost', () => this.cancelOptionConfirmation());
        addBtn(`Dừng cuộc chơi (${formatVnd(state.walkAwayAmount)})`, 'tv-btn-danger', () => this.requestWalkAway());
        break;
      case 'CONFIRM_WALK_AWAY':
        addBtn(`Xác nhận DỪNG CUỘC CHƠI (Nhận ${formatVnd(state.walkAwayAmount)})`, 'tv-btn-danger', () => this.confirmWalkAway());
        addBtn('Tiếp tục suy nghĩ, không dừng', 'tv-btn-emerald', () => this.cancelWalkAway());
        break;
      case 'POST_ANSWER_CORRECT':
        if (state.currentQuestionNumber <= 4) {
          addBtn(`Sang Câu ${state.currentQuestionNumber + 1} ngay →`, 'tv-btn-primary', () => this.goToNextQuestion());
        } else {
          addBtn(`Tiếp tục sang Câu ${state.currentQuestionNumber + 1} →`, 'tv-btn-primary', () => this.goToNextQuestion());
          addBtn(`Dừng tại đây (Nhận ${formatVnd(state.walkAwayAmount)})`, 'tv-btn-ghost', () => this.requestWalkAway());
        }
        break;
      case 'WALK_AWAY_EPILOGUE':
        if (state.allowedActions?.includes('WALK_AWAY_GUESS') && state.walkAwayGuess === null && state.question) {
          for (const opt of state.question.options) {
            if (!opt.eliminated) {
              addBtn(`Đoán thử ${opt.letter}`, 'tv-btn-blue', () => this.sendWalkAwayGuess(opt.index));
            }
          }
          addBtn('Xem đáp án ngay', 'tv-btn-ghost', () => this.sendWalkAwayGuess(null));
        }
        addBtn('Tổng kết chương trình', 'tv-btn-primary', () => this.finishShowToSummary());
        break;
      case 'POST_ANSWER_WRONG':
      case 'VICTORY_EPILOGUE':
        addBtn('Kết thúc & Xem bảng tổng kết', 'tv-btn-primary', () => this.finishShowToSummary());
        break;
    }
  }

  renderSummaryScreen(state) {
    const out = state.outcome || { type: 'WALK_AWAY', finalPrize: 0, highestPassedQuestion: 0 };
    const headlineMap = {
      VICTORY: 'XUẤT SẮC CHINH PHỤC 500 TRIỆU ĐỒNG!',
      WALK_AWAY: 'QUYẾT ĐỊNH DỪNG CUỘC CHƠI ĐẦY BẢN LĨNH',
      WRONG: 'CẢM ƠN HÀNH TRÌNH ĐÁNG NHỚ TRÊN GHẾ NÓNG'
    };
    const tagMap = {
      VICTORY: 'TÂN TRIỆU PHÚ 2026',
      WALK_AWAY: 'CHỦ ĐỘNG DỪNG',
      WRONG: 'MỐC AN TOÀN'
    };

    $('summaryHeadline').textContent = headlineMap[out.type] || 'KẾT THÚC CHƯƠNG TRÌNH';
    $('summaryOutcomeTag').textContent = tagMap[out.type] || 'HOÀN THÀNH';
    $('summaryPayee').textContent = `Người chơi: ${state.profile?.name || 'Thí sinh ghế nóng'}`;
    $('summaryPrize').textContent = formatVndUpper(out.finalPrize);
    $('summaryStats').textContent = `Số câu trả lời đúng: ${out.highestPassedQuestion}/15 · Tiền thưởng chỉ mang tính mô phỏng.`;

    $('prizeBanner').classList.add('hidden');
    $('chequeBanner').classList.add('hidden');
    $('summaryOverlay').classList.remove('hidden');
  }

  renderTranscript() {
    const list = $('transcriptList');
    list.textContent = '';
    const history = this.state?.conversationHistory || [];
    for (const m of history) {
      const div = document.createElement('div');
      div.className = `t-entry ${m.role === 'player' ? 'player' : ''}`;
      const strong = document.createElement('strong');
      strong.textContent = m.speakerName || m.role || '';
      const body = document.createElement('div');
      body.textContent = m.text || '';
      div.appendChild(strong);
      div.appendChild(body);
      list.appendChild(div);
    }
    list.scrollTop = list.scrollHeight;
  }

  // ==================== VISUAL HELPERS ====================

  showToast(message, kind = 'info', durationMs = 3800) {
    const el = $('broadcastToast');
    if (!el || !message) return;
    clearTimeout(this.toastTimer);
    el.textContent = String(message);
    el.className = `broadcast-toast ${kind}`;
    this.toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, durationMs);
  }

  setLadderOpen(open) {
    this.ladderOpen = Boolean(open);
    $('ladderPanel').classList.toggle('collapsed', !this.ladderOpen);
    $('broadcastFrame').classList.toggle('ladder-open', this.ladderOpen);
  }

  showSubtitle(speaker, text) {
    $('subtitleSpeaker').textContent = (speaker || 'MC TRƯỜNG QUAY').toUpperCase();
    $('subtitleText').textContent = text || '';
    $('subtitleBar').classList.remove('hidden');
  }

  showPrizeBanner(label, amountText) {
    $('prizeBannerLabel').textContent = label;
    $('prizeBannerAmount').textContent = amountText;
    $('prizeBanner').classList.remove('hidden');
  }

  showChequeBanner(payee, amountText, note) {
    $('chequePayeeName').textContent = payee;
    $('chequeAmount').textContent = amountText;
    $('chequeNote').textContent = note;
    $('chequeBanner').classList.remove('hidden');
  }

  updateVoicePromptHints(state) {
    const input = $('chatInput');
    if (!input || !state) return;
    const hints = {
      INTERVIEW: 'Nói chuyện tự nhiên với MC hoặc nói "Vào luật chơi"...',
      RULES: 'Nói "Sẵn sàng" để vào Câu 1, hoặc hỏi thêm về luật chơi...',
      QUESTION_INTRO: 'MC đang đọc câu hỏi — bạn có thể nói chọn A, B, C, D bất cứ lúc nào...',
      QUESTION_THINKING: 'Nói "Chọn A/B/C/D", đọc tên đáp án, xin trợ giúp hoặc "Dừng cuộc chơi"...',
      CONFIRM_ANSWER: `Đang chờ xác nhận ${OPTION_LETTERS[state.selectedOption] || ''} — nói "Chắc chắn" / "Chốt" để khóa, hoặc "Đổi sang..." / "Chưa"...`,
      CONFIRM_WALK_AWAY: 'Nói "Chắc chắn dừng" để bảo toàn tiền thưởng, hoặc "Chơi tiếp"...',
      POST_ANSWER_CORRECT: 'Nói "Tiếp tục" để sang câu sau, hoặc "Dừng cuộc chơi"...',
      WALK_AWAY_EPILOGUE: 'Nói thử phương án A/B/C/D để đoán vui, hoặc "Kết thúc"...'
    };
    input.placeholder = hints[state.phase] || 'Nói trực tiếp qua micro (hoặc bấm Space / gõ chữ) để trao đổi với MC...';
  }

  handleSpeakingVisual(speaking, role) {
    $('hostAvatarRing').classList.toggle('speaking', speaking && role === 'host');
  }

  handleListeningVisual(listening, paused) {
    const btn = $('btnMic');
    btn.classList.toggle('active', listening);
    btn.classList.toggle('paused', paused);
    $('playerAvatarRing').classList.toggle('speaking', listening);
    $('micLabel').textContent = listening ? 'Đang nghe...' : paused ? 'Tạm ngưng' : 'Nghe liên tục';
    if (listening && this.state) {
      if (this.state.phase === 'CONFIRM_ANSWER') {
        const L = OPTION_LETTERS[this.state.selectedOption] || '';
        this.setStatusPill(`Đang nghe — nói "Chắc chắn" / "Chốt" để khóa ${L}, hoặc "Đổi sang..."`, 'listening');
      } else if (this.state.phase === 'QUESTION_THINKING') {
        this.setStatusPill('Đang nghe — nói "Chọn A/B/C/D" hoặc tên đáp án...', 'listening');
      } else if (this.state.phase === 'CONFIRM_WALK_AWAY') {
        this.setStatusPill('Đang nghe — nói "Chắc chắn dừng" hoặc "Chơi tiếp"...', 'listening');
      }
    }
  }

  setStatusPill(label, kind = 'idle') {
    const el = $('statusPill');
    el.textContent = label;
    el.className = `status-pill ${kind !== 'idle' ? kind : ''}`;
  }

  resetToLobby() {
    this.audio.stopAll();
    this.speech.stopSpeaking();
    if (this.speech.aiRecording) this.speech.stopAiRecording(false);
    if (this.speech.micWanted || this.speech.isListening) this.speech.toggleMic();
    this.stopLifelineCountdown();
    this.clearSilenceWatcher();
    localStorage.removeItem(SESSION_STORAGE_KEY);
    this.sessionId = null;
    this.state = null;
    this.silenceNudgedQuestion = null;

    $('summaryOverlay').classList.add('hidden');
    $('prizeBanner').classList.add('hidden');
    $('chequeBanner').classList.add('hidden');
    $('lifelineStageOverlay').classList.add('hidden');
    $('questionLowerThird').classList.add('hidden');
    $('controlDock').classList.add('hidden');
    $('subtitleBar').classList.add('hidden');
    $('resumeBanner').classList.add('hidden');
    $('lobbyOverlay').classList.remove('hidden');
    this.setLadderOpen(false);
    this.stage.setMood('lobby');
    this.stage.setCamera('wide');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__ALTP_APP__ = new AltpApp();
});
