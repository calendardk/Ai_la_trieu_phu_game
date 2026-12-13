import crypto from 'node:crypto';

export const SUPPORTED_HOST_VOICES = [
  {
    id: 'Algenib',
    label: 'Algenib — Nam trầm vừa, hơi sạn tự nhiên (Khuyên dùng)',
    gender: 'male'
  },
  {
    id: 'Charon',
    label: 'Charon — Nam trầm ấm, điềm đạm truyền hình',
    gender: 'male'
  },
  {
    id: 'Algieba',
    label: 'Algieba — Nam trầm mượt mà, gần gũi',
    gender: 'male'
  },
  {
    id: 'Orus',
    label: 'Orus — Nam trung trầm, dứt khoát, rõ chữ',
    gender: 'male'
  }
];

const FALLBACK_TTS_MODELS = [
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts'
];

const FALLBACK_STT_MODELS = [
  'gemini-3.5-transcribe',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview'
];

const CHARACTER_DEFAULT_VOICES = {
  host: 'Algenib',
  companion: 'Puck',
  friend: 'Fenrir',
  expert1: 'Orus',
  expert2: 'Kore'
};

/**
 * Đóng gói dữ liệu PCM 16-bit mono (24kHz) thành file WAV chuẩn.
 */
export function pcmToWavBuffer(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType = '') {
  const m = mimeType.match(/rate=(\d+)/i);
  return m ? Number(m[1]) : 24000;
}

/**
 * Làm sạch văn bản trước khi gửi TTS:
 * - Loại bỏ mọi chỉ dẫn sân khấu [vỗ tay], *cười*, markdown.
 * - Chuẩn hóa ký hiệu số/tỉ lệ sang tiếng Việt tự nhiên (50:50 -> năm mươi năm mươi)
 *   để TTS tuyệt đối không chuyển sang đọc tiếng Anh.
 * - Loại bỏ câu trùng lặp liên tiếp nếu có.
 */
