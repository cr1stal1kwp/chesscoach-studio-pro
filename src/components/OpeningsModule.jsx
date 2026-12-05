import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Chess } from 'chess.js';
import {
  BookOpen,
  Compass,
  ShieldAlert,
  Swords,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  WifiOff,
  GitBranch,
  Target,
  Route,
  Crosshair,
  Sparkles,
} from 'lucide-react';
import ChessBoard from './ChessBoard.jsx';
import { OPENINGS, ANTI_TRAPS } from '../data/openingsAndTraps.js';
import { ECO_DATABASE, detectEcoOpening } from '../data/ecoAndGames.js';
import { findBestMove } from '../engine/chessEngine.js';

/**
 * Локальная дебютная книга (фоллбэк, если Lichess Explorer API недоступен).
 * Собирает продолжения из всех встроенных дебютов, их веток и базы ECO.
 */
function getLocalBookMoves(fen) {
  const targetPrefix = fen.split(' ').slice(0, 4).join(' ');
  const counts = {};

  const collectLine = (moves) => {
    const c = new Chess();
    for (let i = 0; i < moves.length; i += 1) {
      const prefix = c.fen().split(' ').slice(0, 4).join(' ');
      if (prefix === targetPrefix) {
        const san = moves[i];
        counts[san] = (counts[san] || 0) + 1;
        break;
      }
      try {
        c.move(moves[i]);
      } catch {
        break;
      }
    }
  };

  for (const op of OPENINGS) {
    collectLine(op.mainLine.map((m) => m.san));
    for (const br of op.branches) {
      collectLine(br.moves);
    }
  }
  for (const eco of ECO_DATABASE) {
    collectLine(eco.moves);
  }

  const entries = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([san, weight]) => ({
      san,
      white: Math.round(weight * 42),
      draws: Math.round(weight * 28),
      black: Math.round(weight * 30),
      source: 'local',
    }));

  return entries;
}

