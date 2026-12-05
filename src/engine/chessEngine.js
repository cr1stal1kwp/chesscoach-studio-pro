import { Chess } from 'chess.js';
import {
  SAMPLE_GAMES,
  ECO_DATABASE,
  detectEcoOpening,
  parseClkFromPgn,
} from '../data/ecoAndGames.js';
import { OPENINGS, ANTI_TRAPS } from '../data/openingsAndTraps.js';
import { TACTICS_PUZZLES, INITIAL_FSRS_CARDS } from '../data/tacticsAndFsrs.js';

// ============================================================================
// 1. НАСТРОЙКИ ГЛУБИНЫ ДВИЖКА И ОЦЕНОЧНЫЕ ТАБЛИЦЫ (PST)
// ============================================================================

export const ENGINE_DEPTH_PRESETS = {
  fast: {
    id: 'fast',
    label: 'Быстрый',
    description: 'Глубина 1 + форсированные взятия (мгновенный анализ)',
    depth: 1,
    qDepth: 2,
    maxNodes: 2500,
  },
  standard: {
    id: 'standard',
    label: 'Стандарт',
    description: 'Глубина 2 + квиесценция (оптимальный баланс скорости и точности)',
    depth: 2,
    qDepth: 3,
    maxNodes: 7500,
  },
  deep: {
    id: 'deep',
    label: 'Глубокий',
    description: 'Глубина 3 + квиесценция и сортировка ходов (максимальная точность)',
    depth: 3,
    qDepth: 3,
    maxNodes: 18000,
  },
};

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Таблицы полей фигур (перспектива белых: индекс 0 = a8, индекс 63 = h1)
const PST_PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 6, 10, 10, 6, 0, -10,
  -10, 6, 6, 10, 10, 6, 6, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0,
  6, 12, 12, 12, 12, 12, 12, 6,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 6, 6, 0, 0, 0,
];

const PST_QUEEN = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_KING_MID = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const PST_KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

const PST_MAP = {
  p: PST_PAWN,
  n: PST_KNIGHT,
  b: PST_BISHOP,
  r: PST_ROOK,
  q: PST_QUEEN,
};

const MATE_SCORE = 30000;

/**
 * Статическая оценка позиции в сантипешках с точки зрения БЕЛЫХ (>0 в пользу белых).
 */
export function evaluateBoard(chess) {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
  }
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isThreefoldRepetition() ||
    chess.isInsufficientMaterial()
  ) {
    return 0;
  }

  const board = chess.board();
  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let totalNonPawnMaterial = 0;
  let whiteKingIdx = -1;
  let blackKingIdx = -1;

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const cell = board[r][c];
      if (!cell) continue;
      const idxWhite = r * 8 + c;
      const idxBlack = (7 - r) * 8 + c;
      const val = PIECE_VALUES[cell.type] || 0;

      if (cell.type !== 'p' && cell.type !== 'k') {
        totalNonPawnMaterial += val;
      }

      if (cell.type === 'k') {
        if (cell.color === 'w') whiteKingIdx = idxWhite;
        else blackKingIdx = idxBlack;
        continue;
      }

      const pst = PST_MAP[cell.type];
      if (cell.color === 'w') {
        score += val + (pst ? pst[idxWhite] : 0);
        if (cell.type === 'b') whiteBishops += 1;
      } else {
        score -= val + (pst ? pst[idxBlack] : 0);
        if (cell.type === 'b') blackBishops += 1;
      }
    }
  }

  // Оценка положения королей (миттельшпиль или эндшпиль)
  const isEndgame = totalNonPawnMaterial <= 2600;
  const kingTable = isEndgame ? PST_KING_END : PST_KING_MID;
  if (whiteKingIdx >= 0) score += kingTable[whiteKingIdx];
  if (blackKingIdx >= 0) score -= kingTable[blackKingIdx];

  // Преимущество двух слонов
  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  return score;
}

function scoreMoveForOrdering(move) {
  let s = 0;
  if (move.captured) {
    const victim = PIECE_VALUES[move.captured] || 100;
    const attacker = PIECE_VALUES[move.piece] || 100;
    s += 10000 + victim * 10 - attacker;
  }
  if (move.promotion) {
    s += 9000 + (PIECE_VALUES[move.promotion] || 0);
  }
  if (move.san && move.san.includes('+')) {
    s += 500;
  }
  if (move.san && move.san.includes('#')) {
    s += 50000;
  }
  return s;
}

