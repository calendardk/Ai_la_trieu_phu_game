/**
 * AudioDirector — Điều phối toàn bộ âm thanh gốc trong thư mục /audio/
 * Chỉ sử dụng các tệp gốc không có hậu tố (1), (2)...
 * Phân kênh độc lập: music (nhạc nền), suspense (hồi hộp chốt), sfx (cue một lần), clock (đồng hồ 30s), voice (giọng đọc).
 * Hỗ trợ ducking tự động khi MC/nhân vật trợ giúp nói, crossfade/trim các file dài như Let's Play và Final Answer.
 */

const STORAGE_KEY = 'altp_2026_audio_prefs';

function audioUrl(filename) {
  return `/audio/${encodeURIComponent(filename)}`;
}

export const AUDIO_MAP = {
  introClassic: 'Nhac_mo_dau_2005-2008.ogg',
  showOpen: 'Bat_dau.ogg',
  toHotSeat: 'Len_ghe_nong.ogg',
  rulesBed: 'Gioi_thieu_luat_choi.ogg',
  ruleIcon5050: '50-50.mp3.mpeg',
  ruleIconPAF: 'PAF.mp3.mpeg',
  ruleIconCompanion: 'ATA.mp3.mpeg',
  preLifelineCue: 'Xem_ket_qua.ogg',
  fiftyFiftyFx: '5050.ogg',
  pafReady: 'Phone_a_Friend_Ready.ogg',
  pafClock: 'Phone_a_Friend_Clock.ogg',
  companionReady: 'Ask_the_Audience_Ready.ogg',
  companionDone: 'Ask_the_Audience_Result.ogg',
  wiseReady: 'Ask_the_Expert_Ready.ogg',
  wiseSting: 'Tuvantaicho.ogg',
  endRun: 'Het_luot_choi.ogg'
};

export function getLetsPlayFile(qNum) {
  if (qNum === 1 || qNum === 6 || qNum === 11) return "Q1-6-11_-_Let's_Play.ogg";
  if (qNum === 7 || qNum === 12) return "Q7-12_-_Let's_Play.ogg";
  if (qNum === 8 || qNum === 13) return "Q8-13_-_Let's_Play.ogg";
  if (qNum === 9 || qNum === 14) return "Q9-14_-_Let's_Play.ogg";
  if (qNum === 10 || qNum === 15) return "Q10-15_-_Let's_Play.ogg";
  return null; // Câu 2..5 nối liền nhạc nền 1-5.ogg không cần phát lại Let's Play dài
}

export function getQuestionBedFile(qNum) {
  if (qNum >= 1 && qNum <= 5) return '1-5.ogg';
  if (qNum >= 6 && qNum <= 15) return `${qNum}.ogg`;
  return '1-5.ogg';
}

export function getFinalAnswerFile(qNum) {
  if (qNum <= 5) return null; // Câu 1–5 công bố nhanh gọn
  if (qNum === 6 || qNum === 11) return 'C6,_11_cau_tra_loi_cuoi_cung.ogg';
  if (qNum === 7 || qNum === 12) return 'C7,_12_cau_tra_loi_cuoi_cung.ogg';
  if (qNum === 8 || qNum === 13) return 'C8,_13_cau_tra_loi_cuoi_cung.ogg';
  if (qNum === 9 || qNum === 14) return 'C9,_14_cau_tra_loi_cuoi_cung.ogg';
  if (qNum === 10 || qNum === 15) return 'C10,_15_cau_tra_loi_cuoi_cung.ogg';
  return 'C6,_11_cau_tra_loi_cuoi_cung.ogg';
}