export default function OpeningsModule({
  engineDepth = 'standard',
  masteredTraps = [],
  onMasterTrap,
}) {
  const [subTab, setSubTab] = useState('repertoire'); // 'repertoire' | 'sparring' | 'traps'

  // =========================================================================
  // СОСТОЯНИЕ ВКЛАДКИ 1: 10 ДЕБЮТОВ И КАРТА ИДЕЙ
  // =========================================================================
  const [sideFilter, setSideFilter] = useState('all'); // 'all' | 'w' | 'b'
  const [selectedOpeningId, setSelectedOpeningId] = useState(OPENINGS[0].id);
  const [activeBranchIdx, setActiveBranchIdx] = useState(-1); // -1 = mainLine
  const [openingStep, setOpeningStep] = useState(0);

  const selectedOpening = useMemo(
    () => OPENINGS.find((o) => o.id === selectedOpeningId) || OPENINGS[0],
    [selectedOpeningId]
  );

  const filteredOpenings = useMemo(() => {
    if (sideFilter === 'all') return OPENINGS;
    return OPENINGS.filter((o) => o.side === sideFilter);
  }, [sideFilter]);

  const activeLineMoves = useMemo(() => {
    if (activeBranchIdx === -1) {
      return selectedOpening.mainLine.map((m) => ({
        san: m.san,
        comment: m.comment,
      }));
    }
    const br = selectedOpening.branches[activeBranchIdx];
    if (!br) return selectedOpening.mainLine;
    return br.moves.map((san, idx) => ({
      san,
      comment:
        idx === br.moves.length - 1
          ? br.description
          : `Ветка «${br.name}» — ход ${Math.floor(idx / 2) + 1}${
              idx % 2 === 0 ? '.' : '...'
            } ${san}`,
    }));
  }, [selectedOpening, activeBranchIdx]);

  const openingPosition = useMemo(() => {
    const c = new Chess();
    let lastMove = null;
    const clampedStep = Math.min(openingStep, activeLineMoves.length);
    for (let i = 0; i < clampedStep; i += 1) {
      const mv = c.move(activeLineMoves[i].san);
      if (mv) lastMove = { from: mv.from, to: mv.to };
    }
    let nextArrow = null;
    if (clampedStep < activeLineMoves.length) {
      const nextSan = activeLineMoves[clampedStep].san;
      const probe = new Chess(c.fen());
      try {
        const nextMv = probe.move(nextSan);
        if (nextMv) {
          nextArrow = { from: nextMv.from, to: nextMv.to, color: 'emerald' };
        }
      } catch {
        // Игнорируем
      }
    }
    return {
      fen: c.fen(),
      lastMove,
      nextArrow,
      clampedStep,
    };
  }, [activeLineMoves, openingStep]);

  const handleSelectOpening = (opening) => {
    setSelectedOpeningId(opening.id);
    setActiveBranchIdx(-1);
    setOpeningStep(0);
  };

  // Пользователь может походить по теории прямо на доске
  const handleOpeningBoardMove = ({ san }) => {
    if (openingPosition.clampedStep < activeLineMoves.length) {
      const expected = activeLineMoves[openingPosition.clampedStep].san;
      if (san.replace(/[+#]/g, '') === expected.replace(/[+#]/g, '')) {
        setOpeningStep((s) => s + 1);
      }
    }
  };

  // =========================================================================
  // СОСТОЯНИЕ ВКЛАДКИ 2: СПАРРИНГ С LICHESS EXPLORER (+ ФОЛЛБЭК)
  // =========================================================================
  const [sparringSide, setSparringSide] = useState('w');
  const [explorerDb, setExplorerDb] = useState('lichess'); // 'lichess' | 'masters'
  const [sparringMoves, setSparringMoves] = useState([]);
  const [sparringFen, setSparringFen] = useState(new Chess().fen());
  const [sparringLastMove, setSparringLastMove] = useState(null);
  const [explorerStats, setExplorerStats] = useState([]);
  const [explorerStatus, setExplorerStatus] = useState('idle'); // 'idle' | 'loading' | 'online' | 'fallback'
  const [sparringMessage, setSparringMessage] = useState(
    'Сделайте ход на доске — соперник ответит по базе Lichess Explorer.'
  );
  const [isBotThinking, setIsBotThinking] = useState(false);

  const sparringEco = useMemo(
    () => detectEcoOpening(sparringMoves),
    [sparringMoves]
  );

  const fetchExplorerMoves = useCallback(
    async (fen, dbType) => {
      setExplorerStatus('loading');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);

      try {
        const baseUrl =
          dbType === 'masters'
            ? `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(
                fen
              )}&topGames=0&recentGames=0`
            : `https://explorer.lichess.ovh/lichess?fen=${encodeURIComponent(
                fen
              )}&speeds=blitz,rapid,classical&ratings=1600,1800,2000,2200&topGames=0&recentGames=0`;

        const resp = await fetch(baseUrl, { signal: controller.signal });
        clearTimeout(timeout);
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const data = await resp.json();
        const moves = (data.moves || []).slice(0, 6).map((m) => ({
          san: m.san,
          white: m.white || 0,
          draws: m.draws || 0,
          black: m.black || 0,
          source: dbType,
        }));
        setExplorerStats(moves);
        setExplorerStatus('online');
        return { moves, isFallback: false };
      } catch {
        clearTimeout(timeout);
        const localMoves = getLocalBookMoves(fen);
        setExplorerStats(localMoves);
        setExplorerStatus('fallback');
        return { moves: localMoves, isFallback: true };
      }
    },
    []
  );

  // Загружаем статистику только на ходе игрока (на ходе бота запрос делает makeOpponentSparringMove)
  useEffect(() => {
    if (subTab !== 'sparring') return;
    const turn = new Chess(sparringFen).turn();
    if (turn === sparringSide) {
      fetchExplorerMoves(sparringFen, explorerDb);
    }
  }, [subTab, sparringFen, sparringSide, explorerDb, fetchExplorerMoves]);

  // Автоответ соперника, если сейчас не очередь пользователя
  const makeOpponentSparringMove = useCallback(
    async (currentFen, currentHistory, dbType) => {
      const probe = new Chess(currentFen);
      if (probe.isGameOver()) {
        setSparringMessage('Партия завершена!');
        return;
      }

      setIsBotThinking(true);
      const { moves, isFallback } = await fetchExplorerMoves(currentFen, dbType);

      // Небольшая естественная пауза для наглядности хода
      await new Promise((resolve) => setTimeout(resolve, 380));

      const chess = new Chess(currentFen);
      let chosenSan = null;
      let originLabel = '';

      if (moves && moves.length > 0) {
        // Взвешенный выбор среди топ-3 популярных ходов
        const top = moves.slice(0, 3);
        const weights = top.map((m) => Math.max(1, m.white + m.draws + m.black));
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        for (let i = 0; i < top.length; i += 1) {
          r -= weights[i];
          if (r <= 0) {
            chosenSan = top[i].san;
            break;
          }
        }
        if (!chosenSan) chosenSan = top[0].san;
        originLabel = isFallback
          ? 'локальной дебютной книге (фоллбэк)'
          : dbType === 'masters'
          ? 'базе Мастеров Lichess'
          : 'базе Lichess';
      } else {
        // Если позиция вышла за рамки дебютной базы — включается встроенный движок
        const engineRes = findBestMove(currentFen, engineDepth === 'deep' ? 'standard' : 'fast');
        chosenSan = engineRes.bestMove?.san || null;
        originLabel = 'встроенному движку (вне дебютной базы)';
      }

      if (chosenSan) {
        try {
          const mv = chess.move(chosenSan);
          if (mv) {
            setSparringFen(chess.fen());
            setSparringMoves([...currentHistory, mv.san]);
            setSparringLastMove({ from: mv.from, to: mv.to });
            setSparringMessage(
              `Соперник ответил ${mv.san} по ${originLabel}. Ваш ход!`
            );
          }
        } catch {
          setSparringMessage('Не удалось выполнить ответный ход.');
        }
      }
      setIsBotThinking(false);
    },
    [fetchExplorerMoves, engineDepth]
  );

  const resetSparring = useCallback(
    (side = sparringSide, initialMoves = []) => {
      const c = new Chess();
      let lastMv = null;
      const played = [];
      for (const san of initialMoves) {
        try {
          const mv = c.move(san);
          if (mv) {
            played.push(mv.san);
            lastMv = { from: mv.from, to: mv.to };
          }
        } catch {
          break;
        }
      }
      const nextFen = c.fen();
      setSparringSide(side);
      setSparringFen(nextFen);
      setSparringMoves(played);
      setSparringLastMove(lastMv);
      setIsBotThinking(false);

      if (c.turn() !== side) {
        setSparringMessage('Соперник делает первый ход по базе...');
        makeOpponentSparringMove(nextFen, played, explorerDb);
      } else {
        setSparringMessage(
          played.length > 0
            ? `Позиция загружена (${played.length} полуходов). Ваш ход!`
            : 'Новая партия-спарринг! Сделайте свой ход на доске.'
        );
      }
    },
    [sparringSide, explorerDb, makeOpponentSparringMove]
  );

  const handleSparringBoardMove = ({ from, to, promotion }) => {
    if (isBotThinking) return;
    const c = new Chess(sparringFen);
    if (c.turn() !== sparringSide) return;
    try {
      const mv = c.move({ from, to, promotion: promotion || 'q' });
      if (!mv) return;
      const nextFen = c.fen();
      const nextHistory = [...sparringMoves, mv.san];
      setSparringFen(nextFen);
      setSparringMoves(nextHistory);
      setSparringLastMove({ from: mv.from, to: mv.to });
      makeOpponentSparringMove(nextFen, nextHistory, explorerDb);
    } catch {
      // Игнорируем
    }
  };

  const launchSparringFromOpening = () => {
    setSubTab('sparring');
    const seed = selectedOpening.mainLine.slice(0, 4).map((m) => m.san);
    resetSparring(selectedOpening.side, seed);
  };

  // =========================================================================
  // СОСТОЯНИЕ ВКЛАДКИ 3: 6 ИНТЕРАКТИВНЫХ АНТИ-ЛОВУШЕК
  // =========================================================================
  const [selectedTrapId, setSelectedTrapId] = useState(ANTI_TRAPS[0].id);
  const [trapFen, setTrapFen] = useState(ANTI_TRAPS[0].setupFen);
  const [trapStepIdx, setTrapStepIdx] = useState(0);
  const [trapLastMove, setTrapLastMove] = useState(null);
  const [trapFeedback, setTrapFeedback] = useState({
    type: 'info',
    text: 'Найдите точный ход опровержения ловушки!',
  });
  const [showTrapHint, setShowTrapHint] = useState(false);
  const [trapCompleted, setTrapCompleted] = useState(false);
  const [isTrapReplying, setIsTrapReplying] = useState(false);

  const selectedTrap = useMemo(
    () => ANTI_TRAPS.find((t) => t.id === selectedTrapId) || ANTI_TRAPS[0],
    [selectedTrapId]
  );

  const startTrap = useCallback((trap) => {
    setSelectedTrapId(trap.id);
    setTrapFen(trap.setupFen);
    setTrapStepIdx(0);
    setShowTrapHint(false);
    setTrapCompleted(false);
    setIsTrapReplying(false);

    // Определяем последний ход предыстории для подсветки
    const c = new Chess();
    let lm = null;
    for (const san of trap.setupMoves) {
      const mv = c.move(san);
      if (mv) lm = { from: mv.from, to: mv.to };
    }
    setTrapLastMove(lm);
    setTrapFeedback({
      type: 'info',
      text: `Ловушка расставлена (${trap.setupMoves.join(' ')}). Ваш ход за ${
        trap.playerSide === 'w' ? 'белых' : 'чёрных'
      }!`,
    });
  }, []);

  const trapHintArrow = useMemo(() => {
    if (!showTrapHint || trapCompleted) return [];
    const step = selectedTrap.steps[trapStepIdx];
    if (!step) return [];
    const probe = new Chess(trapFen);
    try {
      const mv = probe.move(step.userMove);
      if (mv) return [{ from: mv.from, to: mv.to, color: 'amber' }];
    } catch {
      return [];
    }
    return [];
  }, [showTrapHint, trapCompleted, selectedTrap, trapStepIdx, trapFen]);

  const handleTrapBoardMove = ({ from, to, promotion, san }) => {
    if (trapCompleted || isTrapReplying) return;
    const step = selectedTrap.steps[trapStepIdx];
    if (!step) return;

    const cleanPlayed = san.replace(/[+#]/g, '');
    const cleanExpected = step.userMove.replace(/[+#]/g, '');

    if (cleanPlayed !== cleanExpected) {
      setTrapFeedback({
        type: 'error',
        text: `Ход ${san} не опровергает ловушку точно. Попробуйте ещё раз или откройте подсказку!`,
      });
      return;
    }

    // Верный ход пользователя!
    const c = new Chess(trapFen);
    const uMv = c.move({ from, to, promotion: promotion || 'q' });
    const afterUserFen = c.fen();
    setTrapFen(afterUserFen);
    setTrapLastMove({ from: uMv.from, to: uMv.to });
    setShowTrapHint(false);
    setTrapFeedback({
      type: 'success',
      text: step.explanation,
    });

    if (step.replyMove) {
      setIsTrapReplying(true);
      setTimeout(() => {
        const replyChess = new Chess(afterUserFen);
        const rMv = replyChess.move(step.replyMove);
        if (rMv) {
          setTrapFen(replyChess.fen());
          setTrapLastMove({ from: rMv.from, to: rMv.to });
        }
        setTrapStepIdx((idx) => idx + 1);
        setIsTrapReplying(false);
      }, 480);
    } else {
      // Все шаги пройдены!
      setTrapCompleted(true);
      setTrapStepIdx(selectedTrap.steps.length);
      if (onMasterTrap) {
        onMasterTrap(selectedTrap.id);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Переключатель подразделов Модуля 2 */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/75 p-2">
        {[
          {
            id: 'repertoire',
            label: '10 Дебютов и Карта идей',
            icon: BookOpen,
          },
          {
            id: 'sparring',
            label: 'Спарринг (Lichess Explorer)',
            icon: Swords,
          },
          {
            id: 'traps',
            label: `Анти-ловушки (${masteredTraps.length}/${ANTI_TRAPS.length})`,
            icon: ShieldAlert,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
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

      {/* =================================================================== */}
      {/* ВКЛАДКА 1: 10 ДЕБЮТОВ И КАРТА ИДЕЙ                                  */}
      {/* =================================================================== */}
      {subTab === 'repertoire' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Левая панель: список 10 дебютов */}
          <div className="space-y-3 xl:col-span-3">
            <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs">
              {[
                { id: 'all', label: 'Все (10)' },
                { id: 'w', label: 'Белые (5)' },
                { id: 'b', label: 'Чёрные (5)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSideFilter(f.id)}
                  className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                    sideFilter === f.id
                      ? 'bg-slate-800 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredOpenings.map((op) => {
                const active = op.id === selectedOpening.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => handleSelectOpening(op)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-emerald-500/60 bg-emerald-500/15 shadow-sm'
                        : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                        {op.eco}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          op.side === 'w'
                            ? 'bg-slate-200 text-slate-900'
                            : 'bg-slate-800 text-slate-200 border border-slate-600'
                        }`}
                      >
                        {op.side === 'w' ? 'За белых' : 'За чёрных'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-white">
                      {op.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {op.style}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Центр: доска, навигация и ветки */}
          <div className="space-y-3 xl:col-span-5">
            <ChessBoard
              fen={openingPosition.fen}
              orientation={selectedOpening.side}
              interactive
              lastMove={openingPosition.lastMove}
              arrows={openingPosition.nextArrow ? [openingPosition.nextArrow] : []}
              onMove={handleOpeningBoardMove}
              sizeClass="max-w-[500px]"
            />

            {/* Контролы шагов */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOpeningStep(0)}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white"
                  title="В начало"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpeningStep((s) => Math.max(0, s - 1))}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white"
                  title="Назад"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOpeningStep((s) => Math.min(activeLineMoves.length, s + 1))
                  }
                  className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Следующий ход →
                </button>
              </div>
              <span className="font-mono text-xs text-slate-400">
                Шаг {openingPosition.clampedStep} / {activeLineMoves.length}
              </span>
            </div>

            {/* Комментарий к текущему ходу */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-100">
              {openingPosition.clampedStep === 0 ? (
                <p>{selectedOpening.description}</p>
              ) : (
                <p>
                  <span className="mr-1.5 font-mono font-bold text-emerald-300">
                    {Math.ceil(openingPosition.clampedStep / 2)}.
                    {openingPosition.clampedStep % 2 === 0 ? '..' : ''}{' '}
                    {activeLineMoves[openingPosition.clampedStep - 1]?.san}:
                  </span>
                  {activeLineMoves[openingPosition.clampedStep - 1]?.comment}
                </p>
              )}
            </div>

            {/* Ветки дебюта */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <GitBranch className="h-3.5 w-3.5 text-amber-400" />
                  Ветки и варианты
                </span>
                <button
                  type="button"
                  onClick={launchSparringFromOpening}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30"
                >
                  <Swords className="h-3.5 w-3.5" />
                  Отработать в спарринге
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBranchIdx(-1);
                    setOpeningStep(0);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    activeBranchIdx === -1
                      ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                  }`}
                >
                  Основная линия
                </button>
                {selectedOpening.branches.map((br, idx) => (
                  <button
                    key={br.name}
                    type="button"
                    onClick={() => {
                      setActiveBranchIdx(idx);
                      setOpeningStep(br.moves.length);
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      activeBranchIdx === idx
                        ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {br.name}
                  </button>
                ))}
              </div>
              {/* Кликабельная цепочка ходов */}
              <div className="flex flex-wrap gap-1 pt-1">
                {activeLineMoves.map((m, idx) => (
                  <button
                    key={`${m.san}-${idx}`}
                    type="button"
                    onClick={() => setOpeningStep(idx + 1)}
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition ${
                      openingPosition.clampedStep === idx + 1
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {m.san}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Правая панель: «Карта идей» */}
          <div className="space-y-3 xl:col-span-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Compass className="h-5 w-5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">Карта идей</h3>
                    <p className="text-[11px] text-slate-400">
                      {selectedOpening.name} ({selectedOpening.eco})
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-300">
                  {selectedOpening.level}
                </span>
              </div>

              {/* Главный пешечный подрыв */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  Ключевой пешечный подрыв
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-amber-100">
                  {selectedOpening.ideaMap.keyBreak}
                </p>
              </div>

              {/* Планы */}
              <div className="space-y-1.5">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Target className="h-3.5 w-3.5" />
                  Стратегические планы
                </h4>
                <ul className="space-y-1.5">
                  {selectedOpening.ideaMap.plans.map((plan, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs text-slate-300"
                    >
                      {plan}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Типовые манёвры */}
              <div className="space-y-1.5">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                  <Route className="h-3.5 w-3.5" />
                  Типовые манёвры
                </h4>
                <ul className="space-y-1.5">
                  {selectedOpening.ideaMap.maneuvers.map((maneuver, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs text-slate-300"
                    >
                      {maneuver}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Слабые и ключевые поля */}
              <div className="space-y-1.5">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300">
                  <Crosshair className="h-3.5 w-3.5" />
                  Слабые и ключевые поля
                </h4>
                <ul className="space-y-1.5">
                  {selectedOpening.ideaMap.weakSquares.map((sq, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs text-slate-300"
                    >
                      {sq}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ВКЛАДКА 2: СПАРРИНГ С LICHESS EXPLORER (+ ФОЛЛБЭК)                  */}
      {/* =================================================================== */}
      {subTab === 'sparring' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-6">
            <ChessBoard
              fen={sparringFen}
              orientation={sparringSide}
              interactive={!isBotThinking}
              allowedColor={sparringSide}
              lastMove={sparringLastMove}
              onMove={handleSparringBoardMove}
              sizeClass="max-w-[520px]"
            />

            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs text-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{isBotThinking ? 'Соперник выбирает ход из базы...' : sparringMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => resetSparring(sparringSide, [])}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-semibold text-slate-200 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Сначала
              </button>
            </div>
          </div>

          <div className="space-y-4 xl:col-span-6">
            {/* Настройки спарринга */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Дебютный спарринг (Lichess Explorer)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Тренируйте репертуар против реальной статистики партий
                  </p>
                </div>

                {/* Индикатор соединения с Lichess API */}
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    explorerStatus === 'online'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : explorerStatus === 'fallback'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  {explorerStatus === 'fallback' ? (
                    <>
                      <WifiOff className="h-3.5 w-3.5" />
                      Автономный фоллбэк
                    </>
                  ) : (
                    <>
                      <Wifi className="h-3.5 w-3.5" />
                      {explorerStatus === 'loading'
                        ? 'Запрос к Lichess...'
                        : 'Lichess API онлайн'}
                    </>
                  )}
                </div>
              </div>

              {/* Выбор базы и цвета */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    База партий
                  </span>
                  <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setExplorerDb('lichess')}
                      className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                        explorerDb === 'lichess'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      База Lichess
                    </button>
                    <button
                      type="button"
                      onClick={() => setExplorerDb('masters')}
                      className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                        explorerDb === 'masters'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Мастера
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Ваш цвет в спарринге
                  </span>
                  <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => resetSparring('w', [])}
                      className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                        sparringSide === 'w'
                          ? 'bg-slate-200 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Играть белыми
                    </button>
                    <button
                      type="button"
                      onClick={() => resetSparring('b', [])}
                      className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                        sparringSide === 'b'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Играть чёрными
                    </button>
                  </div>
                </div>
              </div>

              {/* Текущий дебют ECO */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs">
                <span className="text-slate-400">Определённый дебют:</span>
                <span className="font-semibold text-amber-300">
                  {sparringEco
                    ? `${sparringEco.eco} — ${sparringEco.name}`
                    : 'Начальная позиция'}
                </span>
              </div>

              {/* Живая таблица ходов Explorer */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Популярные продолжения ({explorerDb === 'masters' ? 'Мастера' : 'Lichess'})
                </h4>

                {explorerStats.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                    Позиция вышла за пределы дебютной базы — далее соперник отвечает с помощью встроенного движка.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {explorerStats.map((mv) => {
                      const total = Math.max(1, mv.white + mv.draws + mv.black);
                      const wPct = Math.round((mv.white / total) * 100);
                      const dPct = Math.round((mv.draws / total) * 100);
                      const bPct = Math.max(0, 100 - wPct - dPct);

                      return (
                        <div
                          key={mv.san}
                          className="grid grid-cols-[54px_1fr_68px] items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                        >
                          <span className="font-mono font-bold text-white">
                            {mv.san}
                          </span>
                          <div className="flex h-4 overflow-hidden rounded-md bg-slate-800 text-[10px] font-bold">
                            <div
                              className="flex items-center justify-center bg-slate-200 text-slate-900"
                              style={{ width: `${wPct}%` }}
                            >
                              {wPct >= 18 ? `${wPct}%` : ''}
                            </div>
                            <div
                              className="flex items-center justify-center bg-slate-500 text-white"
                              style={{ width: `${dPct}%` }}
                            >
                              {dPct >= 18 ? `${dPct}%` : ''}
                            </div>
                            <div
                              className="flex items-center justify-center bg-slate-900 text-slate-200"
                              style={{ width: `${bPct}%` }}
                            >
                              {bPct >= 18 ? `${bPct}%` : ''}
                            </div>
                          </div>
                          <span className="text-right font-mono text-[11px] text-slate-400">
                            {mv.source === 'local'
                              ? 'книга'
                              : total >= 1000
                              ? `${(total / 1000).toFixed(1)}k`
                              : total}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Нотация текущего спарринга */}
              {sparringMoves.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-400">
                    Сыгранные ходы:
                  </p>
                  <p className="font-mono text-xs text-slate-200 leading-relaxed">
                    {sparringMoves
                      .map((m, i) =>
                        i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${m}` : m
                      )
                      .join(' ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ВКЛАДКА 3: 6 ИНТЕРАКТИВНЫХ АНТИ-ЛОВУШЕК                             */}
      {/* =================================================================== */}
      {subTab === 'traps' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Список 6 анти-ловушек */}
          <div className="space-y-2.5 xl:col-span-4">
            {ANTI_TRAPS.map((trap) => {
              const active = trap.id === selectedTrap.id;
              const mastered = masteredTraps.includes(trap.id);
              return (
                <button
                  key={trap.id}
                  type="button"
                  onClick={() => startTrap(trap)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-amber-500/60 bg-amber-500/15 shadow-sm'
                      : 'border-slate-800 bg-slate-900/75 hover:border-slate-700 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                      {trap.eco} • Опасность: {trap.dangerLevel.split(' ')[0]}
                    </span>
                    {mastered && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Отработано
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-white">
                    {trap.trapName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Защита за {trap.playerSide === 'w' ? 'белых' : 'чёрных'} •{' '}
                    {trap.steps.length} шагов опровержения
                  </p>
                </button>
              );
            })}
          </div>

          {/* Интерактивная доска отработки анти-ловушки */}
          <div className="space-y-3 xl:col-span-5">
            <ChessBoard
              fen={trapFen}
              orientation={selectedTrap.playerSide}
              interactive={!trapCompleted && !isTrapReplying}
              allowedColor={selectedTrap.playerSide}
              lastMove={trapLastMove}
              arrows={trapHintArrow}
              onMove={handleTrapBoardMove}
              sizeClass="max-w-[500px]"
            />

            {/* Фидбек хода */}
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                trapCompleted
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                  : trapFeedback.type === 'error'
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
                  : trapFeedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                  : 'border-slate-800 bg-slate-900/80 text-slate-200'
              }`}
            >
              <p className="leading-relaxed">{trapFeedback.text}</p>
            </div>
          </div>

          {/* Правая колонка: разбор ловушки, предупреждение и подсказки */}
          <div className="space-y-3 xl:col-span-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  {selectedTrap.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {selectedTrap.description}
                </p>
              </div>

              {/* Предупреждение о главной ошибке */}
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                <div className="mb-1 flex items-center gap-1.5 font-bold text-rose-300">
                  <AlertTriangle className="h-4 w-4" />
                  Чего избегать
                </div>
                <p>{selectedTrap.warningNote}</p>
              </div>

              {/* Прогресс шагов опровержения */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Прогресс опровержения</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {Math.min(trapStepIdx, selectedTrap.steps.length)} /{' '}
                    {selectedTrap.steps.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (Math.min(trapStepIdx, selectedTrap.steps.length) /
                          selectedTrap.steps.length) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Подсказка */}
              {showTrapHint && !trapCompleted && selectedTrap.steps[trapStepIdx] && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <p className="font-semibold text-amber-300 mb-1">Подсказка:</p>
                  <p>{selectedTrap.steps[trapStepIdx].hint}</p>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {!trapCompleted && (
                  <button
                    type="button"
                    onClick={() => setShowTrapHint(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25"
                  >
                    <Lightbulb className="h-4 w-4" />
                    Показать подсказку и стрелку
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startTrap(selectedTrap)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Пройти заново
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}