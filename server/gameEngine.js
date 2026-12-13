import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { selectGameQuestions, getQuestionById } from './questions.js';

/**
 * Thang tiền thưởng chính thức Ai là triệu phú – Việt Nam 2026 (đồng).
 * Câu 1 -> Câu 15. Mốc an toàn: Câu 5 (5.000.000 đ) và Câu 10 (22.000.000 đ).
 */
export const PRIZE_LADDER = [
  1_000_000,   // Câu 1
  2_000_000,   // Câu 2
  3_000_000,   // Câu 3
  4_000_000,   // Câu 4
  5_000_000,   // Câu 5  (Mốc an toàn 1)
  6_000_000,   // Câu 6  (Mở quyền Hai nhà thông thái)
  8_000_000,   // Câu 7
  10_000_000,  // Câu 8
  14_000_000,  // Câu 9
  22_000_000,  // Câu 10 (Mốc an toàn 2)
  30_000_000,  // Câu 11
  60_000_000,  // Câu 12
  120_000_000, // Câu 13
  250_000_000, // Câu 14
  500_000_000  // Câu 15 (Giải thưởng cao nhất)
];

export const MILESTONE_LEVELS = [5, 10, 15];
export const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const PHASES = {
  LOBBY: 'LOBBY',
  INTRO: 'INTRO',
  WELCOME_TO_SEAT: 'WELCOME_TO_SEAT',
  INTERVIEW: 'INTERVIEW',
  RULES: 'RULES',
  QUESTION_INTRO: 'QUESTION_INTRO',
  QUESTION_THINKING: 'QUESTION_THINKING',
  CONFIRM_ANSWER: 'CONFIRM_ANSWER',
  CONFIRM_WALK_AWAY: 'CONFIRM_WALK_AWAY',
  LIFELINE_PAF: 'LIFELINE_PAF',
  LIFELINE_COMPANION: 'LIFELINE_COMPANION',
  LIFELINE_WISE: 'LIFELINE_WISE',
  LOCKED_REVEAL: 'LOCKED_REVEAL',
  POST_ANSWER_CORRECT: 'POST_ANSWER_CORRECT',
  POST_ANSWER_WRONG: 'POST_ANSWER_WRONG',
  WALK_AWAY_EPILOGUE: 'WALK_AWAY_EPILOGUE',
  VICTORY_EPILOGUE: 'VICTORY_EPILOGUE',
  SUMMARY: 'SUMMARY'
};

export function formatVnd(amount) {
  if (!amount || amount <= 0) return '0 đồng';
  return `${amount.toLocaleString('vi-VN')} đồng`;
}

export function formatVndShort(amount) {
  if (!amount || amount <= 0) return '0';
  return amount.toLocaleString('vi-VN');
}

export function getPrizeForQuestion(questionNumber) {
  if (questionNumber < 1 || questionNumber > 15) return 0;
  return PRIZE_LADDER[questionNumber - 1];
}

export function getSafeMilestoneAmount(highestPassedQuestion) {
  if (highestPassedQuestion >= 10) return PRIZE_LADDER[9]; // 22.000.000
  if (highestPassedQuestion >= 5) return PRIZE_LADDER[4];  // 5.000.000
  return 0;
}

export function getWalkAwayAmount(highestPassedQuestion) {
  if (highestPassedQuestion <= 0) return 0;
  return PRIZE_LADDER[Math.min(highestPassedQuestion, 15) - 1];
}

export function getWrongAnswerPayout(questionNumber) {
  // Đang trả lời câu `questionNumber` (tức đã vượt qua `questionNumber - 1` câu)
  if (questionNumber <= 5) return 0;
  if (questionNumber <= 10) return PRIZE_LADDER[4]; // 5.000.000
  return PRIZE_LADDER[9];                           // 22.000.000
}

const DEFAULT_WISE_EXPERTS = [
  {
    id: 'expert_1',
    name: 'TS. Trần Minh Quân',
    title: 'Chuyên gia Lịch sử – Văn hóa – Xã hội',
    specialty: 'Lịch sử, Địa lý, Văn học, Văn hóa và Kinh tế',
    voice: 'Orus'
  },
  {
    id: 'expert_2',
    name: 'ThS. Lê Ngọc Hà',
    title: 'Chuyên gia Khoa học – Công nghệ – Nghệ thuật',
    specialty: 'Khoa học tự nhiên, Công nghệ, Thể thao và Nghệ thuật',
    voice: 'Kore'
  }
];

export class GameEngine {
  constructor(storagePath = null) {
    this.storagePath = storagePath;
    this.sessions = new Map();
    this.recentQuestionIds = [];
    this.loadFromDisk();
  }