export function getCorrectCueFile(qNum) {
  if (qNum >= 1 && qNum <= 4) return 'C1-4---Dung.ogg';
  if (qNum === 5) return 'C5---Dung.ogg';
  if (qNum === 6) return 'C6,_11_dung.ogg';
  if (qNum === 7) return 'C7,_12_dung.ogg';
  if (qNum === 8) return 'C8,_13_dung.ogg';
  // Gói âm thanh không có file C9_dung riêng; dùng cue đúng gần nhất C8,_13_dung.ogg theo hướng dẫn
  if (qNum === 9) return 'C8,_13_dung.ogg';
  if (qNum === 10) return 'C10_dung.ogg';
  if (qNum === 11) return 'Q11-correct.ogg';
  if (qNum === 12) return 'Q12-correct.ogg';
  if (qNum === 13) return 'Q13-correct.ogg';
  if (qNum === 14) return 'Q14-correct.ogg';
  return 'C15_dung.ogg';
}

export function getWrongCueFile(qNum) {
  if (qNum <= 5) return 'C1-5_sai.ogg';
  if (qNum === 6 || qNum === 11) return 'C6,_11_sai.ogg';
  if (qNum === 7 || qNum === 12) return 'C7,_12_sai.ogg';
  if (qNum === 8 || qNum === 13) return 'C8,_13_sai.ogg';
  if (qNum === 9 || qNum === 14) return 'C9,_14_sai.ogg';
  if (qNum === 10) return 'C10_sai.ogg';
  return 'C15_sai.ogg';
}

class AudioChannel {
  constructor(name) {
    this.name = name;
    this.audio = null;
    this.currentFile = null;
    this.baseGain = 1;
    this.duckMultiplier = 1;
    this.masterMuted = false;
    this.fadeTimer = null;
    this.trimTimer = null;
  }

  effectiveVolume() {
    if (this.masterMuted) return 0;
    return Math.max(0, Math.min(1, this.baseGain * this.duckMultiplier));
  }

  applyVolume() {
    if (this.audio) {
      this.audio.volume = this.effectiveVolume();
    }
  }

  clearTimers() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.trimTimer) {
      clearTimeout(this.trimTimer);
      this.trimTimer = null;
    }
  }

  play(filename, { loop = false, maxDurationMs = null, fadeInMs = 0, fadeOutBeforeEndMs = 450, keepIfSame = false } = {}) {
    if (!filename) return Promise.resolve(false);
    if (keepIfSame && this.currentFile === filename && this.audio && !this.audio.paused) {
      this.applyVolume();
      return Promise.resolve(true);
    }

    this.stopImmediate();
    const el = new Audio(audioUrl(filename));
    el.loop = loop;
    el.preload = 'auto';
    el.volume = fadeInMs > 0 ? 0 : this.effectiveVolume();
    this.audio = el;
    this.currentFile = filename;

    if (fadeInMs > 0) {
      const target = this.effectiveVolume();
      const steps = Math.max(4, Math.floor(fadeInMs / 40));
      let step = 0;
      this.fadeTimer = setInterval(() => {
        step += 1;
        if (!this.audio || this.audio !== el) {
          this.clearTimers();
          return;
        }
        el.volume = Math.min(this.effectiveVolume(), (target * step) / steps);
        if (step >= steps) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
          this.applyVolume();
        }
      }, 40);
    }

    if (maxDurationMs && maxDurationMs > 0) {
      const fadeDelay = Math.max(100, maxDurationMs - fadeOutBeforeEndMs);
      this.trimTimer = setTimeout(() => {
        if (this.audio === el) {
          this.fadeOutAndStop(fadeOutBeforeEndMs);
        }
      }, fadeDelay);
    }

    return el.play().then(() => true).catch(() => false);
  }

  fadeOutAndStop(durationMs = 450) {
    const el = this.audio;
    if (!el) return Promise.resolve();
    this.clearTimers();

    const startVol = el.volume;
    if (startVol <= 0.01 || durationMs <= 40) {
      this.stopImmediate();
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const steps = Math.max(4, Math.floor(durationMs / 40));
      let step = 0;
      this.fadeTimer = setInterval(() => {
        step += 1;
        if (this.audio !== el) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
          return resolve();
        }
        el.volume = Math.max(0, startVol * (1 - step / steps));
        if (step >= steps) {
          this.stopImmediate();
          resolve();
        }
      }, 40);
    });
  }

  stopImmediate() {
    this.clearTimers();
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // ignore
      }
      this.audio = null;
      this.currentFile = null;
    }
  }
}