function orderMoves(moves) {
  return moves.sort((a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a));
}

function quiescence(chess, alpha, beta, qDepth, state) {
  state.nodes += 1;
  const sideSign = chess.turn() === 'w' ? 1 : -1;
  const standPat = evaluateBoard(chess) * sideSign;

  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (qDepth <= 0 || state.nodes >= state.maxNodes) return alpha;

  const tacticalMoves = chess
    .moves({ verbose: true })
    .filter((m) => m.captured || m.promotion);

  if (tacticalMoves.length === 0) return alpha;
  orderMoves(tacticalMoves);

  for (const move of tacticalMoves) {
    chess.move(move);
    const score = -quiescence(chess, -beta, -alpha, qDepth - 1, state);
    chess.undo();

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
    if (state.nodes >= state.maxNodes) break;
  }

  return alpha;
}

function negamax(chess, depth, alpha, beta, ply, qDepth, state) {
  state.nodes += 1;

  if (chess.isCheckmate()) {
    return -MATE_SCORE + ply;
  }
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isThreefoldRepetition() ||
    chess.isInsufficientMaterial()
  ) {
    return 0;
  }

  if (depth <= 0 || state.nodes >= state.maxNodes) {
    return quiescence(chess, alpha, beta, qDepth, state);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) {
    return 0;
  }

  let bestScore = -Infinity;

  for (const move of moves) {
    chess.move(move);
    const score = -negamax(chess, depth - 1, -beta, -alpha, ply + 1, qDepth, state);
    chess.undo();

    if (score > bestScore) {
      bestScore = score;
    }
    if (score > alpha) {
      alpha = score;
    }
    if (alpha >= beta || state.nodes >= state.maxNodes) {
      break;
    }
  }

  return bestScore;
}

/**
 * Поиск лучшего хода для указанного FEN.
 * Возвращает оценку в сантипешках со стороны БЕЛЫХ (scoreCp) и объект лучшего хода.
 */
export function findBestMove(fen, depthMode = 'standard') {
  const preset = ENGINE_DEPTH_PRESETS[depthMode] || ENGINE_DEPTH_PRESETS.standard;
  const chess = new Chess(fen);

  if (chess.isGameOver()) {
    return {
      bestMove: null,
      secondBestScoreCp: null,
      scoreCp: evaluateBoard(chess),
      nodes: 1,
      depth: preset.depth,
    };
  }

  const sideSign = chess.turn() === 'w' ? 1 : -1;
  const moves = orderMoves(chess.moves({ verbose: true }));
  const state = { nodes: 0, maxNodes: preset.maxNodes };

  let bestMove = moves[0];
  let bestScore = -Infinity;
  let secondBestScore = -Infinity;
  let alpha = -Infinity;
  const beta = Infinity;

  for (const move of moves) {
    chess.move(move);
    const score = -negamax(
      chess,
      preset.depth - 1,
      -beta,
      -alpha,
      1,
      preset.qDepth,
      state
    );
    chess.undo();

    if (score > bestScore) {
      secondBestScore = bestScore;
      bestScore = score;
      bestMove = move;
    } else if (score > secondBestScore) {
      secondBestScore = score;
    }

    if (score > alpha) {
      alpha = score;
    }
  }

  return {
    bestMove,
    scoreCp: bestScore * sideSign,
    secondBestScoreCp:
      secondBestScore === -Infinity ? null : secondBestScore * sideSign,
    nodes: state.nodes,
    depth: preset.depth,
  };
}

/**
 * Форматирует оценку в сантипешках (со стороны белых) для UI.
 */
