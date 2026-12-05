import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import {
  Crosshair,
  Globe,
  Repeat,
  Zap,
  Heart,
  Flame,
  Clock,
  Lightbulb,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Play,
  RefreshCw,
  ChevronRight,
  Eye,
} from 'lucide-react';
import ChessBoard from './ChessBoard.jsx';
import { TACTICS_PUZZLES } from '../data/tacticsAndFsrs.js';

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function uciToMoveObj(uci) {
  if (!uci || uci.length < 4) return null;
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
  };
}

/**
 * Устойчиво разбирает ответ публичного API Lichess /api/puzzle/daily.
 * Проверяет легальность первого хода решения UCI, чтобы точно определить стартовый FEN.
 */
function parseLichessDailyPayload(data) {
  const pgnStr = data?.game?.pgn || '';
  const initialPly = Number(data?.puzzle?.initialPly ?? 0);
  const uciSolution = data?.puzzle?.solution || [];
  if (!pgnStr || uciSolution.length === 0) {
    throw new Error('Неполный ответ Lichess API');
  }

  const tokens = pgnStr.trim().split(/\s+/).filter(Boolean);
  const firstUci = uciToMoveObj(uciSolution[0]);

  const tryPlyCount = (count) => {
    const c = new Chess();
    let lm = null;
    for (let i = 0; i < Math.min(count, tokens.length); i += 1) {
      const mv = c.move(tokens[i]);
      if (!mv) return null;
      lm = { from: mv.from, to: mv.to };
    }
    const probe = new Chess(c.fen());
    try {
      const test = probe.move(firstUci);
      if (test) {
        return { fen: c.fen(), lastMove: lm, side: c.turn() };
      }
    } catch {
      return null;
    }
    return null;
  };

  const candidates = [initialPly + 1, initialPly, tokens.length];
  let matched = null;
  for (const cnt of candidates) {
    matched = tryPlyCount(cnt);
    if (matched) break;
  }
  if (!matched) {
    throw new Error('Не удалось синхронизировать позицию с решением Lichess');
  }

  // Переводим UCI-решение в SAN для унифицированной проверки и отображения
  const conv = new Chess(matched.fen);
  const sanSolution = [];
  for (const uci of uciSolution) {
    const mv = conv.move(uciToMoveObj(uci));
    if (!mv) throw new Error(`Нелегальный ход в решении Lichess: ${uci}`);
    sanSolution.push(mv.san);
  }

  return {
    id: data.puzzle.id,
    rating: data.puzzle.rating || 1500,
    themes: data.puzzle.themes || [],
    fen: matched.fen,
    lastMove: matched.lastMove,
    side: matched.side,
    solution: sanSolution,
    source: 'lichess',
  };
}