  loadFromDisk() {
    if (!this.storagePath) return;
    try {
      if (fs.existsSync(this.storagePath)) {
        const raw = fs.readFileSync(this.storagePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.sessions)) {
          for (const s of parsed.sessions) {
            if (s && s.id) this.sessions.set(s.id, s);
          }
        }
        if (parsed && Array.isArray(parsed.recentQuestionIds)) {
          this.recentQuestionIds = parsed.recentQuestionIds.slice(-90);
        }
      }
    } catch (err) {
      console.warn('[GameEngine] Không thể tải dữ liệu phiên cũ, khởi tạo mới:', err.message);
    }
  }

  saveToDisk() {
    if (!this.storagePath) return;
    try {
      const dir = path.dirname(this.storagePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      // Giới hạn số phiên giữ trong RAM để tránh rò rỉ bộ nhớ khi chạy lâu dài
      const maxMemSessions = 50;
      if (this.sessions.size > maxMemSessions) {
        const overflow = this.sessions.size - maxMemSessions;
        let removed = 0;
        for (const key of this.sessions.keys()) {
          this.sessions.delete(key);
          removed += 1;
          if (removed >= overflow) break;
        }
      }
      const sessionsArr = Array.from(this.sessions.values()).slice(-30);
      const payload = JSON.stringify(
        {
          savedAt: new Date().toISOString(),
          recentQuestionIds: this.recentQuestionIds.slice(-90),
          sessions: sessionsArr
        },
        null,
        2
      );
      const tmp = `${this.storagePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, payload, 'utf8');
      try {
        fs.renameSync(tmp, this.storagePath);
      } catch (renameErr) {
        // Trên Windows, antivirus hoặc truy cập đồng thời có thể gây EPERM/EBUSY khi renameSync
        try {
          fs.writeFileSync(this.storagePath, payload, 'utf8');
        } finally {
          try {
            if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
          } catch {
            // ignore cleanup error
          }
        }
      }
    } catch (err) {
      console.warn('[GameEngine] Không thể lưu dữ liệu phiên:', err.message);
    }
  }

  sanitizeProfile(input = {}) {
    const clean = (v, max = 120) =>
      typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '';
    const contacts = [];
    if (Array.isArray(input.phoneContacts)) {
      for (const c of input.phoneContacts.slice(0, 3)) {
        const name = clean(typeof c === 'string' ? c : c?.name, 60);
        const relation = clean(typeof c === 'string' ? '' : c?.relation, 60);
        if (name) contacts.push({ name, relation });
      }
    } else {
      const p1 = clean(input.phoneContact1, 60);
      const p2 = clean(input.phoneContact2, 60);
      if (p1) contacts.push({ name: p1, relation: clean(input.phoneRelation1, 60) || 'Người thân' });
      if (p2) contacts.push({ name: p2, relation: clean(input.phoneRelation2, 60) || 'Bạn thân' });
    }
    if (contacts.length === 0 && clean(input.relativeName, 60)) {
      contacts.push({
        name: clean(input.relativeName, 60),
        relation: clean(input.relativeRelation, 60) || 'Người thân'
      });
    }

    return {
      name: clean(input.name, 60),
      addressAs: clean(input.addressAs, 30), // anh / chị / em / bạn
      age: clean(String(input.age ?? ''), 12),
      hometown: clean(input.hometown, 80),
      occupation: clean(input.occupation, 100),
      major: clean(input.major, 100),
      hobbies: clean(input.hobbies, 140),
      strengths: clean(input.strengths, 140),
      weaknesses: clean(input.weaknesses, 140),
      reason: clean(input.reason, 180),
      prizeGoal: clean(input.prizeGoal, 80),
      prizePlan: clean(input.prizePlan, 180),
      companionName: clean(input.companionName, 60),
      companionRelation: clean(input.companionRelation, 60),
      phoneContacts: contacts
    };
  }

  createSession(profileInput = {}, options = {}) {
    const id = crypto.randomUUID();
    const questions = selectGameQuestions(this.recentQuestionIds);
    this.recentQuestionIds.push(...questions.map((q) => q.id));
    if (this.recentQuestionIds.length > 90) {
      this.recentQuestionIds = this.recentQuestionIds.slice(-90);
    }

    const session = {
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      phaseVersion: 1,
      phase: PHASES.LOBBY,
      fastMode: Boolean(options.fastMode),
      profile: this.sanitizeProfile(profileInput),
      interviewMemory: [], // Các sự kiện/chi tiết người chơi thực sự nói trong trò chuyện
      interviewTurns: 0,
      rulesExplained: false,
      rulesStep: 0,
      questions: questions.map((q) => q.id),
      currentQuestionNumber: 0, // 1..15 khi đang thi
      highestPassedQuestion: 0,
      selectedOption: null, // 0..3 (màu cam, chưa chốt)
      lockedOption: null,   // 0..3 (đã chốt chính thức)
      eliminatedOptions: [], // danh sách index bị loại bởi 50:50 trên câu hiện tại
      lifelinesUsedThisQuestion: [],
      lifelines: {
        fiftyFifty: { status: 'available', usedAtQuestion: null },
        phoneAFriend: { status: 'available', usedAtQuestion: null },
        companion: { status: 'available', usedAtQuestion: null },
        wiseExperts: { status: 'locked', usedAtQuestion: null } // mở sau khi đúng câu 5
      },
      activeLifeline: null, // { type, subState, targetName, relation, startedAt, durationSec, messages, endedEarly }
      outOfLifelinesNotified: false,
      wiseExperts: DEFAULT_WISE_EXPERTS,
      lastReveal: null, // { questionNumber, selectedOption, correctIndex, isCorrect, explanation, prizeWon, safeAmount }
      walkAwayGuess: null, // phương án đoán thử sau khi đã xác nhận dừng (không ảnh hưởng tiền)
      outcome: null, // { type: 'VICTORY' | 'WRONG' | 'WALK_AWAY', finalPrize, highestPassedQuestion, endedAt }
      conversationHistory: [], // { id, role: 'host'|'player'|'companion'|'friend'|'expert1'|'expert2'|'system', speakerName, text, phase, timestamp }
      audioQueue: [] // cues đề xuất cho bước vừa thực hiện
    };

    this.sessions.set(id, session);
    this.saveToDisk();
    return session;
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  getCurrentQuestionFull(session) {
    if (!session || session.currentQuestionNumber < 1 || session.currentQuestionNumber > 15) {
      return null;
    }
    const qId = session.questions[session.currentQuestionNumber - 1];
    return getQuestionById(qId);
  }

  updateProfile(sessionId, patch = {}) {
    const session = this.requireSession(sessionId);
    const merged = { ...session.profile, ...patch };
    session.profile = this.sanitizeProfile(merged);
    this.bump(session);
    return session;
  }

  setFastMode(sessionId, fastMode) {
    const session = this.requireSession(sessionId);
    session.fastMode = Boolean(fastMode);
    this.bump(session);
    return session;
  }

  addMessage(session, role, text, speakerName = null) {
    if (!text || !text.trim()) return null;
    const msg = {
      id: crypto.randomUUID(),
      role,
      speakerName: speakerName || (role === 'host' ? 'MC Trường Quay' : role === 'player' ? (session.profile.name || 'Người chơi') : 'Hệ thống'),
      text: text.trim(),
      phase: session.phase,
      timestamp: new Date().toISOString()
    };
    session.conversationHistory.push(msg);
    if (session.conversationHistory.length > 120) {
      session.conversationHistory = session.conversationHistory.slice(-120);
    }
    return msg;
  }

  addInterviewMemory(session, fact) {
    const clean = typeof fact === 'string' ? fact.trim() : '';
    if (!clean) return;
    if (!session.interviewMemory.includes(clean)) {
      session.interviewMemory.push(clean);
      if (session.interviewMemory.length > 20) {
        session.interviewMemory = session.interviewMemory.slice(-20);
      }
    }
  }

  requireSession(sessionId) {
    const s = this.sessions.get(sessionId);
    if (!s) {
      const err = new Error('Không tìm thấy phiên chơi. Vui lòng bắt đầu chương trình mới.');
      err.status = 404;
      throw err;
    }
    return s;
  }

  assertVersion(session, expectedVersion) {
    if (expectedVersion !== undefined && expectedVersion !== null && Number(expectedVersion) !== session.phaseVersion) {
      const err = new Error('Trạng thái chương trình đã thay đổi, vui lòng đồng bộ lại.');
      err.status = 409;
      err.code = 'VERSION_CONFLICT';
      throw err;
    }
  }

  bump(session) {
    session.phaseVersion += 1;
    session.updatedAt = new Date().toISOString();
    this.saveToDisk();
  }

  /**
   * Danh sách các hành động hợp lệ theo giai đoạn hiện tại.
   * Dùng cả để hiển thị UI lẫn truyền cho LLM MC để tuyệt đối không tự bịa hành động.
   */
  getAllowedActions(session) {
    const actions = [];
    switch (session.phase) {
      case PHASES.LOBBY:
        actions.push('START_INTRO');
        break;
      case PHASES.INTRO:
        actions.push('FINISH_INTRO');
        break;
      case PHASES.WELCOME_TO_SEAT:
        actions.push('BEGIN_INTERVIEW');
        break;
      case PHASES.INTERVIEW:
        actions.push('CHAT', 'PROCEED_TO_RULES');
        break;
      case PHASES.RULES:
        actions.push('CHAT', 'CONFIRM_READY_FOR_Q1');
        break;
      case PHASES.QUESTION_INTRO:
        actions.push('ENTER_THINKING');
        break;
      case PHASES.QUESTION_THINKING:
        actions.push('CHAT', 'SELECT_OPTION', 'REQUEST_WALK_AWAY');
        if (session.selectedOption !== null) actions.push('REQUEST_LOCK_IN', 'CLEAR_SELECTION');
        if (this.canUseLifeline(session, 'fiftyFifty')) actions.push('USE_FIFTY_FIFTY');
        if (this.canUseLifeline(session, 'phoneAFriend')) actions.push('USE_PHONE_A_FRIEND');
        if (this.canUseLifeline(session, 'companion')) actions.push('USE_COMPANION');
        if (this.canUseLifeline(session, 'wiseExperts')) actions.push('USE_WISE_EXPERTS');
        break;
      case PHASES.CONFIRM_ANSWER:
        actions.push('CONFIRM_LOCK_IN', 'CANCEL_CONFIRMATION', 'SELECT_OPTION', 'CHAT');
        if (this.canUseLifeline(session, 'fiftyFifty')) actions.push('USE_FIFTY_FIFTY');
        if (this.canUseLifeline(session, 'phoneAFriend')) actions.push('USE_PHONE_A_FRIEND');
        if (this.canUseLifeline(session, 'companion')) actions.push('USE_COMPANION');
        if (this.canUseLifeline(session, 'wiseExperts')) actions.push('USE_WISE_EXPERTS');
        break;
      case PHASES.CONFIRM_WALK_AWAY:
        actions.push('CONFIRM_WALK_AWAY', 'CANCEL_WALK_AWAY', 'CHAT');
        break;
      case PHASES.LIFELINE_PAF:
        actions.push('PAF_START_CLOCK', 'PAF_TALK', 'END_LIFELINE');
        break;
      case PHASES.LIFELINE_COMPANION:
        actions.push('COMPANION_TALK', 'END_LIFELINE');
        break;
      case PHASES.LIFELINE_WISE:
        actions.push('WISE_ASK_FOLLOWUP', 'END_LIFELINE');
        break;
      case PHASES.LOCKED_REVEAL:
        actions.push('RESOLVE_REVEAL');
        break;
      case PHASES.POST_ANSWER_CORRECT:
        actions.push('CHAT', 'NEXT_QUESTION', 'REQUEST_WALK_AWAY');
        break;
      case PHASES.POST_ANSWER_WRONG:
      case PHASES.WALK_AWAY_EPILOGUE:
      case PHASES.VICTORY_EPILOGUE:
        actions.push('CHAT', 'FINISH_SHOW');
        if (
          session.phase === PHASES.WALK_AWAY_EPILOGUE &&
          session.walkAwayGuess === null &&
          session.currentQuestionNumber > session.highestPassedQuestion
        ) {
          actions.push('WALK_AWAY_GUESS');
        }
        break;
      case PHASES.SUMMARY:
        actions.push('NEW_GAME');
        break;
    }
    return actions;
  }

  canUseLifeline(session, key) {
    if (!session.lifelines[key]) return false;
    if (session.lifelines[key].status !== 'available') return false;
    if (![PHASES.QUESTION_THINKING, PHASES.CONFIRM_ANSWER].includes(session.phase)) return false;
    if (session.lockedOption !== null) return false;
    return true;
  }

  countAvailableLifelines(session) {
    return Object.values(session.lifelines).filter((l) => l.status === 'available').length;
  }

  countLockedLifelines(session) {
    return Object.values(session.lifelines).filter((l) => l.status === 'locked').length;
  }

  areAllLifelinesExhausted(session) {
    // Chỉ hết sạch quyền khi không còn quyền available VÀ không còn quyền locked (tức từ câu 6 trở đi đã dùng cả 4)
    // Hoặc khi đang ở câu 1-5 đã dùng hết 3 quyền ban đầu (sẽ nêu rõ: đã dùng hết 3 quyền ban đầu, quyền thứ tư mở sau câu 5)
    return this.countAvailableLifelines(session) === 0;
  }

  // ==================== CHUYỂN TRẠNG THÁI CHÍNH THỨC ====================

  startIntro(sessionId, profilePatch = null) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.LOBBY) {
      return { session, changed: false };
    }
    if (profilePatch) {
      session.profile = this.sanitizeProfile({ ...session.profile, ...profilePatch });
    }
    session.phase = PHASES.INTRO;
    this.bump(session);
    return { session, changed: true };
  }

  finishIntroToSeat(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.INTRO) {
      return { session, changed: false };
    }
    session.phase = PHASES.WELCOME_TO_SEAT;
    this.bump(session);
    return { session, changed: true };
  }

  beginInterview(sessionId) {
    const session = this.requireSession(sessionId);
    if (![PHASES.WELCOME_TO_SEAT, PHASES.INTRO].includes(session.phase)) {
      return { session, changed: false };
    }
    session.phase = PHASES.INTERVIEW;
    this.bump(session);
    return { session, changed: true };
  }

  proceedToRules(sessionId) {
    const session = this.requireSession(sessionId);
    if (![PHASES.INTERVIEW, PHASES.WELCOME_TO_SEAT].includes(session.phase)) {
      return { session, changed: false };
    }
    session.phase = PHASES.RULES;
    session.rulesExplained = true;
    this.bump(session);
    return { session, changed: true };
  }

  startFirstQuestion(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.RULES) {
      const err = new Error('Cần hoàn tất phần phổ biến luật và xác nhận sẵn sàng trước khi vào câu hỏi số 1.');
      err.status = 400;
      throw err;
    }
    return this._beginQuestion(session, 1);
  }

  nextQuestion(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.POST_ANSWER_CORRECT) {
      const err = new Error('Chỉ có thể chuyển sang câu tiếp theo sau khi đã công bố đáp án đúng.');
      err.status = 400;
      throw err;
    }
    if (session.currentQuestionNumber >= 15) {
      const err = new Error('Đã hoàn thành cả 15 câu hỏi.');
      err.status = 400;
      throw err;
    }
    return this._beginQuestion(session, session.currentQuestionNumber + 1);
  }

  _beginQuestion(session, qNum) {
    session.currentQuestionNumber = qNum;
    session.selectedOption = null;
    session.lockedOption = null;
    session.eliminatedOptions = [];
    session.lifelinesUsedThisQuestion = [];
    session.activeLifeline = null;
    session.lastReveal = null;
    session.phase = PHASES.QUESTION_INTRO;
    this.bump(session);
    return { session, changed: true };
  }

  enterThinking(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.QUESTION_INTRO) {
      return { session, changed: false };
    }
    session.phase = PHASES.QUESTION_THINKING;
    this.bump(session);
    return { session, changed: true };
  }

  /**
   * Chọn phương án (CHỈ đánh dấu cam, CHƯA khóa đáp án!).
   */
  selectOption(sessionId, optionIndex, requireConfirmation = true) {
    const session = this.requireSession(sessionId);
    if (![PHASES.QUESTION_THINKING, PHASES.CONFIRM_ANSWER, PHASES.QUESTION_INTRO].includes(session.phase)) {
      const err = new Error('Hiện không ở giai đoạn chọn đáp án.');
      err.status = 400;
      throw err;
    }
    if (session.lockedOption !== null) {
      const err = new Error('Đáp án đã được chốt chính thức, không thể thay đổi.');
      err.status = 400;
      throw err;
    }
    const idx = Number(optionIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
      const err = new Error('Phương án không hợp lệ (chỉ chấp nhận A, B, C, D).');
      err.status = 400;
      throw err;
    }
    if (session.eliminatedOptions.includes(idx)) {
      const err = new Error(`Phương án ${OPTION_LETTERS[idx]} đã bị loại bởi quyền 50:50.`);
      err.status = 400;
      throw err;
    }
    session.selectedOption = idx;
    session.phase = requireConfirmation ? PHASES.CONFIRM_ANSWER : PHASES.QUESTION_THINKING;
    this.bump(session);
    return { session, changed: true };
  }

  cancelConfirmation(sessionId, clearSelection = false) {
    const session = this.requireSession(sessionId);
    if (![PHASES.CONFIRM_ANSWER, PHASES.QUESTION_THINKING].includes(session.phase)) {
      return { session, changed: false };
    }
    if (session.lockedOption !== null) {
      const err = new Error('Đáp án đã chốt, không thể hủy.');
      err.status = 400;
      throw err;
    }
    if (clearSelection) session.selectedOption = null;
    session.phase = PHASES.QUESTION_THINKING;
    this.bump(session);
    return { session, changed: true };
  }

  /**
   * Chốt đáp án cuối cùng! Sau điểm này khóa hoàn toàn mọi hành động đổi/trợ giúp/dừng.
   */
  lockFinalAnswer(sessionId, expectedVersion = null) {
    const session = this.requireSession(sessionId);
    this.assertVersion(session, expectedVersion);

    if (![PHASES.CONFIRM_ANSWER, PHASES.QUESTION_THINKING].includes(session.phase)) {
      const err = new Error('Chưa thể chốt đáp án ở giai đoạn hiện tại.');
      err.status = 400;
      throw err;
    }
    if (session.selectedOption === null) {
      const err = new Error('Vui lòng chọn một phương án A, B, C hoặc D trước khi chốt.');
      err.status = 400;
      throw err;
    }
    if (session.lockedOption !== null) {
      const err = new Error('Đáp án đã được chốt trước đó.');
      err.status = 409;
      throw err;
    }
    if (session.eliminatedOptions.includes(session.selectedOption)) {
      const err = new Error('Không thể chốt phương án đã bị loại bởi 50:50.');
      err.status = 400;
      throw err;
    }

    session.lockedOption = session.selectedOption;
    session.phase = PHASES.LOCKED_REVEAL;
    this.bump(session);
    return { session, changed: true };
  }

  /**
   * Công bố kết quả sau khoảng dừng hồi hộp. Idempotent — chỉ cộng thưởng ĐÚNG 1 LẦN.
   */
  resolveReveal(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.LOCKED_REVEAL) {
      if (session.lastReveal && [PHASES.POST_ANSWER_CORRECT, PHASES.POST_ANSWER_WRONG, PHASES.VICTORY_EPILOGUE].includes(session.phase)) {
        return { session, reveal: session.lastReveal, alreadyResolved: true };
      }
      const err = new Error('Không ở trạng thái công bố kết quả.');
      err.status = 400;
      throw err;
    }

    const q = this.getCurrentQuestionFull(session);
    if (!q) {
      const err = new Error('Không tìm thấy câu hỏi hiện tại.');
      err.status = 500;
      throw err;
    }

    const isCorrect = session.lockedOption === q.correctIndex;
    const qNum = session.currentQuestionNumber;
    let newlyUnlockedWise = false;
    let reachedMilestone = null;

    if (isCorrect) {
      session.highestPassedQuestion = qNum;
      const prizeWon = getPrizeForQuestion(qNum);
      if (qNum === 5) {
        reachedMilestone = 5;
        if (session.lifelines.wiseExperts.status === 'locked') {
          session.lifelines.wiseExperts.status = 'available';
          newlyUnlockedWise = true;
        }
      } else if (qNum === 10) {
        reachedMilestone = 10;
      } else if (qNum === 15) {
        reachedMilestone = 15;
      }

      session.lastReveal = {
        questionNumber: qNum,
        selectedOption: session.lockedOption,
        correctIndex: q.correctIndex,
        isCorrect: true,
        explanation: q.explanation,
        topic: q.topic,
        prizeWon,
        safeAmount: getSafeMilestoneAmount(session.highestPassedQuestion),
        reachedMilestone,
        newlyUnlockedWise
      };

      if (qNum === 15) {
        session.phase = PHASES.VICTORY_EPILOGUE;
        session.outcome = {
          type: 'VICTORY',
          finalPrize: PRIZE_LADDER[14],
          highestPassedQuestion: 15,
          endedAt: new Date().toISOString()
        };
      } else {
        session.phase = PHASES.POST_ANSWER_CORRECT;
      }
    } else {
      const payout = getWrongAnswerPayout(qNum);
      session.lastReveal = {
        questionNumber: qNum,
        selectedOption: session.lockedOption,
        correctIndex: q.correctIndex,
        isCorrect: false,
        explanation: q.explanation,
        topic: q.topic,
        prizeWon: payout,
        previousEarned: getWalkAwayAmount(session.highestPassedQuestion),
        safeAmount: payout,
        reachedMilestone: null,
        newlyUnlockedWise: false
      };
      session.phase = PHASES.POST_ANSWER_WRONG;
      session.outcome = {
        type: 'WRONG',
        finalPrize: payout,
        highestPassedQuestion: session.highestPassedQuestion,
        wrongAtQuestion: qNum,
        endedAt: new Date().toISOString()
      };
    }

    this.bump(session);
    return { session, reveal: session.lastReveal, alreadyResolved: false };
  }

  // ==================== DỪNG CUỘC CHƠI ====================

  requestWalkAway(sessionId) {
    const session = this.requireSession(sessionId);
    if (![PHASES.QUESTION_THINKING, PHASES.CONFIRM_ANSWER, PHASES.POST_ANSWER_CORRECT].includes(session.phase)) {
      const err = new Error('Không thể yêu cầu dừng cuộc chơi lúc này.');
      err.status = 400;
      throw err;
    }
    if (session.lockedOption !== null && session.phase !== PHASES.POST_ANSWER_CORRECT) {
      const err = new Error('Đã chốt đáp án chính thức, không thể dừng cuộc chơi.');
      err.status = 400;
      throw err;
    }
    session.returnPhaseAfterWalkCancel = session.phase === PHASES.POST_ANSWER_CORRECT ? PHASES.POST_ANSWER_CORRECT : PHASES.QUESTION_THINKING;
    session.phase = PHASES.CONFIRM_WALK_AWAY;
    this.bump(session);
    return { session, walkAwayAmount: getWalkAwayAmount(session.highestPassedQuestion) };
  }

  cancelWalkAway(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.CONFIRM_WALK_AWAY) {
      return { session, changed: false };
    }
    session.phase = session.returnPhaseAfterWalkCancel || PHASES.QUESTION_THINKING;
    delete session.returnPhaseAfterWalkCancel;
    this.bump(session);
    return { session, changed: true };
  }

  confirmWalkAway(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.CONFIRM_WALK_AWAY) {
      const err = new Error('Cần xác nhận dừng cuộc chơi trước khi kết thúc.');
      err.status = 400;
      throw err;
    }
    const payout = getWalkAwayAmount(session.highestPassedQuestion);
    const q = this.getCurrentQuestionFull(session);
    const hasUnansweredCurrentQ = Boolean(q) && session.currentQuestionNumber > session.highestPassedQuestion;
    session.outcome = {
      type: 'WALK_AWAY',
      finalPrize: payout,
      highestPassedQuestion: session.highestPassedQuestion,
      stoppedAtQuestion: session.currentQuestionNumber,
      endedAt: new Date().toISOString()
    };
    session.walkAwayGuess = hasUnansweredCurrentQ ? null : -1;
    // Chỉ ẩn đáp án để hỏi đoán vui khi đang dừng trước một câu CHƯA trả lời;
    // nếu dừng ngay sau khi vừa trả lời đúng câu N thì giữ nguyên kết quả đã công bố.
    if (hasUnansweredCurrentQ) {
      session.lastReveal = {
        questionNumber: session.currentQuestionNumber,
        selectedOption: null,
        correctIndex: q.correctIndex,
        isCorrect: null,
        explanation: q.explanation,
        topic: q.topic,
        prizeWon: payout,
        safeAmount: payout,
        revealedAfterWalkAway: false
      };
    } else if (session.lastReveal) {
      session.lastReveal.revealedAfterWalkAway = true;
    }
    session.phase = PHASES.WALK_AWAY_EPILOGUE;
    this.bump(session);
    return { session, payout, hasUnansweredCurrentQ };
  }

  recordWalkAwayGuess(sessionId, optionIndex = null) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.WALK_AWAY_EPILOGUE) {
      const err = new Error('Không ở phần trò chuyện sau khi dừng cuộc chơi.');
      err.status = 400;
      throw err;
    }
    if (optionIndex !== null && optionIndex !== undefined) {
      const idx = Number(optionIndex);
      if (Number.isInteger(idx) && idx >= 0 && idx <= 3) {
        session.walkAwayGuess = idx;
      }
    } else {
      session.walkAwayGuess = -1; // không đoán thử, xem luôn đáp án
    }
    if (session.lastReveal) {
      session.lastReveal.revealedAfterWalkAway = true;
    }
    this.bump(session);
    return { session, reveal: session.lastReveal };
  }

  finishShowToSummary(sessionId) {
    const session = this.requireSession(sessionId);
    if (![PHASES.POST_ANSWER_WRONG, PHASES.WALK_AWAY_EPILOGUE, PHASES.VICTORY_EPILOGUE].includes(session.phase)) {
      const err = new Error('Chưa thể chuyển sang màn tổng kết lúc này.');
      err.status = 400;
      throw err;
    }
    if (session.phase === PHASES.WALK_AWAY_EPILOGUE && session.lastReveal) {
      session.lastReveal.revealedAfterWalkAway = true;
    }
    session.phase = PHASES.SUMMARY;
    this.bump(session);
    return { session };
  }

  // ==================== 4 QUYỀN TRỢ GIÚP ====================

  useFiftyFifty(sessionId) {
    const session = this.requireSession(sessionId);
    if (!this.canUseLifeline(session, 'fiftyFifty')) {
      const err = new Error('Quyền 50:50 hiện không khả dụng.');
      err.status = 400;
      throw err;
    }
    const q = this.getCurrentQuestionFull(session);
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex && !session.eliminatedOptions.includes(i));
    // Chọn ngẫu nhiên đúng 2 đáp án sai để loại bỏ
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    const toEliminate = wrongIndices.slice(0, 2).sort((a, b) => a - b);
    session.eliminatedOptions = toEliminate;
    if (session.selectedOption !== null && toEliminate.includes(session.selectedOption)) {
      session.selectedOption = null;
    }
    session.phase = PHASES.QUESTION_THINKING;
    session.lifelines.fiftyFifty = { status: 'used', usedAtQuestion: session.currentQuestionNumber };
    session.lifelinesUsedThisQuestion.push('fiftyFifty');
    this.bump(session);
    return {
      session,
      eliminatedOptions: toEliminate,
      remainingOptions: [0, 1, 2, 3].filter((i) => !toEliminate.includes(i))
    };
  }

  startPhoneAFriend(sessionId, targetName = '', relation = '') {
    const session = this.requireSession(sessionId);
    if (!this.canUseLifeline(session, 'phoneAFriend')) {
      const err = new Error('Quyền Gọi điện thoại cho người thân hiện không khả dụng.');
      err.status = 400;
      throw err;
    }
    const defaultContact = session.profile.phoneContacts?.[0] || { name: 'Anh Minh', relation: 'Người thân' };
    const cleanName = (targetName || '').trim() || defaultContact.name;
    const cleanRel = (relation || '').trim() || defaultContact.relation || 'Người thân';

    session.lifelines.phoneAFriend = { status: 'used', usedAtQuestion: session.currentQuestionNumber };
    session.lifelinesUsedThisQuestion.push('phoneAFriend');
    session.phase = PHASES.LIFELINE_PAF;
    session.activeLifeline = {
      type: 'phoneAFriend',
      subState: 'CONNECTING', // Chưa đếm 30 giây khi đang kết nối / chờ AI
      targetName: cleanName,
      relation: cleanRel,
      durationSec: 30,
      startedAtMs: null,
      endedAtMs: null,
      messages: []
    };
    this.bump(session);
    return { session, activeLifeline: session.activeLifeline };
  }

  activatePhoneClock(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.phase !== PHASES.LIFELINE_PAF || !session.activeLifeline) {
      const err = new Error('Không đang trong cuộc gọi người thân.');
      err.status = 400;
      throw err;
    }
    if (session.activeLifeline.subState === 'CONNECTING') {
      session.activeLifeline.subState = 'ACTIVE_30S';
      session.activeLifeline.startedAtMs = Date.now();
      this.bump(session);
    }
    return { session, activeLifeline: session.activeLifeline };
  }

  startCompanionLifeline(sessionId) {
    const session = this.requireSession(sessionId);
    if (!this.canUseLifeline(session, 'companion')) {
      const err = new Error('Quyền Hỏi ý kiến bạn đồng hành hiện không khả dụng.');
      err.status = 400;
      throw err;
    }
    const name = session.profile.companionName || 'Bạn đồng hành';
    const relation = session.profile.companionRelation || 'Người đồng hành tại trường quay';

    session.lifelines.companion = { status: 'used', usedAtQuestion: session.currentQuestionNumber };
    session.lifelinesUsedThisQuestion.push('companion');
    session.phase = PHASES.LIFELINE_COMPANION;
    session.activeLifeline = {
      type: 'companion',
      subState: 'ACTIVE',
      targetName: name,
      relation,
      turnsUsed: 0,
      maxTurns: 3,
      messages: []
    };
    this.bump(session);
    return { session, activeLifeline: session.activeLifeline };
  }

  startWiseExpertsLifeline(sessionId) {
    const session = this.requireSession(sessionId);
    if (session.lifelines.wiseExperts.status === 'locked') {
      const err = new Error('Quyền Hỏi ý kiến hai nhà thông thái chỉ mở khóa sau khi vượt qua mốc câu hỏi số 5.');
      err.status = 400;
      throw err;
    }
    if (!this.canUseLifeline(session, 'wiseExperts')) {
      const err = new Error('Quyền Hỏi ý kiến hai nhà thông thái hiện không khả dụng.');
      err.status = 400;
      throw err;
    }

    session.lifelines.wiseExperts = { status: 'used', usedAtQuestion: session.currentQuestionNumber };
    session.lifelinesUsedThisQuestion.push('wiseExperts');
    session.phase = PHASES.LIFELINE_WISE;
    session.activeLifeline = {
      type: 'wiseExperts',
      subState: 'ACTIVE_30S',
      experts: session.wiseExperts,
      durationSec: 30,
      startedAtMs: Date.now(),
      messages: []
    };
    this.bump(session);
    return { session, activeLifeline: session.activeLifeline };
  }

  endActiveLifeline(sessionId, reason = 'completed') {
    const session = this.requireSession(sessionId);
    if (![PHASES.LIFELINE_PAF, PHASES.LIFELINE_COMPANION, PHASES.LIFELINE_WISE].includes(session.phase)) {
      return { session, changed: false };
    }
    const endedType = session.activeLifeline?.type || null;
    if (session.activeLifeline) {
      session.activeLifeline.subState = 'FINISHED';
      session.activeLifeline.endedAtMs = Date.now();
      session.activeLifeline.endReason = reason;
    }
    session.activeLifeline = null;
    session.phase = PHASES.QUESTION_THINKING;
    this.bump(session);
    return { session, endedType, changed: true };
  }

  // ==================== DỮ LIỆU CÔNG KHAI & NGỮ CẢNH AN TOÀN ====================

  /**
   * Trạng thái gửi cho frontend — TUYỆT ĐỐI KHÔNG rò rỉ đáp án đúng hay giải thích trước khi công bố.
   */
  getPublicState(session) {
    const q = this.getCurrentQuestionFull(session);
    const isRevealed =
      [PHASES.POST_ANSWER_CORRECT, PHASES.POST_ANSWER_WRONG, PHASES.VICTORY_EPILOGUE, PHASES.SUMMARY].includes(session.phase) ||
      (session.phase === PHASES.WALK_AWAY_EPILOGUE && Boolean(session.lastReveal?.revealedAfterWalkAway));

    let publicQuestion = null;
    if (q && session.currentQuestionNumber >= 1) {
      publicQuestion = {
        number: session.currentQuestionNumber,
        prize: getPrizeForQuestion(session.currentQuestionNumber),
        topic: q.topic,
        question: q.question,
        options: q.options.map((text, idx) => ({
          index: idx,
          letter: OPTION_LETTERS[idx],
          text: session.eliminatedOptions.includes(idx) ? '' : text,
          eliminated: session.eliminatedOptions.includes(idx)
        }))
      };
    }

    const qNum = session.currentQuestionNumber;
    const walkAwayAmount = getWalkAwayAmount(session.highestPassedQuestion);
    const safeMilestoneAmount = getSafeMilestoneAmount(session.highestPassedQuestion);
    const wrongPayoutIfCurrentWrong = qNum >= 1 ? getWrongAnswerPayout(qNum) : 0;

    return {
      id: session.id,
      phaseVersion: session.phaseVersion,
      phase: session.phase,
      fastMode: session.fastMode,
      profile: session.profile,
      interviewTurns: session.interviewTurns,
      currentQuestionNumber: qNum,
      highestPassedQuestion: session.highestPassedQuestion,
      currentPrizeValue: qNum >= 1 ? getPrizeForQuestion(qNum) : 0,
      walkAwayAmount,
      safeMilestoneAmount,
      wrongPayoutIfCurrentWrong,
      prizeLadder: PRIZE_LADDER,
      milestoneLevels: MILESTONE_LEVELS,
      question: publicQuestion,
      selectedOption: session.selectedOption,
      lockedOption: session.lockedOption,
      eliminatedOptions: session.eliminatedOptions,
      lifelines: session.lifelines,
      activeLifeline: session.activeLifeline,
      wiseExperts: session.wiseExperts,
      allowedActions: this.getAllowedActions(session),
      reveal: isRevealed ? session.lastReveal : null,
      walkAwayGuess: session.walkAwayGuess,
      outcome: session.outcome,
      conversationHistory: session.conversationHistory.slice(-40)
    };
  }

  /**
   * Ngữ cảnh cấp cho HostConversation (LLM MC).
   * Trước công bố: KHÔNG có correctIndex / explanation.
   * Sau công bố: CÓ kết quả và giải thích đã xác minh.
   */
  getHostContext(session) {
    const pub = this.getPublicState(session);
    return {
      phase: pub.phase,
      profile: pub.profile,
      interviewMemory: session.interviewMemory,
      interviewTurns: session.interviewTurns,
      currentQuestionNumber: pub.currentQuestionNumber,
      highestPassedQuestion: pub.highestPassedQuestion,
      currentPrizeValue: pub.currentPrizeValue,
      walkAwayAmount: pub.walkAwayAmount,
      safeMilestoneAmount: pub.safeMilestoneAmount,
      wrongPayoutIfCurrentWrong: pub.wrongPayoutIfCurrentWrong,
      question: pub.question,
      selectedOption: pub.selectedOption !== null ? OPTION_LETTERS[pub.selectedOption] : null,
      isLocked: pub.lockedOption !== null,
      lifelines: pub.lifelines,
      availableLifelineCount: this.countAvailableLifelines(session),
      lockedLifelineCount: this.countLockedLifelines(session),
      outOfLifelinesNotified: session.outOfLifelinesNotified,
      allowedActions: pub.allowedActions,
      reveal: pub.reveal,
      outcome: pub.outcome,
      recentHistory: session.conversationHistory.slice(-14)
    };
  }

  /**
   * Ngữ cảnh cấp cho các nhân vật trợ giúp (Người thân, Bạn đồng hành, Hai nhà thông thái).
   * Tuyệt đối KHÔNG truyền đáp án đúng trực tiếp cho nhân vật trợ giúp!
   */
  getLifelineContext(session) {
    const q = this.getCurrentQuestionFull(session);
    if (!q) return null;
    const remaining = q.options
      .map((text, idx) => ({ letter: OPTION_LETTERS[idx], index: idx, text }))
      .filter((o) => !session.eliminatedOptions.includes(o.index));

    return {
      questionNumber: session.currentQuestionNumber,
      difficultyTier: session.currentQuestionNumber <= 5 ? 'dễ (câu 1-5)' : session.currentQuestionNumber <= 10 ? 'trung bình - khá (câu 6-10)' : 'khó - rất khó (câu 11-15)',
      prizeValue: getPrizeForQuestion(session.currentQuestionNumber),
      topic: q.topic,
      questionText: q.question,
      remainingOptions: remaining,
      profile: session.profile,
      activeLifeline: session.activeLifeline
    };
  }
}