export function formatEval(scoreCp) {
  if (scoreCp === null || scoreCp === undefined || Number.isNaN(scoreCp)) {
    return '0.0';
  }
  if (Math.abs(scoreCp) >= MATE_SCORE - 200) {
    const pliesToMate = Math.max(0, MATE_SCORE - Math.abs(scoreCp));
    const movesToMate = Math.ceil(pliesToMate / 2);
    const sign = scoreCp > 0 ? '+' : '-';
    return movesToMate === 0 ? `${sign}#` : `${sign}M${movesToMate}`;
  }
  const pawns = scoreCp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/**
 * Метаданные классов ходов для графика и списка анализа.
 */
export const MOVE_CLASSIFICATIONS = {
  brilliant: {
    id: 'brilliant',
    label: 'Блестящий',
    symbol: '!!',
    color: '#22d3ee',
    bgClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  },
  great: {
    id: 'great',
    label: 'Отличный',
    symbol: '!',
    color: '#34d399',
    bgClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  best: {
    id: 'best',
    label: 'Лучший',
    symbol: '★',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  good: {
    id: 'good',
    label: 'Хороший',
    symbol: '',
    color: '#94a3b8',
    bgClass: 'bg-slate-800 text-slate-300 border-slate-700',
  },
  inaccuracy: {
    id: 'inaccuracy',
    label: 'Неточность',
    symbol: '?!',
    color: '#fbbf24',
    bgClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  mistake: {
    id: 'mistake',
    label: 'Ошибка',
    symbol: '?',
    color: '#fb923c',
    bgClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
  blunder: {
    id: 'blunder',
    label: 'Зевок',
    symbol: '??',
    color: '#f43f5e',
    bgClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
};

function classifyMove(
  move,
  bestMove,
  cpLoss,
  moverEvalAfter,
  secondGapCp,
  isDestinationAttacked = false
) {
  const isSameAsBest =
    bestMove && move.from === bestMove.from && move.to === bestMove.to;

  // Настоящая жертва: фигура встаёт под бой соперника при сохранении большого перевеса
  const pieceVal = PIECE_VALUES[move.piece] || 0;
  const capturedVal = move.captured ? PIECE_VALUES[move.captured] || 0 : 0;
  const isSacrificePattern =
    isDestinationAttacked && pieceVal >= 320 && pieceVal - capturedVal >= 180;

  if ((isSameAsBest || cpLoss <= 20) && isSacrificePattern && moverEvalAfter >= 150) {
    return 'brilliant';
  }
  if ((isSameAsBest || cpLoss <= 15) && secondGapCp >= 110 && moverEvalAfter >= 60) {
    return 'great';
  }
  if (isSameAsBest || cpLoss <= 20) {
    return 'best';
  }
  if (cpLoss <= 55) {
    return 'good';
  }
  if (cpLoss <= 125) {
    return 'inaccuracy';
  }
  if (cpLoss <= 260) {
    return 'mistake';
  }
  return 'blunder';
}

/**
 * Асинхронный анализ партии ход за ходом без блокировки главного потока UI.
 */
export async function analyzeGamePositions(
  pgn,
  depthMode = 'standard',
  { onProgress, shouldCancel } = {}
) {
  const loader = new Chess();
  loader.loadPgn(pgn);
  const history = loader.history({ verbose: true });
  const clocks = parseClkFromPgn(pgn);

  const replay = new Chess();
  const analysis = [];

  for (let i = 0; i < history.length; i += 1) {
    if (shouldCancel && shouldCancel()) {
      return null;
    }

    const fenBefore = replay.fen();
    const move = history[i];
    const moverSign = move.color === 'w' ? 1 : -1;

    // 1. Лучший ход и оценка ДО сделанного хода
    const preSearch = findBestMove(fenBefore, depthMode);
    const bestEvalForMover = preSearch.scoreCp * moverSign;
    const secondEvalForMover =
      preSearch.secondBestScoreCp !== null
        ? preSearch.secondBestScoreCp * moverSign
        : bestEvalForMover;
    const secondGapCp = Math.max(0, bestEvalForMover - secondEvalForMover);

    // 2. Выполняем фактический ход из партии
    replay.move(move.san);
    const fenAfter = replay.fen();

    // 3. Оценка ПОСЛЕ сделанного хода
    let postEvalWhite;
    if (replay.isCheckmate()) {
      postEvalWhite = move.color === 'w' ? MATE_SCORE : -MATE_SCORE;
    } else if (replay.isDraw()) {
      postEvalWhite = 0;
    } else if (
      preSearch.bestMove &&
      preSearch.bestMove.from === move.from &&
      preSearch.bestMove.to === move.to &&
      (preSearch.bestMove.promotion || '') === (move.promotion || '')
    ) {
      postEvalWhite = preSearch.scoreCp;
    } else {
      const postSearch = findBestMove(fenAfter, depthMode);
      postEvalWhite = postSearch.scoreCp;
    }

    const actualEvalForMover = postEvalWhite * moverSign;
    const cpLoss = Math.max(0, Math.round(bestEvalForMover - actualEvalForMover));
    const oppColor = move.color === 'w' ? 'b' : 'w';
    const isDestinationAttacked =
      typeof replay.isAttacked === 'function'
        ? replay.isAttacked(move.to, oppColor)
        : false;

    const classification = classifyMove(
      move,
      preSearch.bestMove,
      cpLoss,
      actualEvalForMover,
      secondGapCp,
      isDestinationAttacked
    );

    analysis.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color: move.color,
      san: move.san,
      from: move.from,
      to: move.to,
      fenBefore,
      fenAfter,
      clk: clocks[i] || null,
      evalCp: Math.round(postEvalWhite),
      bestMove: preSearch.bestMove
        ? {
            from: preSearch.bestMove.from,
            to: preSearch.bestMove.to,
            san: preSearch.bestMove.san,
          }
        : null,
      cpLoss,
      classification,
    });

    if (onProgress) {
      onProgress(i + 1, history.length);
    }

    // Уступаем управление браузеру, чтобы UI оставался отзывчивым
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return analysis;
}

// ============================================================================
// 2. МАТЕМАТИКА ИНТЕРВАЛЬНОГО ПОВТОРЕНИЯ FSRS v4.5
// ============================================================================

const FSRS_W = [
  0.40255, 1.18385, 3.173, 15.69105, // w0..w3: начальная стабильность для Again/Hard/Good/Easy
  7.1949, 0.5345, 1.4604, 0.0046,    // w4..w7: параметры сложности D
  1.54575, 0.1192, 1.01925,          // w8..w10: рост стабильности при успехе
  1.9395, 0.11, 0.29605, 2.2698,     // w11..w14: стабильность после забывания (lapse)
  0.2315, 2.9898,                    // w15..w16: множители Hard и Easy
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const FSRS_FACTOR = 19 / 81;
const FSRS_DECAY = -0.5;
const REQUESTED_RETENTION = 0.9;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Рассчитывает вероятность припоминания (Retrievability) в долях [0..1].
 * Для новых карточек возвращает 0 (ещё не изучена).
 */
export function calculateRetrievability(card, now = Date.now()) {
  if (!card || card.state === 'new' || !card.stability || card.stability <= 0) {
    return 0;
  }
  if (!card.lastReview) return 1;
  const elapsedDays = Math.max(0, (now - card.lastReview) / MS_PER_DAY);
  const r = Math.pow(1 + FSRS_FACTOR * (elapsedDays / card.stability), FSRS_DECAY);
  return clamp(r, 0, 1);
}

function initDifficulty(rating) {
  return clamp(FSRS_W[4] - Math.exp(FSRS_W[5] * (rating - 1)) + 1, 1, 10);
}

function nextDifficulty(d, rating) {
  const delta = -FSRS_W[6] * (rating - 3);
  const d0 = initDifficulty(4);
  const meanReverted = FSRS_W[7] * d0 + (1 - FSRS_W[7]) * (d + delta);
  return clamp(meanReverted, 1, 10);
}

function nextRecallStability(d, s, r, rating) {
  const hardPenalty = rating === 2 ? FSRS_W[15] : 1;
  const easyBonus = rating === 4 ? FSRS_W[16] : 1;
  const growth =
    1 +
    Math.exp(FSRS_W[8]) *
      (11 - d) *
      Math.pow(Math.max(0.1, s), -FSRS_W[9]) *
      (Math.exp(FSRS_W[10] * (1 - r)) - 1) *
      hardPenalty *
      easyBonus;
  return Math.max(0.1, s * growth);
}

function nextForgetStability(d, s, r) {
  const newS =
    FSRS_W[11] *
    Math.pow(d, -FSRS_W[12]) *
    (Math.pow(Math.max(0.1, s) + 1, FSRS_W[13]) - 1) *
    Math.exp(FSRS_W[14] * (1 - r));
  return clamp(newS, 0.1, Math.max(0.2, s));
}

function stabilityToIntervalDays(stability) {
  const interval =
    (stability / FSRS_FACTOR) * (Math.pow(REQUESTED_RETENTION, 1 / FSRS_DECAY) - 1);
  return Math.max(1, Math.round(interval));
}

/**
 * Обновляет состояние карточки FSRS после оценки:
 * rating: 1 (Снова / Петля наказания), 2 (Трудно), 3 (Хорошо), 4 (Легко).
 */
export function scheduleFsrsCard(card, rating, now = Date.now()) {
  const isNew = card.state === 'new' || !card.stability || card.stability <= 0;
  let stability;
  let difficulty;
  let reps = (card.reps || 0) + 1;
  let lapses = card.lapses || 0;
  let state = 'review';
  let intervalDays = 1;

  if (isNew) {
    stability = FSRS_W[clamp(rating, 1, 4) - 1];
    difficulty = initDifficulty(rating);
    if (rating === 1) {
      state = 'relearning';
      lapses += 1;
      intervalDays = 0;
    } else if (rating === 2) {
      intervalDays = 0.5;
    } else {
      intervalDays = stabilityToIntervalDays(stability);
    }
  } else {
    const r = calculateRetrievability(card, now);
    difficulty = nextDifficulty(card.difficulty || 5, rating);
    if (rating === 1) {
      stability = nextForgetStability(difficulty, card.stability, r);
      lapses += 1;
      state = 'relearning';
      intervalDays = 0;
    } else {
      stability = nextRecallStability(difficulty, card.stability, r, rating);
      state = 'review';
      intervalDays = stabilityToIntervalDays(stability);
    }
  }

  const due = rating === 1 ? now : now + intervalDays * MS_PER_DAY;

  return {
    ...card,
    stability: Number(stability.toFixed(2)),
    difficulty: Number(difficulty.toFixed(2)),
    reps,
    lapses,
    state,
    lastReview: now,
    due,
    lastIntervalDays: intervalDays,
  };
}

export function formatInterval(days) {
  if (!days || days <= 0) return 'Петля (сейчас)';
  if (days < 1) return `${Math.round(days * 24)} ч`;
  if (days === 1) return '1 день';
  if (days < 5) return `${Math.round(days)} дня`;
  if (days < 30) return `${Math.round(days)} дн.`;
  const months = (days / 30).toFixed(1);
  return `${months} мес.`;
}

export function previewIntervals(card, now = Date.now()) {
  return {
    1: formatInterval(scheduleFsrsCard(card, 1, now).lastIntervalDays),
    2: formatInterval(scheduleFsrsCard(card, 2, now).lastIntervalDays),
    3: formatInterval(scheduleFsrsCard(card, 3, now).lastIntervalDays),
    4: formatInterval(scheduleFsrsCard(card, 4, now).lastIntervalDays),
  };
}

// ============================================================================
// 3. РАННЕР АВТОТЕСТОВ НА ВСЕ 51 ВСТРОЕННУЮ ПОЗИЦИЮ
// ============================================================================

export function runAllSelfTests() {
  const startedAt = performance.now();
  const results = [];

  const record = (group, id, name, fn) => {
    try {
      const details = fn();
      results.push({ group, id, name, passed: true, details, error: null });
    } catch (err) {
      results.push({
        group,
        id,
        name,
        passed: false,
        details: null,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  // Группа 1: 5 предзагруженных партий (PGN + %clk + ECO)
  for (const game of SAMPLE_GAMES) {
    record('Партии с %clk (5)', game.id, game.title, () => {
      const chess = new Chess();
      chess.loadPgn(game.pgn);
      const history = chess.history();
      if (history.length === 0) {
        throw new Error('PGN загружен, но история ходов пуста');
      }
      const clks = parseClkFromPgn(game.pgn);
      if (clks.length !== history.length) {
        throw new Error(
          `Несовпадение %clk (${clks.length}) и полуходов (${history.length})`
        );
      }
      const eco = detectEcoOpening(history);
      if (!eco) {
        throw new Error('Дебют ECO не определился автоматически');
      }
      return `${history.length} полуходов, ${clks.length} %clk, ECO: ${eco.eco} (${ECO_DATABASE.length} в базе)`;
    });
  }

  // Группа 2: 10 дебютов (mainLine + все branches)
  for (const opening of OPENINGS) {
    record('Дебюты (10)', opening.id, `${opening.eco} ${opening.name}`, () => {
      const mainChess = new Chess();
      for (const step of opening.mainLine) {
        const res = mainChess.move(step.san);
        if (!res) throw new Error(`Нелегальный ход в mainLine: ${step.san}`);
      }
      let branchMovesCount = 0;
      for (const branch of opening.branches) {
        const bChess = new Chess();
        for (const san of branch.moves) {
          const res = bChess.move(san);
          if (!res) {
            throw new Error(
              `Нелегальный ход в ветке «${branch.name}»: ${san}`
            );
          }
          branchMovesCount += 1;
        }
      }
      return `Основная линия: ${opening.mainLine.length} полуходов, веток: ${opening.branches.length} (${branchMovesCount} полуходов)`;
    });
  }

  // Группа 3: 6 интерактивных анти-ловушек
  for (const trap of ANTI_TRAPS) {
    record('Анти-ловушки (6)', trap.id, trap.name, () => {
      const setupChess = new Chess();
      for (const san of trap.setupMoves) {
        const res = setupChess.move(san);
        if (!res) throw new Error(`Нелегальный ход предыстории: ${san}`);
      }
      const generatedPrefix = setupChess.fen().split(' ').slice(0, 4).join(' ');
      const expectedPrefix = trap.setupFen.split(' ').slice(0, 4).join(' ');
      if (generatedPrefix !== expectedPrefix) {
        throw new Error(
          `setupFen не совпадает с setupMoves (${generatedPrefix} !== ${expectedPrefix})`
        );
      }
      const verifyChess = new Chess(trap.setupFen);
      if (verifyChess.turn() !== trap.playerSide) {
        throw new Error(
          `Очередь хода ${verifyChess.turn()} не совпадает с playerSide ${trap.playerSide}`
        );
      }
      let checkedSteps = 0;
      for (const step of trap.steps) {
        const uRes = verifyChess.move(step.userMove);
        if (!uRes) throw new Error(`Нелегальный ход опровержения: ${step.userMove}`);
        checkedSteps += 1;
        if (step.replyMove) {
          const rRes = verifyChess.move(step.replyMove);
          if (!rRes) throw new Error(`Нелегальный ответ соперника: ${step.replyMove}`);
          checkedSteps += 1;
        }
      }
      return `FEN валиден, проверено ${checkedSteps} полуходов опровержения`;
    });
  }

  // Группа 4: 6 стартовых карточек FSRS
  for (const card of INITIAL_FSRS_CARDS) {
    record('Карточки FSRS (6)', card.id, card.title, () => {
      const chess = new Chess(card.fen);
      if (chess.turn() !== card.side) {
        throw new Error(
          `Очередь хода FEN (${chess.turn()}) не совпадает с side (${card.side})`
        );
      }
      for (const san of card.solution) {
        const res = chess.move(san);
        if (!res) throw new Error(`Нелегальный ход решения FSRS: ${san}`);
      }
      const lastSan = card.solution[card.solution.length - 1];
      if (lastSan.endsWith('#') && !chess.isCheckmate()) {
        throw new Error(`Последний ход ${lastSan} помечен как мат, но мата нет`);
      }
      return `FEN валиден, решение (${card.solution.join(' ')}) подтверждено`;
    });
  }

  // Группа 5: 24 задачи тактики
  for (const puzzle of TACTICS_PUZZLES) {
    record(
      'Тактика (24)',
      puzzle.id,
      `[${puzzle.rating}] ${puzzle.title}`,
      () => {
        const chess = new Chess(puzzle.fen);
        if (chess.turn() !== puzzle.side) {
          throw new Error(
            `Очередь хода FEN (${chess.turn()}) не совпадает с side (${puzzle.side})`
          );
        }
        for (const san of puzzle.solution) {
          const res = chess.move(san);
          if (!res) throw new Error(`Нелегальный ход решения: ${san}`);
        }
        const lastSan = puzzle.solution[puzzle.solution.length - 1];
        if (lastSan.endsWith('#') && !chess.isCheckmate()) {
          throw new Error(
            `Последний ход ${lastSan} помечен как мат, но позиция не матовая`
          );
        }
        return `FEN валиден, решение (${puzzle.solution.join(' ')}) подтверждено`;
      }
    );
  }

  const durationMs = Math.round(performance.now() - startedAt);
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;

  const summaryByGroup = {};
  for (const r of results) {
    if (!summaryByGroup[r.group]) {
      summaryByGroup[r.group] = { total: 0, passed: 0, failed: 0 };
    }
    summaryByGroup[r.group].total += 1;
    if (r.passed) summaryByGroup[r.group].passed += 1;
    else summaryByGroup[r.group].failed += 1;
  }

  return {
    total: results.length,
    passed,
    failed,
    durationMs,
    summaryByGroup,
    results,
  };
}