export default function TacticsModule({
  solvedTactics = [],
  tacticsRating = 1200,
  woodpeckerHistory = [],
  sprintBestScore = 0,
  onSolveTactic,
  onCompleteWoodpecker,
  onFinishSprint,
}) {
  const [mode, setMode] = useState('puzzles'); // 'puzzles' | 'daily' | 'woodpecker' | 'sprint'

  // =========================================================================
  // РЕЖИМ 1: 24 ВЕРИФИЦИРОВАННЫЕ ЗАДАЧИ ТАКТИКИ
  // =========================================================================
  const [ratingFilter, setRatingFilter] = useState('all'); // 'all' | 'easy' | 'medium' | 'hard'
  const [selectedPuzzleId, setSelectedPuzzleId] = useState(TACTICS_PUZZLES[0].id);
  const [pFen, setPFen] = useState(TACTICS_PUZZLES[0].fen);
  const [pStep, setPStep] = useState(0);
  const [pLastMove, setPLastMove] = useState(null);
  const [pShowHint, setPShowHint] = useState(false);
  const [pMistake, setPMistake] = useState(false);
  const [pSolved, setPSolved] = useState(false);
  const [pReplying, setPReplying] = useState(false);
  const [pFeedback, setPFeedback] = useState({
    type: 'info',
    text: 'Найдите сильнейший тактический удар на доске!',
  });

  const filteredPuzzles = useMemo(() => {
    if (ratingFilter === 'easy') return TACTICS_PUZZLES.filter((p) => p.rating <= 1200);
    if (ratingFilter === 'medium')
      return TACTICS_PUZZLES.filter((p) => p.rating > 1200 && p.rating <= 1550);
    if (ratingFilter === 'hard') return TACTICS_PUZZLES.filter((p) => p.rating > 1550);
    return TACTICS_PUZZLES;
  }, [ratingFilter]);

  const activePuzzle = useMemo(
    () => TACTICS_PUZZLES.find((p) => p.id === selectedPuzzleId) || TACTICS_PUZZLES[0],
    [selectedPuzzleId]
  );

  const loadStandardPuzzle = useCallback((puzzle) => {
    setSelectedPuzzleId(puzzle.id);
    setPFen(puzzle.fen);
    setPStep(0);
    setPLastMove(null);
    setPShowHint(false);
    setPMistake(false);
    setPSolved(false);
    setPReplying(false);
    setPFeedback({
      type: 'info',
      text: `Ход ${puzzle.side === 'w' ? 'белых' : 'чёрных'}. Тема: ${puzzle.theme}.`,
    });
  }, []);

  const pHintArrows = useMemo(() => {
    if (!pShowHint || pSolved) return [];
    const expected = activePuzzle.solution[pStep];
    if (!expected) return [];
    const probe = new Chess(pFen);
    try {
      const mv = probe.move(expected);
      if (mv) return [{ from: mv.from, to: mv.to, color: 'amber' }];
    } catch {
      return [];
    }
    return [];
  }, [pShowHint, pSolved, activePuzzle, pStep, pFen]);

  const handleStandardMove = ({ from, to, promotion, san }) => {
    if (pSolved || pReplying) return;
    const expected = activePuzzle.solution[pStep];
    if (!expected) return;

    if (san.replace(/[+#]/g, '') !== expected.replace(/[+#]/g, '')) {
      setPMistake(true);
      setPFeedback({
        type: 'error',
        text: `Ход ${san} не ведёт к цели. Попробуйте другой вариант или возьмите подсказку.`,
      });
      return;
    }

    const c = new Chess(pFen);
    const mv = c.move({ from, to, promotion: promotion || 'q' });
    const nextFen = c.fen();
    setPFen(nextFen);
    setPLastMove({ from: mv.from, to: mv.to });
    setPShowHint(false);

    const nextIdx = pStep + 1;
    if (nextIdx >= activePuzzle.solution.length) {
      setPStep(nextIdx);
      setPSolved(true);
      setPFeedback({
        type: 'success',
        text: `Задача решена! ${activePuzzle.explanation}`,
      });
      if (onSolveTactic) {
        const delta = pMistake ? 4 : Math.max(8, Math.round((activePuzzle.rating - tacticsRating) / 30) + 12);
        onSolveTactic(activePuzzle.id, !pMistake, delta);
      }
      return;
    }

    setPReplying(true);
    setPFeedback({ type: 'success', text: `Верно (${san})! Продолжайте атаку...` });
    setTimeout(() => {
      const replyChess = new Chess(nextFen);
      const rMv = replyChess.move(activePuzzle.solution[nextIdx]);
      if (rMv) {
        setPFen(replyChess.fen());
        setPLastMove({ from: rMv.from, to: rMv.to });
      }
      setPStep(nextIdx + 1);
      setPReplying(false);
    }, 420);
  };

  const revealStandardSolution = () => {
    const c = new Chess(activePuzzle.fen);
    let lm = null;
    for (const san of activePuzzle.solution) {
      const mv = c.move(san);
      if (mv) lm = { from: mv.from, to: mv.to };
    }
    setPFen(c.fen());
    setPLastMove(lm);
    setPStep(activePuzzle.solution.length);
    setPSolved(true);
    setPMistake(true);
    setPFeedback({
      type: 'info',
      text: `Решение: ${activePuzzle.solution.join(' ')} — ${activePuzzle.explanation}`,
    });
  };

  const goToNextStandardPuzzle = () => {
    const idx = filteredPuzzles.findIndex((p) => p.id === activePuzzle.id);
    const next = filteredPuzzles[(idx + 1) % filteredPuzzles.length];
    if (next) loadStandardPuzzle(next);
  };

  // =========================================================================
  // РЕЖИМ 2: ЗАДАЧА ДНЯ LICHESS (API + ФОЛЛБЭК)
  // =========================================================================
  const [dailyStatus, setDailyStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'fallback'
  const [dailyPuzzle, setDailyPuzzle] = useState(null);
  const [dFen, setDFen] = useState(new Chess().fen());
  const [dStep, setDStep] = useState(0);
  const [dLastMove, setDLastMove] = useState(null);
  const [dShowHint, setDShowHint] = useState(false);
  const [dSolved, setDSolved] = useState(false);
  const [dReplying, setDReplying] = useState(false);
  const [dFeedback, setDFeedback] = useState({ type: 'info', text: '' });

  const loadDailyPuzzle = useCallback(async () => {
    setDailyStatus('loading');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch('https://lichess.org/api/puzzle/daily', {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      const parsed = parseLichessDailyPayload(json);
      setDailyPuzzle(parsed);
      setDFen(parsed.fen);
      setDStep(0);
      setDLastMove(parsed.lastMove);
      setDShowHint(false);
      setDSolved(false);
      setDReplying(false);
      setDailyStatus('ready');
      setDFeedback({
        type: 'info',
        text: `Задача дня Lichess #${parsed.id} (${parsed.rating} Elo). Ход ${
          parsed.side === 'w' ? 'белых' : 'чёрных'
        }!`,
      });
    } catch {
      clearTimeout(timer);
      // Детерминированный фоллбэк по дню месяца, если Lichess API недоступен
      const dayIdx = new Date().getDate() % TACTICS_PUZZLES.length;
      const fallback = TACTICS_PUZZLES[dayIdx];
      setDailyPuzzle({
        id: fallback.id,
        rating: fallback.rating,
        themes: [fallback.theme],
        fen: fallback.fen,
        lastMove: null,
        side: fallback.side,
        solution: fallback.solution,
        source: 'fallback',
        explanation: fallback.explanation,
      });
      setDFen(fallback.fen);
      setDStep(0);
      setDLastMove(null);
      setDShowHint(false);
      setDSolved(false);
      setDReplying(false);
      setDailyStatus('fallback');
      setDFeedback({
        type: 'info',
        text: `Lichess API временно недоступен — загружена автономная задача дня («${fallback.title}», ${fallback.rating} Elo).`,
      });
    }
  }, []);

  useEffect(() => {
    if (mode === 'daily' && dailyStatus === 'idle') {
      loadDailyPuzzle();
    }
  }, [mode, dailyStatus, loadDailyPuzzle]);

  const dHintArrows = useMemo(() => {
    if (!dShowHint || !dailyPuzzle || dSolved) return [];
    const expected = dailyPuzzle.solution[dStep];
    if (!expected) return [];
    const probe = new Chess(dFen);
    try {
      const mv = probe.move(expected);
      if (mv) return [{ from: mv.from, to: mv.to, color: 'amber' }];
    } catch {
      return [];
    }
    return [];
  }, [dShowHint, dailyPuzzle, dSolved, dStep, dFen]);

  const handleDailyMove = ({ from, to, promotion, san }) => {
    if (!dailyPuzzle || dSolved || dReplying) return;
    const expected = dailyPuzzle.solution[dStep];
    if (!expected) return;

    if (san.replace(/[+#]/g, '') !== expected.replace(/[+#]/g, '')) {
      setDFeedback({
        type: 'error',
        text: `Ход ${san} не подходит. Поищите более форсированное продолжение!`,
      });
      return;
    }

    const c = new Chess(dFen);
    const mv = c.move({ from, to, promotion: promotion || 'q' });
    const nextFen = c.fen();
    setDFen(nextFen);
    setDLastMove({ from: mv.from, to: mv.to });
    setDShowHint(false);

    const nextIdx = dStep + 1;
    if (nextIdx >= dailyPuzzle.solution.length) {
      setDStep(nextIdx);
      setDSolved(true);
      setDFeedback({
        type: 'success',
        text: `Отлично! Задача дня решена полностью (${dailyPuzzle.solution.join(' ')})!`,
      });
      return;
    }

    setDReplying(true);
    setDFeedback({ type: 'success', text: `Верный ход ${san}! Соперник отвечает...` });
    setTimeout(() => {
      const replyChess = new Chess(nextFen);
      const rMv = replyChess.move(dailyPuzzle.solution[nextIdx]);
      if (rMv) {
        setDFen(replyChess.fen());
        setDLastMove({ from: rMv.from, to: rMv.to });
      }
      setDStep(nextIdx + 1);
      setDReplying(false);
    }, 450);
  };

  // =========================================================================
  // РЕЖИМ 3: МЕТОД ВУДПЕКЕРА (СЕТЫ 12 И 20 ЗАДАЧ, ЦИКЛЫ, ТОЧНОСТЬ, ВРЕМЯ)
  // =========================================================================
  const [wpSetSize, setWpSetSize] = useState(12); // 12 | 20
  const [wpActive, setWpActive] = useState(false);
  const [wpFinished, setWpFinished] = useState(false);
  const [wpIndex, setWpIndex] = useState(0);
  const [wpCorrectCount, setWpCorrectCount] = useState(0);
  const [wpHadMistakeOnCurrent, setWpHadMistakeOnCurrent] = useState(false);
  const [wpElapsedSec, setWpElapsedSec] = useState(0);
  const [wpFen, setWpFen] = useState(TACTICS_PUZZLES[0].fen);
  const [wpStep, setWpStep] = useState(0);
  const [wpLastMove, setWpLastMove] = useState(null);
  const [wpReplying, setWpReplying] = useState(false);
  const [wpFeedback, setWpFeedback] = useState({ type: 'info', text: '' });

  const wpPuzzles = useMemo(
    () => TACTICS_PUZZLES.slice(0, wpSetSize),
    [wpSetSize]
  );

  const wpCurrentCycleNumber = useMemo(() => {
    const sameSizeCycles = woodpeckerHistory.filter((h) => h.setSize === wpSetSize);
    return sameSizeCycles.length + 1;
  }, [woodpeckerHistory, wpSetSize]);

  // Таймер Вудпекера
  useEffect(() => {
    if (!wpActive || wpFinished || mode !== 'woodpecker') return undefined;
    const id = setInterval(() => setWpElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [wpActive, wpFinished, mode]);

  const startWoodpeckerCycle = (size = wpSetSize) => {
    const first = TACTICS_PUZZLES[0];
    setWpSetSize(size);
    setWpActive(true);
    setWpFinished(false);
    setWpIndex(0);
    setWpCorrectCount(0);
    setWpHadMistakeOnCurrent(false);
    setWpElapsedSec(0);
    setWpFen(first.fen);
    setWpStep(0);
    setWpLastMove(null);
    setWpReplying(false);
    setWpFeedback({
      type: 'info',
      text: `Цикл начался! Задача 1 из ${size}. Ход ${
        first.side === 'w' ? 'белых' : 'чёрных'
      }.`,
    });
  };

  const advanceWoodpecker = (nextIndex, updatedCorrect) => {
    if (nextIndex >= wpPuzzles.length) {
      setWpFinished(true);
      setWpActive(false);
      const accuracy = Math.round((updatedCorrect / wpPuzzles.length) * 100);
      if (onCompleteWoodpecker) {
        onCompleteWoodpecker({
          cycle: wpCurrentCycleNumber,
          setSize: wpSetSize,
          correct: updatedCorrect,
          total: wpPuzzles.length,
          accuracy,
          durationSec: wpElapsedSec,
          date: new Date().toLocaleDateString('ru-RU'),
        });
      }
      return;
    }
    const nextPuzzle = wpPuzzles[nextIndex];
    setWpIndex(nextIndex);
    setWpFen(nextPuzzle.fen);
    setWpStep(0);
    setWpLastMove(null);
    setWpHadMistakeOnCurrent(false);
    setWpReplying(false);
    setWpFeedback({
      type: 'info',
      text: `Задача ${nextIndex + 1} из ${wpPuzzles.length} (${nextPuzzle.rating} Elo). Ход ${
        nextPuzzle.side === 'w' ? 'белых' : 'чёрных'
      }.`,
    });
  };

  const handleWoodpeckerMove = ({ from, to, promotion, san }) => {
    if (!wpActive || wpFinished || wpReplying) return;
    const curPuzzle = wpPuzzles[wpIndex];
    if (!curPuzzle) return;
    const expected = curPuzzle.solution[wpStep];

    if (san.replace(/[+#]/g, '') !== expected.replace(/[+#]/g, '')) {
      setWpHadMistakeOnCurrent(true);
      setWpFeedback({
        type: 'error',
        text: `Неточно (${san}). Попробуйте снова — задача засчитается с пометкой ошибки.`,
      });
      return;
    }

    const c = new Chess(wpFen);
    const mv = c.move({ from, to, promotion: promotion || 'q' });
    const nextFen = c.fen();
    setWpFen(nextFen);
    setWpLastMove({ from: mv.from, to: mv.to });

    const nextStep = wpStep + 1;
    if (nextStep >= curPuzzle.solution.length) {
      const gained = wpHadMistakeOnCurrent ? 0 : 1;
      const newCorrect = wpCorrectCount + gained;
      setWpCorrectCount(newCorrect);
      setWpReplying(true);
      setWpFeedback({
        type: 'success',
        text: wpHadMistakeOnCurrent
          ? 'Решено (со 2+ попытки). Переходим к следующей задаче...'
          : 'Чисто решено! Переходим к следующей задаче...',
      });
      setTimeout(() => {
        advanceWoodpecker(wpIndex + 1, newCorrect);
      }, 500);
      return;
    }

    setWpReplying(true);
    setTimeout(() => {
      const replyChess = new Chess(nextFen);
      const rMv = replyChess.move(curPuzzle.solution[nextStep]);
      if (rMv) {
        setWpFen(replyChess.fen());
        setWpLastMove({ from: rMv.from, to: rMv.to });
      }
      setWpStep(nextStep + 1);
      setWpReplying(false);
    }, 340);
  };

  // =========================================================================
  // РЕЖИМ 4: СПРИНТ НА 3 МИНУТЫ (180 СЕК, 3 ЖИЗНИ, СЕРИЯ)
  // =========================================================================
  const [sprintRunning, setSprintRunning] = useState(false);
  const [sprintOver, setSprintOver] = useState(false);
  const [sprintTimeLeft, setSprintTimeLeft] = useState(180);
  const [sprintLives, setSprintLives] = useState(3);
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintStreak, setSprintStreak] = useState(0);
  const [sprintBestStreak, setSprintBestStreak] = useState(0);
  const [sprintQueue, setSprintQueue] = useState(TACTICS_PUZZLES);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [sFen, setSFen] = useState(TACTICS_PUZZLES[0].fen);
  const [sStep, setSStep] = useState(0);
  const [sLastMove, setSLastMove] = useState(null);
  const [sReplying, setSReplying] = useState(false);
  const [sLog, setSLog] = useState([]); // [{ id, ok }]

  const sprintScoreRef = useRef(0);
  useEffect(() => {
    sprintScoreRef.current = sprintScore;
  }, [sprintScore]);

  const finishSprintRun = useCallback(
    (finalScore) => {
      setSprintRunning(false);
      setSprintOver(true);
      if (onFinishSprint) {
        onFinishSprint(finalScore);
      }
    },
    [onFinishSprint]
  );

  // Обратный отсчёт 3 минут (без пересоздания интервала каждую секунду)
  useEffect(() => {
    if (!sprintRunning || sprintOver) return undefined;
    const id = setInterval(() => {
      setSprintTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [sprintRunning, sprintOver]);

  // Корректное завершение спринта при достижении 0:00
  useEffect(() => {
    if (sprintRunning && !sprintOver && sprintTimeLeft === 0) {
      finishSprintRun(sprintScoreRef.current);
    }
  }, [sprintRunning, sprintOver, sprintTimeLeft, finishSprintRun]);

  const startSprint = () => {
    // Задачи от простых к сложным
    const ordered = [...TACTICS_PUZZLES].sort((a, b) => a.rating - b.rating);
    setSprintQueue(ordered);
    setSprintIdx(0);
    setSprintTimeLeft(180);
    setSprintLives(3);
    setSprintScore(0);
    setSprintStreak(0);
    setSprintBestStreak(0);
    setSLog([]);
    setSFen(ordered[0].fen);
    setSStep(0);
    setSLastMove(null);
    setSReplying(false);
    setSprintOver(false);
    setSprintRunning(true);
  };

  const loadNextSprintPuzzle = (nextIndex) => {
    const wrapped = nextIndex % sprintQueue.length;
    const p = sprintQueue[wrapped];
    setSprintIdx(wrapped);
    setSFen(p.fen);
    setSStep(0);
    setSLastMove(null);
    setSReplying(false);
  };

  const handleSprintMove = ({ from, to, promotion, san }) => {
    if (!sprintRunning || sprintOver || sReplying) return;
    const cur = sprintQueue[sprintIdx];
    if (!cur) return;
    const expected = cur.solution[sStep];

    if (san.replace(/[+#]/g, '') !== expected.replace(/[+#]/g, '')) {
      // Ошибка в спринте: -1 жизнь, сброс серии, сразу следующая задача!
      const remaining = sprintLives - 1;
      setSprintLives(remaining);
      setSprintStreak(0);
      setSLog((prev) => [...prev, { id: cur.id, rating: cur.rating, ok: false }]);
      if (remaining <= 0) {
        finishSprintRun(sprintScore);
      } else {
        setSReplying(true);
        setTimeout(() => loadNextSprintPuzzle(sprintIdx + 1), 360);
      }
      return;
    }

    const c = new Chess(sFen);
    const mv = c.move({ from, to, promotion: promotion || 'q' });
    const nextFen = c.fen();
    setSFen(nextFen);
    setSLastMove({ from: mv.from, to: mv.to });

    const nextStep = sStep + 1;
    if (nextStep >= cur.solution.length) {
      const nextScore = sprintScore + 1;
      const nextStreak = sprintStreak + 1;
      setSprintScore(nextScore);
      setSprintStreak(nextStreak);
      setSprintBestStreak((b) => Math.max(b, nextStreak));
      setSLog((prev) => [...prev, { id: cur.id, rating: cur.rating, ok: true }]);
      setSReplying(true);
      setTimeout(() => loadNextSprintPuzzle(sprintIdx + 1), 320);
      return;
    }

    setSReplying(true);
    setTimeout(() => {
      const rc = new Chess(nextFen);
      const rMv = rc.move(cur.solution[nextStep]);
      if (rMv) {
        setSFen(rc.fen());
        setSLastMove({ from: rMv.from, to: rMv.to });
      }
      setSStep(nextStep + 1);
      setSReplying(false);
    }, 260);
  };

  const wpCurrentPuzzle = wpPuzzles[wpIndex] || TACTICS_PUZZLES[0];
  const sprintCurrentPuzzle = sprintQueue[sprintIdx] || TACTICS_PUZZLES[0];

  return (
    <div className="space-y-4">
      {/* Переключатель 4 режимов тактики */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'puzzles', label: `Задачи (${solvedTactics.length}/24)`, icon: Crosshair },
            { id: 'daily', label: 'Задача дня Lichess', icon: Globe },
            { id: 'woodpecker', label: 'Метод Вудпекера', icon: Repeat },
            { id: 'sprint', label: 'Спринт 3 мин', icon: Zap },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 px-2 text-xs">
          <span className="text-slate-400">
            Рейтинг тактики:{' '}
            <strong className="font-mono text-emerald-400">{tacticsRating}</strong>
          </span>
          <span className="text-slate-400">
            Рекорд спринта:{' '}
            <strong className="font-mono text-amber-300">{sprintBestScore}</strong>
          </span>
        </div>
      </div>

      {/* =================================================================== */}
      {/* РЕЖИМ 1: 24 ВЕРИФИЦИРОВАННЫЕ ЗАДАЧИ                                 */}
      {/* =================================================================== */}
      {mode === 'puzzles' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-6">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-bold text-white">{activePuzzle.title}</p>
                <p className="text-xs text-slate-400">{activePuzzle.theme}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
                  {activePuzzle.rating} Elo
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    activePuzzle.side === 'w'
                      ? 'bg-slate-100 text-slate-900'
                      : 'bg-slate-800 text-slate-200 border border-slate-600'
                  }`}
                >
                  {activePuzzle.side === 'w' ? 'Ход белых' : 'Ход чёрных'}
                </span>
              </div>
            </div>

            <ChessBoard
              fen={pFen}
              orientation={activePuzzle.side}
              interactive={!pSolved && !pReplying}
              allowedColor={activePuzzle.side}
              lastMove={pLastMove}
              arrows={pHintArrows}
              onMove={handleStandardMove}
              sizeClass="max-w-[520px]"
            />

            <div
              className={`rounded-xl border p-3.5 text-xs ${
                pFeedback.type === 'error'
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
                  : pFeedback.type === 'success'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                  : 'border-slate-800 bg-slate-900/80 text-slate-200'
              }`}
            >
              {pFeedback.text}
            </div>

            {pShowHint && !pSolved && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                <strong className="text-amber-300">Подсказка:</strong>{' '}
                {activePuzzle.hint}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {!pSolved && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPShowHint(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                    >
                      <Lightbulb className="h-4 w-4" />
                      Подсказка
                    </button>
                    <button
                      type="button"
                      onClick={revealStandardSolution}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      <Eye className="h-4 w-4" />
                      Решение
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => loadStandardPuzzle(activePuzzle)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  Заново
                </button>
              </div>

              <button
                type="button"
                onClick={goToNextStandardPuzzle}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Следующая задача
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Правая колонка: каталог 24 задач с фильтром */}
          <div className="space-y-3 xl:col-span-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  Банк тактики (850–1850 Elo)
                </h3>
                <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
                  {[
                    { id: 'all', label: 'Все (24)' },
                    { id: 'easy', label: '850–1200' },
                    { id: 'medium', label: '1200–1550' },
                    { id: 'hard', label: '1550–1850' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRatingFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        ratingFilter === f.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid max-h-[540px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredPuzzles.map((puzzle, idx) => {
                  const active = puzzle.id === activePuzzle.id;
                  const solved = solvedTactics.includes(puzzle.id);
                  return (
                    <button
                      key={puzzle.id}
                      type="button"
                      onClick={() => loadStandardPuzzle(puzzle)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-emerald-500/60 bg-emerald-500/15'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-amber-300">
                          #{idx + 1} • {puzzle.rating}
                        </span>
                        {solved ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <span className="text-[10px] text-slate-500">
                            {puzzle.side === 'w' ? 'Белые' : 'Чёрные'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs font-bold text-white">
                        {puzzle.title}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {puzzle.theme}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* РЕЖИМ 2: ЗАДАЧА ДНЯ LICHESS                                         */}
      {/* =================================================================== */}
      {mode === 'daily' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-6">
            {dailyStatus === 'loading' ? (
              <div className="flex aspect-square max-w-[520px] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/70">
                <RefreshCw className="mb-3 h-8 w-8 animate-spin text-emerald-400" />
                <p className="text-sm font-semibold text-slate-300">
                  Загружаем Задачу дня с Lichess API...
                </p>
              </div>
            ) : (
              <ChessBoard
                fen={dFen}
                orientation={dailyPuzzle?.side || 'w'}
                interactive={!dSolved && !dReplying}
                allowedColor={dailyPuzzle?.side || 'w'}
                lastMove={dLastMove}
                arrows={dHintArrows}
                onMove={handleDailyMove}
                sizeClass="max-w-[520px]"
              />
            )}
          </div>

          <div className="space-y-4 xl:col-span-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      dailyPuzzle?.source === 'lichess'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {dailyPuzzle?.source === 'lichess'
                      ? 'Lichess Daily API (Онлайн)'
                      : 'Автономная задача дня (Фоллбэк)'}
                  </span>
                  <h2 className="mt-2 text-lg font-extrabold text-white">
                    Задача дня {dailyPuzzle ? `#${dailyPuzzle.id}` : ''}
                  </h2>
                </div>
                {dailyPuzzle && (
                  <span className="rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-1.5 font-mono text-sm font-bold text-amber-300">
                    {dailyPuzzle.rating} Elo
                  </span>
                )}
              </div>

              {dailyPuzzle?.themes?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {dailyPuzzle.themes.map((th) => (
                    <span
                      key={th}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300"
                    >
                      #{th}
                    </span>
                  ))}
                </div>
              )}

              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  dFeedback.type === 'error'
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
                    : dFeedback.type === 'success'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                    : 'border-slate-800 bg-slate-950/70 text-slate-200'
                }`}
              >
                {dFeedback.text || 'Загрузка задачи...'}
              </div>

              <div className="flex flex-wrap gap-2">
                {!dSolved && dailyPuzzle && (
                  <button
                    type="button"
                    onClick={() => setDShowHint(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                  >
                    <Lightbulb className="h-4 w-4" />
                    Подсказка (стрелка)
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadDailyPuzzle}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  Обновить с Lichess
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* РЕЖИМ 3: МЕТОД ВУДПЕКЕРА (СЕТЫ 12 / 20 ЗАДАЧ)                       */}
      {/* =================================================================== */}
      {mode === 'woodpecker' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-6">
            {!wpActive && !wpFinished ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
                <div>
                  <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    Методика Акселя Смита и Ханса Тикканена
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold text-white">
                    Метод Вудпекера
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Прорешивайте один и тот же набор тактических задач циклами, каждый раз сокращая время и доводя распознавание паттернов до автоматизма.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[12, 20].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setWpSetSize(size)}
                      className={`rounded-xl border p-4 text-left transition ${
                        wpSetSize === size
                          ? 'border-emerald-500 bg-emerald-500/15'
                          : 'border-slate-700 bg-slate-950/60 hover:border-slate-600'
                      }`}
                    >
                      <p className="text-lg font-extrabold text-white">
                        Сет из {size} задач
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {size === 12
                          ? 'Интенсивный сет (850–1320 Elo)'
                          : 'Расширенный сет (850–1680 Elo)'}
                      </p>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => startWoodpeckerCycle(wpSetSize)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4" />
                  Начать Цикл #{wpCurrentCycleNumber} ({wpSetSize} задач)
                </button>
              </div>
            ) : wpFinished ? (
              <div className="rounded-2xl border border-emerald-500/40 bg-slate-900/85 p-6 text-center space-y-4">
                <Trophy className="mx-auto h-12 w-12 text-amber-400" />
                <h2 className="text-xl font-extrabold text-white">
                  Цикл Вудпекера завершён!
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-[11px] text-slate-400">Точность</p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-emerald-400">
                      {Math.round((wpCorrectCount / wpSetSize) * 100)}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-[11px] text-slate-400">Чисто решено</p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-white">
                      {wpCorrectCount}/{wpSetSize}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-[11px] text-slate-400">Время</p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-amber-300">
                      {formatClock(wpElapsedSec)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => startWoodpeckerCycle(wpSetSize)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Repeat className="h-4 w-4" />
                    Следующий цикл ({wpSetSize} задач)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWpFinished(false);
                      setWpActive(false);
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200"
                  >
                    Сменить сет
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5 text-xs">
                  <span className="font-bold text-white">
                    Цикл #{wpCurrentCycleNumber} • Задача {wpIndex + 1} / {wpSetSize}
                  </span>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-emerald-400">
                      Чисто: {wpCorrectCount}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Clock className="h-3.5 w-3.5" />
                      {formatClock(wpElapsedSec)}
                    </span>
                  </div>
                </div>

                <ChessBoard
                  fen={wpFen}
                  orientation={wpCurrentPuzzle.side}
                  interactive={!wpReplying}
                  allowedColor={wpCurrentPuzzle.side}
                  lastMove={wpLastMove}
                  onMove={handleWoodpeckerMove}
                  sizeClass="max-w-[500px]"
                />

                <div
                  className={`rounded-xl border p-3 text-xs ${
                    wpFeedback.type === 'error'
                      ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
                      : wpFeedback.type === 'success'
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                      : 'border-slate-800 bg-slate-900/80 text-slate-200'
                  }`}
                >
                  {wpFeedback.text}
                </div>
              </>
            )}
          </div>

          {/* История циклов Вудпекера */}
          <div className="xl:col-span-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  История циклов Вудпекера
                </h3>
                <span className="text-xs text-slate-400">
                  Всего циклов: {woodpeckerHistory.length}
                </span>
              </div>

              {woodpeckerHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                  Завершённых циклов пока нет. Пройдите первый сет из 12 или 20 задач, чтобы начать трекинг ускорения!
                </div>
              ) : (
                <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                  {[...woodpeckerHistory].reverse().map((rec, idx) => (
                    <div
                      key={`${rec.date}-${idx}`}
                      className="grid grid-cols-4 items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">Цикл #{rec.cycle}</p>
                        <p className="text-[10px] text-slate-500">
                          Сет {rec.setSize} • {rec.date}
                        </p>
                      </div>
                      <div className="text-center">
                        <span className="font-mono font-bold text-emerald-400">
                          {rec.accuracy}%
                        </span>
                        <p className="text-[10px] text-slate-500">точность</p>
                      </div>
                      <div className="text-center">
                        <span className="font-mono font-bold text-slate-200">
                          {rec.correct}/{rec.total}
                        </span>
                        <p className="text-[10px] text-slate-500">чисто</p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-amber-300">
                          {formatClock(rec.durationSec)}
                        </span>
                        <p className="text-[10px] text-slate-500">время</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* РЕЖИМ 4: СПРИНТ НА 3 МИНУТЫ (180 СЕК, 3 ЖИЗНИ, СЕРИЯ)               */}
      {/* =================================================================== */}
      {mode === 'sprint' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-6">
            {!sprintRunning && !sprintOver ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-7 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400">
                  <Zap className="h-9 w-9" />
                </div>
                <h2 className="text-2xl font-extrabold text-white">
                  Спринт на 3 минуты
                </h2>
                <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-300">
                  Решите максимум тактических задач за <strong>3:00</strong>. У вас есть <strong>3 жизни</strong> — каждая ошибка сжигает жизнь и обнуляет серию. Сложность задач постепенно растёт!
                </p>
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  Ваш личный рекорд: <strong className="font-mono text-base">{sprintBestScore}</strong>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={startSprint}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-8 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400"
                  >
                    <Play className="h-4 w-4" />
                    Старт спринта!
                  </button>
                </div>
              </div>
            ) : sprintOver ? (
              <div className="rounded-2xl border border-amber-500/40 bg-slate-900/85 p-7 text-center space-y-5">
                <Trophy className="mx-auto h-12 w-12 text-amber-400" />
                <div>
                  <h2 className="text-2xl font-extrabold text-white">
                    Спринт завершён!
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {sprintLives <= 0 ? 'Закончились все 3 жизни' : 'Время 3:00 вышло'}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-[11px] text-slate-400">Решено</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-400">
                      {sprintScore}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-[11px] text-slate-400">Макс. серия</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-amber-300">
                      {sprintBestStreak}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-[11px] text-slate-400">Рекорд</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                      {Math.max(sprintBestScore, sprintScore)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startSprint}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <RotateCcw className="h-4 w-4" />
                  Сыграть ещё раз
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/85 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <Heart
                        key={i}
                        className={`h-5 w-5 transition ${
                          i < sprintLives
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  <div
                    className={`rounded-lg px-3 py-1 font-mono text-lg font-extrabold ${
                      sprintTimeLeft <= 20
                        ? 'bg-rose-500/20 text-rose-300 animate-pulse'
                        : 'bg-slate-950 text-amber-300'
                    }`}
                  >
                    {formatClock(sprintTimeLeft)}
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="text-emerald-400">Счёт: {sprintScore}</span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Flame className="h-4 w-4" />
                      {sprintStreak}
                    </span>
                  </div>
                </div>

                <ChessBoard
                  fen={sFen}
                  orientation={sprintCurrentPuzzle.side}
                  interactive={!sReplying}
                  allowedColor={sprintCurrentPuzzle.side}
                  lastMove={sLastMove}
                  onMove={handleSprintMove}
                  sizeClass="max-w-[500px]"
                />
              </>
            )}
          </div>

          {/* Правая колонка спринта: лента результатов */}
          <div className="xl:col-span-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Лента задач текущего спринта
                </h3>
                {sprintRunning && (
                  <span className="text-xs text-slate-400">
                    Текущая сложность:{' '}
                    <strong className="font-mono text-amber-300">
                      {sprintCurrentPuzzle.rating} Elo
                    </strong>
                  </span>
                )}
              </div>

              {sLog.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                  Здесь в реальном времени будут отмечаться решённые задачи и ошибки вашего спринта.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {sLog.map((entry, idx) => (
                    <div
                      key={`${entry.id}-${idx}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold ${
                        entry.ok
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {entry.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {entry.rating}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}