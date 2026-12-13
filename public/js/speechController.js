/**
 * SpeechController — Điều khiển TTS (ưu tiên Gemini TTS đa model đồng nhất giọng nam miền Bắc)
 * và STT hai chế độ siêu nhạy:
 *   1. Thu âm AI (MediaRecorder + Gemini /api/stt, có VAD tự dừng khi dứt câu + chống vọng echoCancellation)
 *   2. Nghe liên tục nâng cao (Web Speech API continuous=true, interimResults=true, tự nối câu không rớt nhịp)
 */

const TTS_PREF_KEY = 'altp_2026_tts_prefs';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export class SpeechController {
  constructor(audioDirector, callbacks = {}) {
    this.audioDirector = audioDirector;
    this.onSpeakingChange = callbacks.onSpeakingChange || (() => {});
    this.onListeningChange = callbacks.onListeningChange || (() => {});
    this.onAiRecordingChange = callbacks.onAiRecordingChange || (() => {});
    this.onInterim = callbacks.onInterim || (() => {});
    this.onTranscript = callbacks.onTranscript || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});
    this.onTtsSource = callbacks.onTtsSource || (() => {});

    this.ttsPrefs = this.loadTtsPrefs();

    this.currentAudio = null;
    this.currentObjectUrl = null;
    this.ttsAbortController = null;
    this.isSpeaking = false;
    this.lastSpoken = null;
    this.speakSeq = 0;
    this.prefetchedBlobs = new Map();
    this.cachedBrowserVoices = [];

    if (window.speechSynthesis) {
      const refreshVoices = () => {
        try {
          this.cachedBrowserVoices = window.speechSynthesis.getVoices() || [];
        } catch {
          this.cachedBrowserVoices = [];
        }
      };
      refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }

    // 1. Web Speech API (continuous + interimResults)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.sttSupported = Boolean(SpeechRecognition);
    this.recognition = null;
    this.micWanted = false;
    this.isListening = false;
    this.pausedForTts = false;
    this.finalBuffer = '';
    this.interimBuffer = '';
    this.flushTimer = null;
    this.startRetryTimer = null;
    this.startRetryCount = 0;
    this.autoListenEnabled = true;

    // 2. Gemini AI Audio Capture (MediaRecorder + Web Audio VAD)
    this.aiRecording = false;
    this.mediaStream = null;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.vadContext = null;
    this.vadInterval = null;
    this.vadSpeechDetected = false;
    this.vadLastSoundTs = 0;

    if (this.sttSupported) {
      this._initWebSpeech(SpeechRecognition);
    }
  }

  loadTtsPrefs() {
    try {
      const raw = localStorage.getItem(TTS_PREF_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return { noBrowserFallbackWhenQuota: p.noBrowserFallbackWhenQuota !== false };
      }
    } catch {
      // ignore
    }
    return { noBrowserFallbackWhenQuota: true };
  }

  setTtsPrefs(patch) {
    this.ttsPrefs = { ...this.ttsPrefs, ...patch };
    try {
      localStorage.setItem(TTS_PREF_KEY, JSON.stringify(this.ttsPrefs));
    } catch {
      // ignore
    }
  }

  // ==================== CHẾ ĐỘ 1: WEB SPEECH LIÊN TỤC SIÊU NHẠY ====================

  _initWebSpeech(SpeechRecognition) {
    this.recognition = new SpeechRecognition();
    this.recognition.lang = 'vi-VN';
    this.recognition.interimResults = true;
    this.recognition.continuous = true;
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      clearTimeout(this.startRetryTimer);
      this.startRetryCount = 0;
      this.isListening = true;
      this.onListeningChange(true, false);
      this.onStatus('Đang nghe liên tục — mời bạn nói đáp án hoặc xác nhận...', 'listening');
    };

    this.recognition.onresult = (event) => {
      if (this.isSpeaking) return;

      let newFinal = '';
      let currentInterim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || '';
        if (res.isFinal) {
          newFinal += ` ${txt}`;
        } else {
          currentInterim += ` ${txt}`;
        }
      }

      if (newFinal.trim()) {
        this.finalBuffer = `${this.finalBuffer} ${newFinal}`.trim();
      }
      this.interimBuffer = currentInterim.trim();

      const preview = `${this.finalBuffer} ${this.interimBuffer}`.trim();
      this.onInterim(preview);

      clearTimeout(this.flushTimer);
      const isQuickCommand =
        /^(a|b|c|d|bê|xê|cê|dê|đê|chọn\s+\S+|chốt(\s+\S+)?|chắc chắn(\s+rồi)?|đúng rồi|đúng|vâng|dạ|ừ|ok|có|không|chưa|tiếp tục|sẵn sàng)$/i.test(
          preview
        );
      if (this.finalBuffer && !this.interimBuffer) {
        // Phản hồi nhanh cho lệnh ngắn rõ ràng ("chọn B", "chắc chắn", "chốt"), giữ 1.1s cho câu dài hơn
        this.flushTimer = setTimeout(() => this._flushSpeechBuffer(), isQuickCommand ? 550 : 1100);
      } else if (preview) {
        this.flushTimer = setTimeout(() => this._flushSpeechBuffer(), isQuickCommand ? 1100 : 1850);
      }
    };

    this.recognition.onerror = (event) => {
      if (event.error === 'no-speech') {
        // Hoàn toàn bình thường khi người chơi đang suy nghĩ
        return;
      }
      if (event.error === 'aborted' && (this.pausedForTts || this.isSpeaking || this.aiRecording)) {
        // Đây là lần chủ động tạm dừng micro để MC nói hoặc chuyển sang Thu âm AI — không tắt micWanted
        this.isListening = false;
        return;
      }
      this.isListening = false;
      this.onListeningChange(false, this.pausedForTts);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.micWanted = false;
        this.onStatus('Micro chưa được cấp quyền (bạn vẫn có thể gõ chữ)', 'idle');
      } else if (event.error === 'audio-capture') {
        this.micWanted = false;
        this.onStatus('Không tìm thấy micro trên máy', 'idle');
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      // Nếu còn chữ dở trong buffer trước khi Chrome tự đóng phiên, đẩy ra ngay không làm mất lời!
      if ((this.finalBuffer || this.interimBuffer) && !this.isSpeaking) {
        this._flushSpeechBuffer();
      }
      this.onListeningChange(false, this.pausedForTts);
      if (this.micWanted && !this.isSpeaking && !this.pausedForTts && !this.aiRecording) {
        this._scheduleRecognitionStart(160);
      }
    };
  }

  _flushSpeechBuffer() {
    clearTimeout(this.flushTimer);
    const full = `${this.finalBuffer} ${this.interimBuffer}`.replace(/\s+/g, ' ').trim();
    this.finalBuffer = '';
    this.interimBuffer = '';
    this.onInterim('');
    if (!full || this.isSpeaking) return;

    // Lọc bỏ các mảnh 1 từ ngập ngừng vô nghĩa (KHÔNG lọc "chắc", "ừ", "có", "A/B/C/D" để người chơi trả lời ngắn được ngay!)
    const norm = full.toLowerCase().trim();
    const strayFillers = new Set(['em', 'mình', 'tôi', 'cái', 'cho', 'à', 'ờ', 'ủa', 'thì', 'mà', 'nhưng', 'này', 'kia', 'tem', 'chậu']);
    if (strayFillers.has(norm)) {
      this.onStatus(`Đang nghe... (vừa nghe "${full}", mời nói trọn câu)`, 'listening');
      return;
    }

    this.onTranscript(full);
  }

  toggleMic() {
    if (this.aiRecording) {
      this.stopAiRecording(false);
    }
    if (!this.sttSupported) {
      this.onStatus('Trình duyệt không hỗ trợ nghe liên tục — hãy dùng nút Thu âm AI', 'idle');
      return false;
    }

    if (this.isSpeaking) {
      this.stopSpeaking();
    }

    if (this.micWanted || this.isListening) {
      this.micWanted = false;
      this.pausedForTts = false;
      clearTimeout(this.flushTimer);
      clearTimeout(this.startRetryTimer);
      this.finalBuffer = '';
      this.interimBuffer = '';
      this.onInterim('');
      this._stopRecognitionSafe();
      this.onListeningChange(false, false);
      this.onStatus('Micro nghe liên tục đang tắt', 'idle');
      return false;
    }

    this.micWanted = true;
    this.pausedForTts = false;
    this.startRetryCount = 0;
    this._startRecognitionSafe();
    return true;
  }

  /**
   * Bật micro nghe liên tục (không tắt nếu đã bật) — dùng để tự động lắng nghe khi vào trường quay hoặc sau khi MC hỏi xác nhận.
   */
  ensureContinuousListening() {
    if (!this.sttSupported || this.aiRecording) return false;
    this.micWanted = true;
    if (this.isSpeaking) {
      this.pausedForTts = true;
      this.onListeningChange(false, true);
      return true;
    }
    this.pausedForTts = false;
    if (!this.isListening) {
      this._scheduleRecognitionStart(120);
    }
    return true;
  }

  _scheduleRecognitionStart(delayMs = 180) {
    clearTimeout(this.startRetryTimer);
    this.startRetryTimer = setTimeout(() => {
      if (this.micWanted && !this.isSpeaking && !this.pausedForTts && !this.isListening && !this.aiRecording) {
        this._startRecognitionSafe();
      }
    }, delayMs);
  }

  _startRecognitionSafe() {
    if (!this.recognition || this.isListening || this.isSpeaking || this.aiRecording) return;
    try {
      this.recognition.start();
    } catch {
      // Chrome đôi khi ném InvalidStateError nếu phiên abort() trước chưa đóng xong hẳn -> thử lại tự động!
      if (this.micWanted && this.startRetryCount < 6) {
        this.startRetryCount += 1;
        this._scheduleRecognitionStart(320 * this.startRetryCount);
      }
    }
  }

  _stopRecognitionSafe() {
    if (!this.recognition) return;
    try {
      this.recognition.abort();
    } catch {
      // ignore
    }
  }

  // ==================== CHẾ ĐỘ 2: THU ÂM AI GEMINI SIÊU NHẠY ====================

  async toggleAiMic() {
    // Nếu đang thu -> dừng và gửi phiên âm ngay!
    if (this.aiRecording) {
      this.stopAiRecording(true);
      return false;
    }

    // Barge-in: ngắt lời MC & tạm dừng Web Speech để thu âm sạch tuyệt đối
    if (this.isSpeaking) this.stopSpeaking();
    if (this.micWanted || this.isListening) {
      this.pausedForTts = true;
      this._stopRecognitionSafe();
      this.onListeningChange(false, true);
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      this.onStatus('Trình duyệt không hỗ trợ ghi âm micro — hãy dùng nút Nghe liên tục hoặc gõ chữ', 'idle');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1
        }
      });

      this.mediaStream = stream;
      this.audioChunks = [];
      this.aiRecording = true;
      this.vadSpeechDetected = false;
      this.vadLastSoundTs = Date.now();
      const startedAt = Date.now();

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      const chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      this.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.audioChunks.push(ev.data);
      };

      // Giảm nhẹ nhạc nền trong lúc người chơi thu âm để giọng rõ tối đa
      this.audioDirector.setDucking(true);
      this.onAiRecordingChange(true, 0);
      this.onStatus('Đang thu âm AI... (nói xong tự gửi hoặc bấm lại)', 'listening');

      // Thiết lập bộ đo âm lượng & tự động nhận diện dứt câu (VAD)
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.vadContext = new AudioCtx();
          const src = this.vadContext.createMediaStreamSource(stream);
          const analyser = this.vadContext.createAnalyser();
          analyser.fftSize = 512;
          src.connect(analyser);
          const buf = new Float32Array(analyser.fftSize);

          this.vadInterval = setInterval(() => {
            if (!this.aiRecording) return;
            analyser.getFloatTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
            const rms = Math.sqrt(sum / buf.length);
            const level = Math.min(1, rms * 10);
            this.onAiRecordingChange(true, level);

            const now = Date.now();
            if (rms > 0.012) {
              this.vadSpeechDetected = true;
              this.vadLastSoundTs = now;
            }
            // Sau khi đã nghe thấy giọng nói rồi im lặng 1.15 giây -> tự động gửi nhanh gọn!
            if (this.vadSpeechDetected && now - this.vadLastSoundTs > 1150 && now - startedAt > 650) {
              this.stopAiRecording(true);
            }
            // An toàn tối đa 15 giây cho mỗi lượt nói
            if (now - startedAt > 15000) {
              this.stopAiRecording(true);
            }
          }, 90);
        }
      } catch {
        // Vẫn thu âm bình thường nếu Web Audio analyser không khả dụng
      }

      recorder.start(150);
      return true;
    } catch (err) {
      this.aiRecording = false;
      this.onAiRecordingChange(false, 0);
      this.onStatus('Không truy cập được micro — hãy kiểm tra quyền micro trình duyệt', 'idle');
      return false;
    }
  }

  stopAiRecording(transcribe = true) {
    if (!this.aiRecording) return;
    this.aiRecording = false;
    clearInterval(this.vadInterval);
    this.vadInterval = null;
    if (this.vadContext) {
      try { this.vadContext.close(); } catch { /* ignore */ }
      this.vadContext = null;
    }
    this.onAiRecordingChange(false, 0);
    if (!this.isSpeaking) this.audioDirector.setDucking(false);

    const recorder = this.mediaRecorder;
    const stream = this.mediaStream;
    this.mediaRecorder = null;
    this.mediaStream = null;

    if (!recorder) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      return;
    }

    recorder.onstop = async () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (!transcribe || this.audioChunks.length === 0) {
        this._resumeMicAfterTts();
        return;
      }

      const mimeType = recorder.mimeType || 'audio/webm';
      const blob = new Blob(this.audioChunks, { type: mimeType });
      this.audioChunks = [];
      if (blob.size < 400) {
        this.onStatus('Chưa nghe rõ giọng bạn, mời thử lại nhé', 'idle');
        this._resumeMicAfterTts();
        return;
      }

      this.onStatus('Đang nhận diện giọng nói tiếng Việt...', 'thinking');
      try {
        const audioBase64 = await blobToBase64(blob);
        const res = await fetch('/api/stt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64, mimeType })
        });
        const data = await res.json();
        if (data.ok && data.transcript) {
          this.onTranscript(data.transcript);
        } else if (data.reason === 'no_api_key') {
          if (this.sttSupported) {
            this.onStatus('Chưa có Gemini Key cho Thu âm AI — đang chuyển sang Nghe liên tục!', 'listening');
            this.ensureContinuousListening();
          } else {
            this.onStatus('Thu âm AI cần cấu hình Gemini API Key trong Cài đặt', 'idle');
          }
        } else {
          this.onStatus('Chưa nghe rõ lời nói — bạn có thể nói lại hoặc gõ chữ', 'idle');
        }
      } catch {
        this.onStatus('Lỗi kết nối nhận diện giọng nói — mời bạn gõ chữ hoặc thử lại', 'idle');
      } finally {
        this._resumeMicAfterTts();
      }
    };

    try {
      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    }
  }

  // ==================== ĐỒNG BỘ CHỐNG THU NGƯỢC TIẾNG MC ====================

  _suspendMicForTts() {
    clearTimeout(this.flushTimer);
    this.finalBuffer = '';
    this.interimBuffer = '';
    this.onInterim('');
    if (this.isListening || this.micWanted) {
      this.pausedForTts = true;
      this._stopRecognitionSafe();
      this.onListeningChange(false, true);
    }
  }

  _resumeMicAfterTts() {
    if (this.pausedForTts) {
      this.pausedForTts = false;
      if (this.micWanted && !this.isSpeaking && !this.aiRecording) {
        this.startRetryCount = 0;
        this._scheduleRecognitionStart(280);
      } else {
        this.onListeningChange(false, false);
      }
    }
  }

  stopSpeaking() {
    this.speakSeq += 1;
    if (this.ttsAbortController) {
      try {
        this.ttsAbortController.abort();
      } catch {
        // ignore
      }
      this.ttsAbortController = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.src = '';
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.audioDirector.setDucking(false);
      this.onSpeakingChange(false, null);
      this._resumeMicAfterTts();
    }
  }

  async replayLast() {
    if (!this.lastSpoken) return;
    return this.speak(this.lastSpoken);
  }

  /**
   * Tải trước âm thanh TTS cho lượt nói tiếp theo (ví dụ chuyên gia thứ 2) để đối thoại mượt không bị khựng.
   */
  prefetch({ text, role = 'host', voice = null }) {
    const clean = (text || '').trim();
    if (!clean || this.audioDirector.getVoiceVolume() <= 0.001) return;
    const key = `${role}|${voice || ''}|${clean}`;
    if (this.prefetchedBlobs.has(key)) return;

    const promise = fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, role, voice })
    })
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.startsWith('audio/')) {
          return {
            ok: true,
            blob: await res.blob(),
            voice: res.headers.get('x-tts-voice') || voice || 'Algenib',
            model: res.headers.get('x-tts-model') || 'gemini-tts'
          };
        }
        return { ok: false };
      })
      .catch(() => ({ ok: false }));

    if (this.prefetchedBlobs.size > 12) {
      const oldest = this.prefetchedBlobs.keys().next().value;
      this.prefetchedBlobs.delete(oldest);
    }
    this.prefetchedBlobs.set(key, promise);
  }

  async speak({ text, role = 'host', voice = null, speakerName = 'MC TRƯỜNG QUAY' }) {
    const clean = (text || '').trim();
    if (!clean) return;

    this.stopSpeaking();
    const mySeq = this.speakSeq;
    this.lastSpoken = { text: clean, role, voice, speakerName };

    this.isSpeaking = true;
    this._suspendMicForTts();
    this.audioDirector.setDucking(true);
    this.onSpeakingChange(true, role);
    this.onStatus(role === 'host' ? 'MC đang nói...' : `${speakerName} đang nói...`, 'speaking');

    const finish = () => {
      if (mySeq !== this.speakSeq) return;
      this.isSpeaking = false;
      this.audioDirector.setDucking(false);
      this.onSpeakingChange(false, null);
      this.onStatus(this.micWanted ? 'Đang nghe liên tục — mời bạn nói...' : 'Đến lượt bạn (bấm Thu âm AI hoặc gõ chữ)', this.micWanted ? 'listening' : 'idle');
      this._resumeMicAfterTts();
    };

    const vol = this.audioDirector.getVoiceVolume();
    if (vol <= 0.001) {
      await new Promise((r) => setTimeout(r, 450));
      finish();
      return;
    }

    // 1. Ưu tiên tuyệt đối Gemini TTS (thuần tiếng Việt, có tự động chuyển model dự phòng ở backend)
    let ttsFallbackReason = null;
    const prefetchKey = `${role}|${voice || ''}|${clean}`;
    const prefetched = this.prefetchedBlobs.get(prefetchKey);
    if (prefetched) {
      this.prefetchedBlobs.delete(prefetchKey);
      try {
        const hit = await prefetched;
        if (mySeq !== this.speakSeq) return;
        if (hit?.ok && hit.blob) {
          this.onTtsSource({ source: 'gemini', voice: hit.voice, model: hit.model });
          const url = URL.createObjectURL(hit.blob);
          this.currentObjectUrl = url;
          await new Promise((resolve) => {
            const audio = new Audio(url);
            audio.volume = this.audioDirector.getVoiceVolume();
            this.currentAudio = audio;
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            audio.play().catch(() => resolve());
          });
          if (this.currentObjectUrl === url) {
            URL.revokeObjectURL(url);
            this.currentObjectUrl = null;
          }
          this.currentAudio = null;
          finish();
          return;
        }
      } catch {
        // Fallback sang gọi trực tiếp
      }
    }

    const abortCtrl = new AbortController();
    this.ttsAbortController = abortCtrl;
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        signal: abortCtrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, role, voice })
      });
      if (mySeq !== this.speakSeq) return;

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.startsWith('audio/')) {
        const usedVoice = res.headers.get('x-tts-voice') || voice || 'Algenib';
        const usedModel = res.headers.get('x-tts-model') || 'gemini-tts';
        this.onTtsSource({ source: 'gemini', voice: usedVoice, model: usedModel });

        const blob = await res.blob();
        if (mySeq !== this.speakSeq) return;
        const url = URL.createObjectURL(blob);
        this.currentObjectUrl = url;
        await new Promise((resolve) => {
          const audio = new Audio(url);
          audio.volume = this.audioDirector.getVoiceVolume();
          this.currentAudio = audio;
          audio.onended = () => resolve();
          audio.onerror = () => resolve();
          audio.play().catch(() => resolve());
        });
        if (this.currentObjectUrl === url) {
          URL.revokeObjectURL(url);
          this.currentObjectUrl = null;
        }
        this.currentAudio = null;
        finish();
        return;
      } else {
        const errJson = await res.json().catch(() => ({}));
        ttsFallbackReason = errJson.reason || 'api_error';
      }
    } catch {
      ttsFallbackReason = 'network_error';
    }

    if (mySeq !== this.speakSeq) return;

    // Nếu người dùng đã có Gemini key nhưng tất cả model TTS tạm hết quota, và bật tùy chọn "không đổi sang giọng robot trình duyệt" -> chỉ hiện phụ đề sạch sẽ!
    if (ttsFallbackReason !== 'no_api_key' && this.ttsPrefs.noBrowserFallbackWhenQuota) {
      this.onTtsSource({ source: 'subtitle_only', reason: ttsFallbackReason });
      await new Promise((r) => setTimeout(r, Math.min(2400, Math.max(700, clean.length * 16))));
      finish();
      return;
    }

    // 2. Fallback sang Web Speech Synthesis CHỈ KHI máy thực sự có giọng tiếng Việt (TUYỆT ĐỐI không dùng giọng tiếng Anh của Windows!)
    const liveVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() || [] : [];
    const voices = liveVoices.length > 0 ? liveVoices : this.cachedBrowserVoices;
    const viVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('vi'));

    if (window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined' && viVoices.length > 0) {
      this.onTtsSource({ source: 'browser', reason: ttsFallbackReason || 'no_api_key' });
      await new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = 'vi-VN';
        utter.volume = this.audioDirector.getVoiceVolume();
        utter.rate = role === 'friend' ? 1.06 : 0.98;
        utter.pitch = role === 'expert2' ? 1.12 : role === 'host' ? 0.85 : 0.95;

        const malePref = viVoices.find((v) => /namminh|nam\b|male|\ban\b/i.test(v.name));
        const femalePref = viVoices.find((v) => /hoaimy|nu\b|female|linh|my\b/i.test(v.name));
        if (role === 'host' || role === 'expert1') utter.voice = malePref || viVoices[0];
        else if (role === 'expert2') utter.voice = femalePref || viVoices[viVoices.length - 1];
        else utter.voice = malePref || viVoices[0];

        const estMs = Math.min(24000, Math.max(2200, clean.length * 85));
        const guard = setTimeout(done, estMs);

        utter.onend = () => {
          clearTimeout(guard);
          done();
        };
        utter.onerror = () => {
          clearTimeout(guard);
          done();
        };

        try {
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utter);
        } catch {
          clearTimeout(guard);
          done();
        }
      });
    } else {
      // Không có giọng tiếng Việt trên máy -> chỉ hiện phụ đề sạch, tuyệt đối không để giọng tiếng Anh đọc tiếng Việt!
      this.onTtsSource({ source: 'subtitle_only', reason: 'no_vi_browser_voice' });
      await new Promise((r) => setTimeout(r, 900));
    }

    finish();
  }
}