export class AudioDirector {
  constructor() {
    this.prefs = this.loadPrefs();
    this.unlocked = false;
    this.ducked = false;

    this.music = new AudioChannel('music');
    this.suspense = new AudioChannel('suspense');
    this.sfx = new AudioChannel('sfx');
    this.clock = new AudioChannel('clock');

    this.syncChannelGains();
  }

  loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          music: typeof p.music === 'number' ? p.music : 0.65,
          sfx: typeof p.sfx === 'number' ? p.sfx : 0.85,
          voice: typeof p.voice === 'number' ? p.voice : 1.0,
          muted: Boolean(p.muted)
        };
      }
    } catch {
      // ignore
    }
    return { music: 0.65, sfx: 0.85, voice: 1.0, muted: false };
  }

  savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
    } catch {
      // ignore
    }
  }

  setPrefs(patch) {
    this.prefs = { ...this.prefs, ...patch };
    this.savePrefs();
    this.syncChannelGains();
  }

  getVoiceVolume() {
    return this.prefs.muted ? 0 : this.prefs.voice;
  }

  syncChannelGains() {
    const duck = this.ducked ? 0.28 : 1.0;
    this.music.baseGain = this.prefs.music;
    this.music.duckMultiplier = duck;
    this.music.masterMuted = this.prefs.muted;
    this.music.applyVolume();

    this.suspense.baseGain = Math.min(1, this.prefs.music * 1.05);
    this.suspense.duckMultiplier = this.ducked ? 0.34 : 1.0;
    this.suspense.masterMuted = this.prefs.muted;
    this.suspense.applyVolume();

    this.sfx.baseGain = this.prefs.sfx;
    this.sfx.duckMultiplier = this.ducked ? 0.65 : 1.0;
    this.sfx.masterMuted = this.prefs.muted;
    this.sfx.applyVolume();

    this.clock.baseGain = Math.min(1, this.prefs.music * 0.9);
    this.clock.duckMultiplier = this.ducked ? 0.35 : 1.0;
    this.clock.masterMuted = this.prefs.muted;
    this.clock.applyVolume();
  }

  unlock() {
    this.unlocked = true;
  }

  setDucking(active) {
    this.ducked = Boolean(active);
    this.syncChannelGains();
  }

  stopAll() {
    this.music.stopImmediate();
    this.suspense.stopImmediate();
    this.sfx.stopImmediate();
    this.clock.stopImmediate();
  }

  // ==================== CÁC KỊCH BẢN ÂM THANH ĐỒNG BỘ ====================

  playClassicIntro() {
    this.suspense.stopImmediate();
    this.clock.stopImmediate();
    return this.music.play(AUDIO_MAP.introClassic, { loop: false, fadeInMs: 250 });
  }

  async playToHotSeat() {
    await this.music.fadeOutAndStop(450);
    this.sfx.play(AUDIO_MAP.toHotSeat, { loop: false, maxDurationMs: 11000, fadeOutBeforeEndMs: 1200 });
  }

  async playRulesBed() {
    await this.sfx.fadeOutAndStop(300);
    return this.music.play(AUDIO_MAP.rulesBed, { loop: true, fadeInMs: 500, keepIfSame: true });
  }

  playRuleLifelineIcon(key) {
    const map = {
      fiftyFifty: AUDIO_MAP.ruleIcon5050,
      phoneAFriend: AUDIO_MAP.ruleIconPAF,
      companion: AUDIO_MAP.ruleIconCompanion
    };
    const file = map[key];
    if (file) this.sfx.play(file, { loop: false });
  }

  /**
   * Mở câu hỏi N: phát cue Let's Play (cắt gọn ~4.2s theo nhịp truyền hình, không phát lê thê 150s!)
   * rồi chuyển mượt sang nhạc nền cấp độ tương ứng (1-5.ogg nối tiếp xuyên suốt câu 1-5).
   */
  async playQuestionStart(qNum) {
    this.suspense.stopImmediate();
    this.clock.stopImmediate();

    const letsPlay = getLetsPlayFile(qNum);
    const bed = getQuestionBedFile(qNum);

    if (letsPlay) {
      await this.music.fadeOutAndStop(300);
      this.sfx.play(letsPlay, { loop: false, maxDurationMs: 4200, fadeOutBeforeEndMs: 650 });
      setTimeout(() => {
        // Chỉ bật nhạc nền nếu chưa bị chuyển sang suspense/reveal
        if (!this.suspense.audio) {
          this.music.play(bed, { loop: true, fadeInMs: 600, keepIfSame: true });
        }
      }, 2800);
    } else {
      // Câu 2..5: giữ tiếp mạch nhạc nền 1-5.ogg thật mượt
      this.music.play(bed, { loop: true, fadeInMs: 350, keepIfSame: true });
    }
  }

  ensureQuestionBed(qNum) {
    this.clock.stopImmediate();
    this.suspense.stopImmediate();
    const bed = getQuestionBedFile(qNum);
    return this.music.play(bed, { loop: true, fadeInMs: 500, keepIfSame: true });
  }

  /**
   * Khi chốt đáp án cuối cùng: dừng/fade nhạc câu hỏi trước, sau đó mới phát cue hồi hộp (câu 6–15).
   */
  async playFinalAnswerLock(qNum) {
    await this.music.fadeOutAndStop(350);
    const file = getFinalAnswerFile(qNum);
    if (file) {
      this.suspense.play(file, { loop: true, fadeInMs: 120 });
    }
  }

  /**
   * Công bố đáp án đúng/sai: NGẮT cue hồi hộp ngay trước khi phát tiếng kết quả.
   */
  async playRevealResult(qNum, isCorrect) {
    this.suspense.stopImmediate();
    this.clock.stopImmediate();
    if (qNum >= 5 || !isCorrect) {
      this.music.stopImmediate();
    }
    const cue = isCorrect ? getCorrectCueFile(qNum) : getWrongCueFile(qNum);
    return this.sfx.play(cue, { loop: false });
  }

  playPreLifelineCue() {
    return this.sfx.play(AUDIO_MAP.preLifelineCue, { loop: false });
  }

  playFiftyFifty() {
    return this.sfx.play(AUDIO_MAP.fiftyFiftyFx, { loop: false });
  }

  async playPhoneReady() {
    await this.music.fadeOutAndStop(350);
    return this.music.play(AUDIO_MAP.pafReady, { loop: true, fadeInMs: 400 });
  }

  async playPhoneClock30s() {
    await this.music.fadeOutAndStop(220);
    return this.clock.play(AUDIO_MAP.pafClock, { loop: false });
  }

  async stopClockAndResumeQuestion(qNum) {
    await this.clock.fadeOutAndStop(260);
    await this.music.fadeOutAndStop(260);
    if (qNum >= 1) {
      this.music.play(getQuestionBedFile(qNum), { loop: true, fadeInMs: 550 });
    }
  }

  async playCompanionReady() {
    await this.music.fadeOutAndStop(350);
    return this.music.play(AUDIO_MAP.companionReady, { loop: true, fadeInMs: 400 });
  }

  playCompanionDone() {
    return this.sfx.play(AUDIO_MAP.companionDone, { loop: false });
  }

  async playWiseExpertsStart() {
    await this.music.fadeOutAndStop(350);
    this.sfx.play(AUDIO_MAP.wiseSting, { loop: false });
    return this.music.play(AUDIO_MAP.wiseReady, { loop: true, fadeInMs: 450 });
  }

  async playEndOfRun() {
    await this.music.fadeOutAndStop(500);
    this.suspense.stopImmediate();
    this.clock.stopImmediate();
    return this.sfx.play(AUDIO_MAP.endRun, { loop: false });
  }
}