export function sanitizeForSpeech(text = '') {
  let clean = String(text)
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\*[^*]*\*/g, ' ')
    .replace(/[`#_~<>]/g, ' ')
    .replace(/\b50\s*:\s*50\b/g, 'năm mươi năm mươi')
    .replace(/\b([ABCD])\s*:\s*/g, '$1, ')
    .replace(/\s+/g, ' ')
    .trim();

  // Loại bỏ câu bị lặp y hệt liền kề
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const deduped = [];
  for (const s of sentences) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.toLowerCase() === s.toLowerCase()) continue;
    deduped.push(s);
  }
  return deduped.join(' ').trim();
}

export class SpeechService {
  constructor(config = {}) {
    this.apiKey = config.apiKey !== undefined ? config.apiKey : (process.env.GEMINI_API_KEY || '');
    const preferredTts = config.ttsModel || process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
    this.ttsModels = [preferredTts, ...FALLBACK_TTS_MODELS.filter((m) => m !== preferredTts)];
    this.ttsModel = this.ttsModels[0];
    this.activeTtsModel = this.ttsModels[0];
    this.modelCooldownUntil = new Map();

    const preferredStt = config.sttModel || process.env.GEMINI_STT_MODEL || FALLBACK_STT_MODELS[0];
    this.sttModels = [preferredStt, ...FALLBACK_STT_MODELS.filter((m) => m !== preferredStt)];
    this.activeSttModel = this.sttModels[0];
    this.sttCooldownUntil = new Map();

    this.hostVoice = config.hostVoice || process.env.GEMINI_HOST_VOICE || CHARACTER_DEFAULT_VOICES.host;
    this.cache = new Map();
    this.maxCacheEntries = 100;
    this.lastStatus = this.apiKey ? 'ready' : 'fallback_no_key';
    this.lastError = null;
  }

  setApiKey(apiKey) {
    this.apiKey = (apiKey || '').trim();
    this.modelCooldownUntil.clear();
    this.sttCooldownUntil.clear();
    this.lastStatus = this.apiKey ? 'ready' : 'fallback_no_key';
    this.lastError = null;
  }

  setHostVoice(voiceId) {
    if (SUPPORTED_HOST_VOICES.some((v) => v.id === voiceId)) {
      this.hostVoice = voiceId;
      return true;
    }
    return false;
  }

  getStatus() {
    return {
      configured: Boolean(this.apiKey),
      ttsModel: this.activeTtsModel,
      availableTtsModels: this.ttsModels,
      sttModel: this.activeSttModel,
      hostVoice: this.hostVoice,
      supportedVoices: SUPPORTED_HOST_VOICES,
      status: this.lastStatus,
      lastError: this.lastError
    };
  }

  _orderedModels(list, cooldownMap) {
    const now = Date.now();
    const ready = [];
    const cooling = [];
    for (const m of list) {
      const until = cooldownMap.get(m) || 0;
      if (until <= now) ready.push(m);
      else cooling.push(m);
    }
    cooling.sort((a, b) => (cooldownMap.get(a) || 0) - (cooldownMap.get(b) || 0));
    return [...ready, ...cooling];
  }

  _orderedTtsModels() {
    return this._orderedModels(this.ttsModels, this.modelCooldownUntil);
  }

  _orderedSttModels() {
    return this._orderedModels(this.sttModels, this.sttCooldownUntil);
  }

  async synthesize({ text, role = 'host', voice = null }) {
    const cleanText = sanitizeForSpeech(text);
    if (!cleanText) {
      return { ok: false, reason: 'empty_text' };
    }
    if (!this.apiKey) {
      return { ok: false, reason: 'no_api_key', fallback: 'browser' };
    }

    const chosenVoice = voice || (role === 'host' ? this.hostVoice : CHARACTER_DEFAULT_VOICES[role] || 'Orus');
    const finalVoice =
      role !== 'host' && chosenVoice === this.hostVoice
        ? chosenVoice === 'Orus'
          ? 'Fenrir'
          : 'Orus'
        : chosenVoice;

    const cacheKey = crypto
      .createHash('sha1')
      .update(`${finalVoice}|${role}|${cleanText}`)
      .digest('hex');

    if (this.cache.has(cacheKey)) {
      const hit = this.cache.get(cacheKey);
      return {
        ok: true,
        audioBuffer: hit.audioBuffer,
        mimeType: hit.mimeType,
        voice: finalVoice,
        model: hit.model,
        cached: true
      };
    }

    const modelsToTry = this._orderedTtsModels();
    let lastErr = null;

    for (const model of modelsToTry) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 22000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

        // Gửi THUẦN VĂN BẢN TIẾNG VIỆT (TUYỆT ĐỐI không ghép câu chỉ dẫn tiếng Anh vào contents)
        // để Gemini TTS không bao giờ đọc nhầm sang tiếng Anh hay dao động giọng!
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: cleanText }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: finalVoice
                  }
                }
              }
            }
          })
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          lastErr = `HTTP ${res.status} (${model}): ${errBody.slice(0, 180)}`;
          if (res.status === 429) {
            this.modelCooldownUntil.set(model, Date.now() + 65_000);
            continue;
          }
          if (res.status === 404 || res.status >= 500) {
            this.modelCooldownUntil.set(model, Date.now() + 60_000);
            continue;
          }
          this.lastStatus = 'api_error';
          this.lastError = lastErr;
          return { ok: false, reason: 'api_error', detail: lastErr, fallback: 'browser' };
        }

        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const audioPart = parts.find((p) => p?.inlineData?.data);
        if (!audioPart) {
          lastErr = `Không nhận được dữ liệu âm thanh từ ${model}`;
          continue;
        }

        const mime = audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000';
        const rawBuf = Buffer.from(audioPart.inlineData.data, 'base64');
        let finalBuf = rawBuf;
        let outMime = 'audio/wav';

        if (mime.toLowerCase().includes('l16') || mime.toLowerCase().includes('pcm')) {
          const rate = parseSampleRate(mime);
          finalBuf = pcmToWavBuffer(rawBuf, rate, 1, 16);
        } else {
          outMime = mime;
        }

        if (this.cache.size >= this.maxCacheEntries) {
          const firstKey = this.cache.keys().next().value;
          this.cache.delete(firstKey);
        }
        this.cache.set(cacheKey, { audioBuffer: finalBuf, mimeType: outMime, model });
        this.activeTtsModel = model;
        this.lastStatus = 'connected';
        this.lastError = null;

        return {
          ok: true,
          audioBuffer: finalBuf,
          mimeType: outMime,
          voice: finalVoice,
          model,
          cached: false
        };
      } catch (err) {
        clearTimeout(timeout);
        lastErr = `${model}: ${err.message}`;
      }
    }

    this.lastStatus = 'quota_or_error';
    this.lastError = lastErr;
    return { ok: false, reason: 'api_error', detail: lastErr, fallback: 'browser' };
  }

  /**
   * Chuyển giọng nói tiếng Việt từ micro sang văn bản bằng Gemini (chỉ xử lý trong RAM, KHÔNG lưu file).
   */
  async transcribeAudio({ audioBase64, mimeType = 'audio/webm' }) {
    if (!audioBase64) return { ok: false, reason: 'empty_audio' };
    if (!this.apiKey) return { ok: false, reason: 'no_api_key' };

    const cleanMime = String(mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
    const modelsToTry = this._orderedSttModels();
    let lastErr = null;

    for (const model of modelsToTry) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 14000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'Người nói đang nói 100% TIẾNG VIỆT trong chương trình "Ai là triệu phú". Hãy chép lại chính xác lời nói tiếng Việt — kể cả các câu trả lời rất ngắn như "A", "B", "C", "D", "chọn B", "phương án C", "chắc chắn", "đúng rồi", "chốt", "chốt luôn", "chưa", "đổi sang D", "sẵn sàng", "tiếp tục", "50:50", "gọi người thân", "bạn đồng hành", "hai nhà thông thái", "dừng cuộc chơi". Nếu người nói đọc tên chữ cái tiếng Việt ("bê", "xê", "đê") hãy ghi rõ thành B, C, D. KHÔNG dịch hay phiên âm sang tiếng Anh. Nếu đoạn âm thanh chỉ là im lặng hoặc tạp âm không có lời nói thì trả về chuỗi rỗng.'
                  },
                  {
                    inlineData: {
                      mimeType: cleanMime,
                      data: audioBase64
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.05
            }
          })
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          lastErr = `HTTP ${res.status} (${model}): ${errText.slice(0, 140)}`;
          if (res.status === 401 || res.status === 403) {
            return { ok: false, reason: 'auth_error', detail: lastErr };
          }
          if (res.status === 404 || res.status === 429 || res.status >= 500) {
            this.sttCooldownUntil.set(model, Date.now() + 65_000);
          }
          continue;
        }

        const data = await res.json();
        const transcript = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
          .replace(/^["'“”]+|["'“”]+$/g, '')
          .trim();

        this.activeSttModel = model;
        return { ok: true, transcript, model };
      } catch (err) {
        clearTimeout(timeout);
        lastErr = `${model}: ${err.message}`;
      }
    }

    return { ok: false, reason: 'stt_error', detail: lastErr };
  }
}
