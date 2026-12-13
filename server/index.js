import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GameEngine,
  PHASES,
  OPTION_LETTERS,
  formatVnd
} from './gameEngine.js';
import { HostConversation } from './hostConversation.js';
import { SpeechService } from './speechService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadDotEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.warn('[Server] Không thể đọc .env:', err.message);
  }
}

loadDotEnv();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.mpeg': 'audio/mpeg',
  '.wav': 'audio/wav'
};

function getMimeType(filePath) {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.mp3.mpeg')) return 'audio/mpeg';
  const ext = path.extname(lower);
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Dữ liệu gửi lên quá lớn.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON không hợp lệ.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function pickPronoun(profile) {
  const addr = (profile?.addressAs || '').trim().toLowerCase();
  if (addr === 'anh' || addr === 'chị' || addr === 'em' || addr === 'bạn') return addr;
  return 'bạn';
}

function capFirst(str = '') {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function pickVariant(seed, list) {
  return list[Math.abs(Number(seed) || 0) % list.length];
}

function serveStaticFile(req, res, baseDir, relPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(relPath);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Chặn tuyệt đối đường dẫn chứa ".." hoặc ký tự null
  if (decoded.includes('\0')) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const resolvedBase = path.resolve(baseDir);
  const fullPath = path.resolve(resolvedBase, decoded);
  if (fullPath !== resolvedBase && !fullPath.startsWith(resolvedBase + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let stat;
  try {
    stat = fs.statSync(fullPath);
  } catch {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  if (!stat.isFile()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const mime = getMimeType(fullPath);
  const range = req.headers.range;

  const pipeSafe = (stream) => {
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500);
        res.end('Internal Server Error');
      } else {
        res.destroy();
      }
    });
    res.on('close', () => {
      if (!stream.destroyed) stream.destroy();
    });
    stream.pipe(res);
  };

  if (range) {
    const match = range.match(/^bytes=(\d*)-(\d*)$/);
    if (match && (match[1] !== '' || match[2] !== '')) {
      let start;
      let end;
      if (match[1] === '') {
        const suffixLen = parseInt(match[2], 10);
        start = Math.max(0, stat.size - suffixLen);
        end = stat.size - 1;
      } else {
        start = parseInt(match[1], 10);
        end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
      }

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=3600'
      });
      pipeSafe(fs.createReadStream(fullPath, { start, end }));
      return;
    }
    res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
    res.end();
    return;
  }

  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': mime.startsWith('audio/') ? 'public, max-age=3600' : 'no-cache'
  });
  pipeSafe(fs.createReadStream(fullPath));
}

export function createAppServer(options = {}) {
  const storagePath = options.storagePath !== undefined ? options.storagePath : path.join(ROOT_DIR, 'data', 'sessions.json');
  const engine = options.engine || new GameEngine(storagePath);
  const host = options.host || new HostConversation({ apiKey: options.apiKey });
  const speech = options.speech || new SpeechService({ apiKey: options.apiKey });

  const publicDir = path.join(ROOT_DIR, 'public');
  const audioDir = path.join(ROOT_DIR, 'audio');
  const imagesDir = path.join(ROOT_DIR, 'images');

  async function buildQuestionIntroPayload(session) {
    const ctx = engine.getHostContext(session);
    const intro = await host.generateQuestionIntro(ctx);
    if (ctx.availableLifelineCount === 0 && !session.outOfLifelinesNotified && session.currentQuestionNumber >= 6) {
      session.outOfLifelinesNotified = true;
      engine.saveToDisk();
    }
    engine.addMessage(session, 'host', intro.fullSpeech);
    engine.saveToDisk();
    return {
      state: engine.getPublicState(session),
      hostSpeech: intro.fullSpeech,
      hostLead: intro.lead,
      verbatimRead: intro.verbatimRead,
      mood: session.currentQuestionNumber >= 11 ? 'dramatic suspenseful' : 'warm clear broadcast'
    };
  }

  async function handleApi(req, res, pathname) {
    const method = req.method;

    // 1. Health & status
    if (method === 'GET' && pathname === '/api/health') {
      const audioCount = fs.existsSync(audioDir) ? fs.readdirSync(audioDir).length : 0;
      return sendJson(res, 200, {
        ok: true,
        app: 'Ai là triệu phú – Việt Nam 2026',
        audioFilesCount: audioCount,
        chat: host.getStatus(),
        tts: speech.getStatus()
      });
    }

    // 2. Runtime config (API key stays strictly in backend memory)
    if (method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody(req);
      if (typeof body.apiKey === 'string') {
        host.setApiKey(body.apiKey);
        speech.setApiKey(body.apiKey);
      }
      if (typeof body.hostVoice === 'string') {
        speech.setHostVoice(body.hostVoice);
      }
      return sendJson(res, 200, {
        ok: true,
        chat: host.getStatus(),
        tts: speech.getStatus()
      });
    }

    // 3. TTS synthesis
    if (method === 'POST' && pathname === '/api/tts') {
      const body = await readJsonBody(req);
      const result = await speech.synthesize({
        text: body.text || '',
        role: body.role || 'host',
        voice: body.voice || null,
        mood: body.mood || ''
      });
      if (!result.ok) {
        return sendJson(res, 200, {
          ok: false,
          fallback: 'browser',
          reason: result.reason,
          detail: result.detail || null
        });
      }
      res.writeHead(200, {
        'Content-Type': result.mimeType,
        'Content-Length': result.audioBuffer.length,
        'X-TTS-Voice': result.voice,
        'X-TTS-Model': result.model || '',
        'X-TTS-Cached': result.cached ? '1' : '0',
        'Cache-Control': 'no-store'
      });
      res.end(result.audioBuffer);
      return;
    }

    // 3b. High-accuracy Vietnamese STT via Gemini multimodal (in-memory only, never saved to disk)
    if (method === 'POST' && pathname === '/api/stt') {
      const body = await readJsonBody(req, 6 * 1024 * 1024);
      const result = await speech.transcribeAudio({
        audioBase64: body.audioBase64 || '',
        mimeType: body.mimeType || 'audio/webm'
      });
      if (!result.ok) {
        return sendJson(res, 200, { ok: false, reason: result.reason, detail: result.detail || null });
      }
      return sendJson(res, 200, { ok: true, transcript: result.transcript, model: result.model });
    }

    // 4. Create new single-player session
    if (method === 'POST' && pathname === '/api/session') {
      const body = await readJsonBody(req);
      const session = engine.createSession(body.profile || {}, { fastMode: Boolean(body.fastMode) });
      return sendJson(res, 201, {
        ok: true,
        state: engine.getPublicState(session)
      });
    }

    // Match /api/session/:id/...
    const match = pathname.match(/^\/api\/session\/([a-zA-Z0-9-]+)(?:\/(.*))?$/);
    if (!match) {
      return sendJson(res, 404, { ok: false, error: 'Endpoint không tồn tại.' });
    }

    const sessionId = match[1];
    const sub = match[2] || '';

    // GET /api/session/:id
    if (method === 'GET' && sub === '') {
      const session = engine.requireSession(sessionId);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    // PATCH /api/session/:id/profile
    if (method === 'PATCH' && sub === 'profile') {
      const body = await readJsonBody(req);
      const session = engine.updateProfile(sessionId, body.profile || body);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    // PATCH /api/session/:id/settings
    if (method === 'PATCH' && sub === 'settings') {
      const body = await readJsonBody(req);
      const session = engine.setFastMode(sessionId, body.fastMode);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    // POST /api/session/:id/start-intro
    if (method === 'POST' && sub === 'start-intro') {
      const body = await readJsonBody(req);
      const { session } = engine.startIntro(sessionId, body.profile || null);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    // POST /api/session/:id/enter-seat (sau intro cổ điển -> mời người chơi lên ghế nóng -> bắt đầu trò chuyện)
    if (method === 'POST' && sub === 'enter-seat') {
      engine.finishIntroToSeat(sessionId);
      const { session } = engine.beginInterview(sessionId);
      const ctx = engine.getHostContext(session);
      const welcomeSpeech = await host.generateWelcomeToSeat(ctx);
      engine.addMessage(session, 'host', welcomeSpeech);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: welcomeSpeech,
        mood: 'warm welcoming broadcast'
      });
    }

    // POST /api/session/:id/proceed-rules
    if (method === 'POST' && sub === 'proceed-rules') {
      const { session } = engine.proceedToRules(sessionId);
      const ctx = engine.getHostContext(session);
      const rulesSpeech = await host.generateRulesBriefing(ctx);
      engine.addMessage(session, 'host', rulesSpeech);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: rulesSpeech,
        mood: 'clear engaging explanation'
      });
    }

    // POST /api/session/:id/confirm-ready -> Câu hỏi số 1
    if (method === 'POST' && sub === 'confirm-ready') {
      const { session } = engine.startFirstQuestion(sessionId);
      const payload = await buildQuestionIntroPayload(session);
      return sendJson(res, 200, { ok: true, ...payload });
    }

    // POST /api/session/:id/question-ready -> QUESTION_THINKING
    if (method === 'POST' && sub === 'question-ready') {
      const { session } = engine.enterThinking(sessionId);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    // POST /api/session/:id/select -> Đánh dấu phương án màu cam (CHƯA KHÓA)
    if (method === 'POST' && sub === 'select') {
      const body = await readJsonBody(req);
      const idx =
        typeof body.optionLetter === 'string'
          ? OPTION_LETTERS.indexOf(body.optionLetter.toUpperCase())
          : Number(body.optionIndex);
      const { session } = engine.selectOption(sessionId, idx, true);
      const q = engine.getCurrentQuestionFull(session);
      const letter = OPTION_LETTERS[idx];
      const p = pickPronoun(session.profile);
      const P = capFirst(p);
      const confirmSpeech =
        session.currentQuestionNumber <= 5
          ? pickVariant(session.currentQuestionNumber + session.phaseVersion, [
              `Phương án ${letter}: ${q.options[idx]} — câu trả lời cuối cùng của ${p} chưa?`,
              `${P} chọn ${letter}, ${q.options[idx]}. Chốt luôn chứ?`
            ])
          : pickVariant(session.currentQuestionNumber + session.phaseVersion, [
              `${P} đang chọn phương án ${letter}: ${q.options[idx]}. Xin hỏi lại cho chắc chắn, ${letter} có phải là câu trả lời cuối cùng của ${p} không?`,
              `Trên màn hình đang đánh dấu phương án ${letter}, ${q.options[idx]}. ${P} có chắc chắn chốt ${letter} là câu trả lời cuối cùng chưa?`,
              `${P} đang nghiêng về phương án ${letter}: ${q.options[idx]}. Đây đã phải là quyết định cuối cùng của ${p} chưa?`
            ]);
      engine.addMessage(session, 'host', confirmSpeech);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: confirmSpeech,
        mood: session.currentQuestionNumber >= 6 ? 'restrained suspense' : 'friendly inquisitive'
      });
    }

    // POST /api/session/:id/cancel-confirm
    if (method === 'POST' && sub === 'cancel-confirm') {
      const body = await readJsonBody(req);
      const { session } = engine.cancelConfirmation(sessionId, Boolean(body.clearSelection));
      const p = pickPronoun(session.profile);
      const P = capFirst(p);
      const msg = pickVariant(session.phaseVersion, [
        `Được rồi, chúng ta chưa chốt vội. ${P} cứ bình tĩnh suy nghĩ thêm hoặc đổi phương án nhé!`,
        `Không sao cả, thời gian suy nghĩ là không giới hạn. ${P} cứ cân nhắc kỹ lại nhé!`
      ]);
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: msg,
        mood: 'relaxed supportive'
      });
    }

    // POST /api/session/:id/lock -> CHỐT ĐÁP ÁN CUỐI CÙNG
    if (method === 'POST' && sub === 'lock') {
      const body = await readJsonBody(req);
      const { session } = engine.lockFinalAnswer(sessionId, body.phaseVersion);
      const letter = OPTION_LETTERS[session.lockedOption];
      const qNum = session.currentQuestionNumber;
      const p = pickPronoun(session.profile);
      const prizeStr = formatVnd(engine.getPublicState(session).currentPrizeValue);
      const lockSpeech =
        qNum <= 5
          ? pickVariant(qNum, [
              `Phương án ${letter} là câu trả lời cuối cùng của ${p}!`,
              `Vâng, chúng ta chốt phương án ${letter}!`
            ])
          : qNum <= 10
            ? pickVariant(qNum, [
                `Vâng, chúng ta đã khóa phương án ${letter} cho câu hỏi trị giá ${prizeStr}. Hãy cùng chờ đợi tín hiệu từ máy tính!`,
                `Quyết định cuối cùng của ${p} là phương án ${letter} ở mức thưởng ${prizeStr}. Cả trường quay đang cùng nín thở chờ kết quả!`
              ])
            : `Khoảnh khắc vô cùng hồi hộp! Phương án ${letter} đã được khóa lại cho câu hỏi số ${qNum} trị giá ${prizeStr}!`;
      engine.addMessage(session, 'host', lockSpeech);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: lockSpeech,
        mood: qNum >= 6 ? 'intense restrained suspense' : 'crisp decisive'
      });
    }

    // POST /api/session/:id/reveal -> CÔNG BỐ KẾT QUẢ CHÍNH THỨC
    if (method === 'POST' && sub === 'reveal') {
      const { session, reveal, alreadyResolved } = engine.resolveReveal(sessionId);
      let hostSpeech = '';
      if (!alreadyResolved) {
        const ctx = engine.getHostContext(session);
        hostSpeech = await host.generateRevealSpeech(ctx);
        engine.addMessage(session, 'host', hostSpeech);
        engine.saveToDisk();
      }
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        reveal,
        alreadyResolved,
        autoAdvanceNext: Boolean(reveal.isCorrect && session.currentQuestionNumber <= 4),
        hostSpeech,
        mood: reveal.isCorrect ? 'sincere warm congratulations' : 'empathetic gentle disappointment'
      });
    }

    // POST /api/session/:id/next-question
    if (method === 'POST' && sub === 'next-question') {
      const { session } = engine.nextQuestion(sessionId);
      const payload = await buildQuestionIntroPayload(session);
      return sendJson(res, 200, { ok: true, ...payload });
    }

    // WALK AWAY
    if (method === 'POST' && sub === 'walk-away/request') {
      const { session, walkAwayAmount } = engine.requestWalkAway(sessionId);
      const p = pickPronoun(session.profile);
      const P = capFirst(p);
      const msg =
        walkAwayAmount > 0
          ? `${P} đang muốn dừng cuộc chơi tại đây để bảo toàn số tiền ${formatVnd(walkAwayAmount)}? Xin xác nhận thật rõ là ${p} chắc chắn muốn dừng cuộc chơi nhé!`
          : `Hiện tại ${p} chưa vượt qua câu hỏi nào nên nếu dừng ngay lúc này giải thưởng sẽ là 0 đồng. ${P} có chắc chắn muốn dừng cuộc chơi không?`;
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: msg,
        mood: 'serious calm confirmation'
      });
    }

    if (method === 'POST' && sub === 'walk-away/cancel') {
      const { session } = engine.cancelWalkAway(sessionId);
      const msg = 'Rất bản lĩnh! Vậy chúng ta tiếp tục cuộc chơi nhé!';
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session), hostSpeech: msg });
    }

    if (method === 'POST' && sub === 'walk-away/confirm') {
      const { session, payout, hasUnansweredCurrentQ } = engine.confirmWalkAway(sessionId);
      const p = pickPronoun(session.profile);
      const P = capFirst(p);
      const msg = hasUnansweredCurrentQ
        ? `Chúc mừng quyết định rất tỉnh táo của ${p}! Cuộc chơi khép lại với phần thưởng chắc chắn thuộc về ${p} là ${formatVnd(payout)}. Trước khi công bố đáp án thật, cho tôi hỏi vui một chút thôi — hoàn toàn không ảnh hưởng đến tiền thưởng — nếu vừa rồi chơi tiếp thì ${p} định chọn phương án nào?`
        : `Chúc mừng quyết định sáng suốt của ${p}! ${P} sẽ ra về với phần thưởng ${formatVnd(payout)}. Cảm ơn ${p} đã tham gia Ai là triệu phú 2026!`;
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: msg,
        mood: 'warm congratulatory'
      });
    }

    if (method === 'POST' && sub === 'walk-away/guess') {
      const body = await readJsonBody(req);
      let idx = null;
      if (typeof body.optionLetter === 'string') {
        idx = OPTION_LETTERS.indexOf(body.optionLetter.toUpperCase());
      } else if (body.optionIndex !== undefined && body.optionIndex !== null) {
        idx = Number(body.optionIndex);
      }
      const { session, reveal } = engine.recordWalkAwayGuess(sessionId, idx);
      const q = engine.getCurrentQuestionFull(session);
      const correctLetter = reveal ? OPTION_LETTERS[reveal.correctIndex] : '';
      const correctText = reveal && q ? q.options[reveal.correctIndex] : '';
      let msg = '';
      if (idx !== null && idx >= 0 && reveal) {
        const guessLetter = OPTION_LETTERS[idx];
        msg =
          idx === reveal.correctIndex
            ? `Ồ! Nếu chơi tiếp với phương án ${guessLetter}, bạn đã trả lời đúng đấy! Đáp án chính xác đúng là ${correctLetter}: ${correctText}. ${reveal.explanation} Nhưng dù sao mang chắc ${formatVnd(session.outcome.finalPrize)} về nhà vẫn là một lựa chọn an toàn tuyệt vời! Bạn cảm thấy thế nào về hành trình hôm nay?`
            : `May quá bạn đã dừng lại đúng lúc! Nếu chọn ${guessLetter} thì tiếc lắm, bởi đáp án đúng là ${correctLetter}: ${correctText}. ${reveal.explanation} Quyết định bảo toàn ${formatVnd(session.outcome.finalPrize)} quả thực quá sáng suốt! Bạn có muốn chia sẻ đôi lời trước khi khép lại chương trình không?`;
      } else if (reveal) {
        msg = `Đáp án chính xác của câu hỏi này là ${correctLetter}: ${correctText}. ${reveal.explanation} Xin chúc mừng bạn ra về với ${formatVnd(session.outcome.finalPrize)}!`;
      }
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        reveal,
        hostSpeech: msg
      });
    }

    if (method === 'POST' && sub === 'finish-show') {
      const { session } = engine.finishShowToSummary(sessionId);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    // ==================== LIFELINES ====================

    if (method === 'POST' && sub === 'lifeline/5050') {
      const { session, eliminatedOptions, remainingOptions } = engine.useFiftyFifty(sessionId);
      const remLetters = remainingOptions.map((i) => OPTION_LETTERS[i]).join(' và ');
      const msg = `Máy tính vừa loại bỏ hai phương án sai! Trên màn hình lúc này chỉ còn lại ${remLetters}. Bạn thấy sao với hai lựa chọn còn lại này?`;
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        eliminatedOptions,
        remainingOptions,
        hostSpeech: msg,
        mood: 'lively encouraging'
      });
    }

    if (method === 'POST' && sub === 'lifeline/phone/start') {
      const body = await readJsonBody(req);
      const { session, activeLifeline } = engine.startPhoneAFriend(sessionId, body.targetName, body.relation);
      const msg = `Chúng ta đang kết nối tín hiệu điện thoại tới ${activeLifeline.targetName}. Alo, xin chào ${activeLifeline.targetName}, tôi gọi từ trường quay Ai là triệu phú 2026! Người thân của bạn đang ngồi ghế nóng ở câu hỏi số ${session.currentQuestionNumber} trị giá ${formatVnd(engine.getPublicState(session).currentPrizeValue)} và cần sự trợ giúp trong 30 giây. Khi nào sẵn sàng bấm Bắt đầu 30 giây nhé!`;
      engine.addMessage(session, 'host', msg);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: msg,
        mood: 'energetic clear'
      });
    }

    if (method === 'POST' && sub === 'lifeline/phone/clock-start') {
      const { session } = engine.activatePhoneClock(sessionId);
      return sendJson(res, 200, { ok: true, state: engine.getPublicState(session) });
    }

    if (method === 'POST' && sub === 'lifeline/phone/talk') {
      const body = await readJsonBody(req);
      const session = engine.requireSession(sessionId);
      if (session.phase !== PHASES.LIFELINE_PAF) {
        return sendJson(res, 400, { ok: false, error: 'Không đang trong cuộc gọi người thân.' });
      }
      if (session.activeLifeline.subState === 'CONNECTING') {
        engine.activatePhoneClock(sessionId);
      }
      const isHostReading = Boolean(body.hostReadsQuestion);
      const playerText = isHostReading
        ? 'MC vui lòng đọc nhanh câu hỏi giúp mình!'
        : (body.text || '').trim() || 'Bạn nghe câu hỏi này rồi tư vấn giúp mình nhé!';

      session.activeLifeline.messages.push({ role: 'player', text: playerText });
      engine.addMessage(session, 'player', playerText);

      const lifelineCtx = engine.getLifelineContext(session);
      const reply = await host.generatePhoneAFriendReply(playerText, lifelineCtx, isHostReading);
      session.activeLifeline.messages.push({ role: 'friend', speakerName: reply.speakerName, text: reply.speech });
      engine.addMessage(session, 'friend', reply.speech, reply.speakerName);
      engine.saveToDisk();

      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        characterReply: reply,
        ttsRole: 'friend'
      });
    }

    if (method === 'POST' && sub === 'lifeline/companion/start') {
      const { session, activeLifeline } = engine.startCompanionLifeline(sessionId);
      const hostIntro = `Xin mời ${activeLifeline.targetName} bước xuống sân khấu hỗ trợ trực tiếp cho người chơi ở câu hỏi số ${session.currentQuestionNumber}! Hai bạn có thể trao đổi ngắn với nhau, mời ${activeLifeline.targetName} chia sẻ góc nhìn của mình nhé!`;
      engine.addMessage(session, 'host', hostIntro);

      const lifelineCtx = engine.getLifelineContext(session);
      const compReply = await host.generateCompanionReply('Bạn nghĩ sao về câu hỏi này?', lifelineCtx);
      session.activeLifeline.messages.push({ role: 'companion', speakerName: compReply.speakerName, text: compReply.speech });
      session.activeLifeline.turnsUsed = 1;
      engine.addMessage(session, 'companion', compReply.speech, compReply.speakerName);
      engine.saveToDisk();

      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: hostIntro,
        characterReply: compReply,
        ttsRole: 'companion'
      });
    }

    if (method === 'POST' && sub === 'lifeline/companion/talk') {
      const body = await readJsonBody(req);
      const session = engine.requireSession(sessionId);
      if (session.phase !== PHASES.LIFELINE_COMPANION || !session.activeLifeline) {
        return sendJson(res, 400, { ok: false, error: 'Không đang trong phần hỏi bạn đồng hành.' });
      }
      const maxTurns = session.activeLifeline.maxTurns || 3;
      if ((session.activeLifeline.turnsUsed || 0) >= maxTurns) {
        return sendJson(res, 400, {
          ok: false,
          error: `Đã hết ${maxTurns} lượt trao đổi với bạn đồng hành. Vui lòng bấm "Cảm ơn & Quay lại ghế nóng".`
        });
      }
      const playerText = (body.text || '').trim();
      if (playerText) {
        session.activeLifeline.messages.push({ role: 'player', text: playerText });
        engine.addMessage(session, 'player', playerText);
      }
      const lifelineCtx = engine.getLifelineContext(session);
      const compReply = await host.generateCompanionReply(playerText, lifelineCtx);
      session.activeLifeline.messages.push({ role: 'companion', speakerName: compReply.speakerName, text: compReply.speech });
      session.activeLifeline.turnsUsed = (session.activeLifeline.turnsUsed || 0) + 1;
      engine.addMessage(session, 'companion', compReply.speech, compReply.speakerName);
      engine.saveToDisk();

      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        characterReply: compReply,
        ttsRole: 'companion'
      });
    }

    if (method === 'POST' && sub === 'lifeline/wise/start') {
      const { session } = engine.startWiseExpertsLifeline(sessionId);
      const [e1, e2] = session.wiseExperts;
      const hostIntro = `Chúng ta cùng kết nối với hai nhà thông thái của trường quay hôm nay: ${e1.name} và ${e2.name}. Hai chuyên gia có 30 giây để cùng phân tích và tư vấn cho câu hỏi số ${session.currentQuestionNumber}!`;
      engine.addMessage(session, 'host', hostIntro);

      const lifelineCtx = engine.getLifelineContext(session);
      const discussion = await host.generateWiseExpertsDiscussion(lifelineCtx);
      for (const turn of discussion.turns) {
        session.activeLifeline.messages.push(turn);
        engine.addMessage(session, turn.expertId === 'expert_2' ? 'expert2' : 'expert1', turn.speech, turn.speakerName);
      }
      engine.saveToDisk();

      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: hostIntro,
        discussion
      });
    }

    if (method === 'POST' && sub === 'lifeline/wise/followup') {
      const body = await readJsonBody(req);
      const session = engine.requireSession(sessionId);
      if (session.phase !== PHASES.LIFELINE_WISE) {
        return sendJson(res, 400, { ok: false, error: 'Không đang trong phần hỏi hai nhà thông thái.' });
      }
      const playerText = (body.text || '').trim();
      if (playerText) engine.addMessage(session, 'player', playerText);
      const lifelineCtx = engine.getLifelineContext(session);
      const discussion = await host.generateWiseExpertsDiscussion(lifelineCtx, playerText);
      for (const turn of discussion.turns) {
        session.activeLifeline.messages.push(turn);
        engine.addMessage(session, turn.expertId === 'expert_2' ? 'expert2' : 'expert1', turn.speech, turn.speakerName);
      }
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        discussion
      });
    }

    if (method === 'POST' && sub === 'lifeline/end') {
      const body = await readJsonBody(req);
      const { session, endedType } = engine.endActiveLifeline(sessionId, body.reason || 'completed');
      const wrapMap = {
        phoneAFriend: 'Hết giờ kết nối điện thoại rồi, cảm ơn người thân rất nhiều! Bây giờ quyết định vẫn hoàn toàn thuộc về bạn — bạn định chọn phương án nào?',
        companion: 'Cảm ơn phần trao đổi rất nhiệt tình của bạn đồng hành! Quay trở lại ghế nóng, bạn quyết định thế nào?',
        wiseExperts: 'Cảm ơn hai nhà thông thái đã mang đến góc phân tích rất sắc bén! Bạn thấy thế nào, có đồng tình với tư vấn vừa rồi không?'
      };
      const hostSpeech = wrapMap[endedType] || 'Chúng ta quay trở lại với câu hỏi hiện tại nhé, mời bạn đưa ra quyết định!';
      engine.addMessage(session, 'host', hostSpeech);
      engine.saveToDisk();
      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        endedType,
        hostSpeech
      });
    }

    // ==================== HỘI THOẠI HAI CHIỀU CHÍNH (/chat) ====================

    if (method === 'POST' && sub === 'chat') {
      const body = await readJsonBody(req);
      const playerText = (body.text || '').trim();
      if (!playerText) {
        return sendJson(res, 400, { ok: false, error: 'Nội dung hội thoại trống.' });
      }

      const session = engine.requireSession(sessionId);
      // Nếu người chơi nói chuyện / ngắt lời lúc MC đang đọc câu hỏi, chuyển mượt sang QUESTION_THINKING
      if (session.phase === PHASES.QUESTION_INTRO) {
        engine.enterThinking(sessionId);
      }
      engine.addMessage(session, 'player', playerText);
      if (session.phase === PHASES.INTERVIEW) {
        session.interviewTurns += 1;
      }

      const ctx = engine.getHostContext(session);
      const turn = await host.handlePlayerMessage(playerText, ctx);

      // Cập nhật ký ức trò chuyện và hồ sơ nếu người chơi bổ sung/sửa thông tin
      if (turn.memoryFact) engine.addInterviewMemory(session, turn.memoryFact);
      if (turn.profilePatch && Object.keys(turn.profilePatch).length > 0) {
        engine.updateProfile(sessionId, turn.profilePatch);
      }

      let actionResult = null;
      let extraPayload = {};

      // Thực thi hành động đã được engine kiểm chứng (KHÔNG nối trùng lời dẫn!)
      switch (turn.intent) {
        case 'PROCEED_TO_RULES': {
          engine.proceedToRules(sessionId);
          const rulesSpeech = await host.generateRulesBriefing(engine.getHostContext(session));
          turn.speech = rulesSpeech;
          actionResult = 'PROCEED_TO_RULES';
          break;
        }
        case 'CONFIRM_READY_FOR_Q1': {
          engine.startFirstQuestion(sessionId);
          const qPayload = await buildQuestionIntroPayload(session);
          return sendJson(res, 200, {
            ok: true,
            state: qPayload.state,
            hostSpeech: qPayload.hostSpeech,
            hostLead: qPayload.hostLead,
            verbatimRead: qPayload.verbatimRead,
            intentExecuted: 'CONFIRM_READY_FOR_Q1',
            source: turn.source
          });
        }
        case 'SELECT_OPTION': {
          if (turn.optionLetter) {
            const idx = OPTION_LETTERS.indexOf(turn.optionLetter);
            if (idx >= 0) {
              engine.selectOption(sessionId, idx, true);
              actionResult = 'SELECT_OPTION';
              // Nếu lời dẫn LLM chưa có câu hỏi xác nhận cuối cùng, bổ sung tự nhiên để người chơi biết có thể nói "chắc chắn / chốt"
              if (!/\?/.test(turn.speech)) {
                const p = pickPronoun(session.profile);
                turn.speech = `${turn.speech} ${turn.optionLetter} có phải là câu trả lời cuối cùng của ${p} không?`;
              }
            }
          }
          break;
        }
        case 'CANCEL_CONFIRMATION': {
          engine.cancelConfirmation(sessionId, false);
          actionResult = 'CANCEL_CONFIRMATION';
          break;
        }
        case 'CONFIRM_LOCK_IN': {
          if (session.phase === PHASES.QUESTION_THINKING && turn.optionLetter) {
            const idx = OPTION_LETTERS.indexOf(turn.optionLetter);
            if (idx >= 0) engine.selectOption(sessionId, idx, true);
          }
          if (session.selectedOption !== null && session.lockedOption === null) {
            engine.lockFinalAnswer(sessionId);
            actionResult = 'CONFIRM_LOCK_IN';
            extraPayload.triggerReveal = true;
          }
          break;
        }
        case 'REQUEST_WALK_AWAY': {
          engine.requestWalkAway(sessionId);
          actionResult = 'REQUEST_WALK_AWAY';
          break;
        }
        case 'CANCEL_WALK_AWAY': {
          engine.cancelWalkAway(sessionId);
          actionResult = 'CANCEL_WALK_AWAY';
          break;
        }
        case 'CONFIRM_WALK_AWAY': {
          engine.confirmWalkAway(sessionId);
          actionResult = 'CONFIRM_WALK_AWAY';
          break;
        }
        case 'NEXT_QUESTION': {
          engine.nextQuestion(sessionId);
          const qPayload = await buildQuestionIntroPayload(session);
          return sendJson(res, 200, {
            ok: true,
            state: qPayload.state,
            hostSpeech: qPayload.hostSpeech,
            hostLead: qPayload.hostLead,
            verbatimRead: qPayload.verbatimRead,
            intentExecuted: 'NEXT_QUESTION',
            source: turn.source
          });
        }
        case 'USE_FIFTY_FIFTY': {
          if (engine.canUseLifeline(session, 'fiftyFifty')) {
            const res50 = engine.useFiftyFifty(sessionId);
            const rem = res50.remainingOptions.map((i) => OPTION_LETTERS[i]).join(' và ');
            turn.speech = `Máy tính đã loại bỏ hai phương án sai! Trên màn hình hiện chỉ còn lại ${rem}. Bạn thấy thế nào với hai lựa chọn này?`;
            actionResult = 'USE_FIFTY_FIFTY';
            extraPayload.eliminatedOptions = res50.eliminatedOptions;
          }
          break;
        }
        case 'USE_PHONE_A_FRIEND': {
          if (engine.canUseLifeline(session, 'phoneAFriend')) {
            const resPaf = engine.startPhoneAFriend(sessionId);
            turn.speech = `Đang nối máy tới ${resPaf.activeLifeline.targetName}. Khi sẵn sàng, bấm Bắt đầu 30 giây hoặc nhờ tôi đọc nhanh câu hỏi nhé!`;
            actionResult = 'USE_PHONE_A_FRIEND';
          }
          break;
        }
        case 'USE_COMPANION': {
          if (engine.canUseLifeline(session, 'companion')) {
            engine.startCompanionLifeline(sessionId);
            const compReply = await host.generateCompanionReply(playerText, engine.getLifelineContext(session));
            session.activeLifeline.messages.push({ role: 'companion', speakerName: compReply.speakerName, text: compReply.speech });
            session.activeLifeline.turnsUsed = 1;
            engine.addMessage(session, 'companion', compReply.speech, compReply.speakerName);
            actionResult = 'USE_COMPANION';
            extraPayload.characterReply = compReply;
          }
          break;
        }
        case 'USE_WISE_EXPERTS': {
          if (engine.canUseLifeline(session, 'wiseExperts')) {
            engine.startWiseExpertsLifeline(sessionId);
            const discussion = await host.generateWiseExpertsDiscussion(engine.getLifelineContext(session));
            for (const t of discussion.turns) {
              session.activeLifeline.messages.push(t);
              engine.addMessage(session, t.expertId === 'expert_2' ? 'expert2' : 'expert1', t.speech, t.speakerName);
            }
            actionResult = 'USE_WISE_EXPERTS';
            extraPayload.discussion = discussion;
          }
          break;
        }
        case 'WALK_AWAY_GUESS': {
          if (turn.optionLetter) {
            const idx = OPTION_LETTERS.indexOf(turn.optionLetter);
            if (idx >= 0) {
              const resG = engine.recordWalkAwayGuess(sessionId, idx);
              const q = engine.getCurrentQuestionFull(session);
              const cL = OPTION_LETTERS[resG.reveal.correctIndex];
              turn.speech = `${turn.speech} Đáp án chính xác là ${cL}: ${q.options[resG.reveal.correctIndex]}. ${resG.reveal.explanation}`;
              actionResult = 'WALK_AWAY_GUESS';
            }
          }
          break;
        }
        case 'FINISH_SHOW': {
          engine.finishShowToSummary(sessionId);
          actionResult = 'FINISH_SHOW';
          break;
        }
      }

      engine.addMessage(session, 'host', turn.speech);
      engine.saveToDisk();

      return sendJson(res, 200, {
        ok: true,
        state: engine.getPublicState(session),
        hostSpeech: turn.speech,
        intentExecuted: actionResult,
        source: turn.source,
        ...extraPayload
      });
    }

    return sendJson(res, 404, { ok: false, error: 'Endpoint phiên chơi không tồn tại.' });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;

      if (pathname.startsWith('/api/')) {
        await handleApi(req, res, pathname);
        return;
      }

      if (pathname.startsWith('/audio/')) {
        serveStaticFile(req, res, audioDir, pathname.slice('/audio/'.length));
        return;
      }

      if (pathname.startsWith('/images/')) {
        serveStaticFile(req, res, imagesDir, pathname.slice('/images/'.length));
        return;
      }

      const target = pathname === '/' ? 'index.html' : pathname.slice(1);
      serveStaticFile(req, res, publicDir, target);
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error('[Server Error]', err);
      sendJson(res, status, {
        ok: false,
        error: err.message || 'Lỗi máy chủ nội bộ.',
        code: err.code || null
      });
    }
  });

  return { server, engine, host, speech };
}

// Chạy trực tiếp khi gọi `node server/index.js`
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const port = Number(process.env.PORT || 3026);
  const { server } = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`\n🎬 Ai là triệu phú – Việt Nam 2026 đang phát sóng tại: http://localhost:${port}`);
    console.log(`   - Gemini API Key: ${process.env.GEMINI_API_KEY ? 'Đã cấu hình từ môi trường/.env' : 'Chưa cấu hình (dùng chế độ hội thoại dự phòng — có thể nhập key trong Cài đặt Studio)'}\n`);
  });
}
