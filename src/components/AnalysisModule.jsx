import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Chess } from 'chess.js';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Cpu,
  Clock,
  BookOpen,
  Upload,
  Search,
  Sparkles,
  ArrowRightLeft,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import ChessBoard from './ChessBoard.jsx';
import {
  SAMPLE_GAMES,
  ECO_DATABASE,
  detectEcoOpening,
  parseClkFromPgn,
} from '../data/ecoAndGames.js';
import {
  analyzeGamePositions,
  findBestMove,
  formatEval,
  MOVE_CLASSIFICATIONS,
  ENGINE_DEPTH_PRESETS,
} from '../engine/chessEngine.js';

function parsePgnTimeline(pgn) {
  const loader = new Chess();
  loader.loadPgn(pgn);
  const headers = loader.header();
  const history = loader.history({ verbose: true });
  const clocks = parseClkFromPgn(pgn);

  const replay = new Chess();
  const positions = [
    {
      ply: 0,
      fen: replay.fen(),
      san: null,
      from: null,
      to: null,
      color: null,
      clkWhite: null,
      clkBlack: null,
      sanMoves: [],
    },
  ];

  let lastWhiteClk = null;
  let lastBlackClk = null;
  const sanMoves = [];

  for (let i = 0; i < history.length; i += 1) {
    const mv = history[i];
    replay.move(mv.san);
    sanMoves.push(mv.san);
    const clk = clocks[i] || null;
    if (mv.color === 'w' && clk) lastWhiteClk = clk;
    if (mv.color === 'b' && clk) lastBlackClk = clk;

    positions.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      fen: replay.fen(),
      san: mv.san,
      from: mv.from,
      to: mv.to,
      color: mv.color,
      clk: clk,
      clkWhite: lastWhiteClk,
      clkBlack: lastBlackClk,
      sanMoves: [...sanMoves],
    });
  }

  return { headers, positions };
}

function EvalBar({ scoreCp, orientation }) {
  const clamped = Math.max(-800, Math.min(800, scoreCp || 0));
  // Сигмоидальное преобразование для плавного отображения перевеса
  const whitePct = Math.round(50 + 46 * Math.tanh(clamped / 360));
  const topPct = orientation === 'w' ? 100 - whitePct : whitePct;
  const evalText = formatEval(scoreCp);
  const whiteWinning = (scoreCp || 0) >= 0;

  return (
    <div className="relative flex h-full min-h-[280px] w-7 shrink-0 flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-inner">
      {/* Верхняя часть (чёрные при orientation='w') */}
      <div
        className={`w-full transition-all duration-300 ${
          orientation === 'w' ? 'bg-slate-800' : 'bg-slate-100'
        }`}
        style={{ height: `${topPct}%` }}
      />
      {/* Нижняя часть (белые при orientation='w') */}
      <div
        className={`w-full flex-1 transition-all duration-300 ${
          orientation === 'w' ? 'bg-slate-100' : 'bg-slate-800'
        }`}
      />
      {/* Центральная риска равенства */}
      <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-[1px] bg-emerald-500/60" />
      {/* Числовая подпись */}
      <span
        className={`pointer-events-none absolute left-0 right-0 text-center text-[9px] font-bold leading-tight ${
          whiteWinning
            ? orientation === 'w'
              ? 'bottom-1.5 text-slate-900'
              : 'top-1.5 text-slate-900'
            : orientation === 'w'
            ? 'top-1.5 text-slate-200'
            : 'bottom-1.5 text-slate-200'
        }`}
      >
        {evalText}
      </span>
    </div>
  );
}

function EvaluationChart({ analysis, currentPly, onSelectPly }) {
  if (!analysis || analysis.length === 0) {
    return (
      <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-4 text-center">
        <Cpu className="mb-2 h-6 w-6 text-slate-500" />
        <p className="text-xs font-medium text-slate-400">
          Нажмите «Анализировать партию», чтобы построить график оценки и найти зевки, ошибки и блестящие ходы
        </p>
      </div>
    );
  }

  const width = 560;
  const height = 148;
  const padX = 16;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const clampCp = (cp) => Math.max(-700, Math.min(700, cp));
  const toX = (idx) =>
    analysis.length === 1
      ? padX + innerW / 2
      : padX + (idx / (analysis.length - 1)) * innerW;
  const toY = (cp) => {
    const norm = (clampCp(cp) + 700) / 1400; // 0 = -7, 1 = +7
    return padY + (1 - norm) * innerH;
  };

  const zeroY = toY(0);
  const points = analysis.map((item, idx) => ({
    x: toX(idx),
    y: toY(item.evalCp),
    ...item,
  }));

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${zeroY.toFixed(
    1
  )} L ${points[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`;

  const counts = {
    brilliant: 0,
    great: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
  for (const item of analysis) {
    if (counts[item.classification] !== undefined) {
      counts[item.classification] += 1;
    }
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          График оценки позиции (кликните по точке)
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {[
            { key: 'brilliant', label: 'Блест.', color: 'text-cyan-300' },
            { key: 'great', label: 'Отл.', color: 'text-emerald-300' },
            { key: 'inaccuracy', label: 'Неточ.', color: 'text-amber-300' },
            { key: 'mistake', label: 'Ошиб.', color: 'text-orange-300' },
            { key: 'blunder', label: 'Зевки', color: 'text-rose-300' },
          ].map((badge) => (
            <span
              key={badge.key}
              className={`rounded-md bg-slate-800/90 px-1.5 py-0.5 font-medium ${badge.color}`}
            >
              {badge.label}: {counts[badge.key]}
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-36 w-full overflow-visible"
        role="img"
        aria-label="Интерактивный график оценки шахматной партии"
      >
        <defs>
          <linearGradient id="evalFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#10b981" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* Сетка уровней +3, 0, -3 */}
        {[300, 0, -300].map((level) => (
          <g key={level}>
            <line
              x1={padX}
              x2={width - padX}
              y1={toY(level)}
              y2={toY(level)}
              stroke={level === 0 ? '#475569' : '#1e293b'}
              strokeWidth={level === 0 ? '1.3' : '1'}
              strokeDasharray={level === 0 ? '' : '3 3'}
            />
          </g>
        ))}

        {/* Заливка под кривой */}
        <path d={areaPath} fill="url(#evalFillGrad)" />

        {/* Линия оценки */}
        <path
          d={linePath}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Индикатор текущего хода */}
        {currentPly > 0 && points[currentPly - 1] && (
          <line
            x1={points[currentPly - 1].x}
            x2={points[currentPly - 1].x}
            y1={padY - 4}
            y2={height - padY + 4}
            stroke="#10b981"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
        )}

        {/* Кликабельные цветные точки по каждому ходу */}
        {points.map((p) => {
          const cls = MOVE_CLASSIFICATIONS[p.classification] || MOVE_CLASSIFICATIONS.good;
          const isCurrent = p.ply === currentPly;
          const isNotable =
            p.classification !== 'good' && p.classification !== 'best';

          return (
            <g
              key={p.ply}
              onClick={() => onSelectPly(p.ply)}
              className="cursor-pointer"
            >
              {/* Невидимая расширенная область клика */}
              <circle cx={p.x} cy={p.y} r="9" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isCurrent ? 5.2 : isNotable ? 3.8 : 2.3}
                fill={cls.color}
                stroke={isCurrent ? '#ffffff' : '#020617'}
                strokeWidth={isCurrent ? 1.8 : 1}
              >
                <title>
                  {`${p.moveNumber}.${p.color === 'b' ? '..' : ''} ${p.san} (${
                    cls.label
                  }, оценка ${formatEval(p.evalCp)})`}
                </title>
              </circle>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AnalysisModule({ engineDepth = 'standard', onRecordAnalysis }) {
  const [selectedGameId, setSelectedGameId] = useState(SAMPLE_GAMES[0].id);
  const [activePgn, setActivePgn] = useState(SAMPLE_GAMES[0].pgn);
  const [customTitle, setCustomTitle] = useState(null);
  const [currentPly, setCurrentPly] = useState(0);
  const [orientation, setOrientation] = useState('w');
  const [showBestArrow, setShowBestArrow] = useState(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  // Результаты движкового анализа партии
  const [analysis, setAnalysis] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeProgress, setAnalyzeProgress] = useState({ done: 0, total: 0 });
  const cancelAnalysisRef = useRef(false);

  // Режим свободного варианта (песочница поверх партии)
  const [sandboxFen, setSandboxFen] = useState(null);
  const [sandboxLastMove, setSandboxLastMove] = useState(null);
  const [sandboxEval, setSandboxEval] = useState(null);
  const [sandboxSanMoves, setSandboxSanMoves] = useState([]);

  // Модалки импорта PGN и справочника ECO
  const [showPgnModal, setShowPgnModal] = useState(false);
  const [pgnInput, setPgnInput] = useState('');
  const [pgnError, setPgnError] = useState('');
  const [showEcoDrawer, setShowEcoDrawer] = useState(false);
  const [ecoSearch, setEcoSearch] = useState('');

  const selectedSampleGame = useMemo(
    () => SAMPLE_GAMES.find((g) => g.id === selectedGameId) || null,
    [selectedGameId]
  );

  const timeline = useMemo(() => {
    try {
      return parsePgnTimeline(activePgn);
    } catch {
      return parsePgnTimeline(SAMPLE_GAMES[0].pgn);
    }
  }, [activePgn]);

  const maxPly = timeline.positions.length - 1;
  const currentNode = timeline.positions[Math.min(currentPly, maxPly)] || timeline.positions[0];

  // Очистка анализа при смене партии
  const loadGame = useCallback((game) => {
    cancelAnalysisRef.current = true;
    setIsAnalyzing(false);
    setIsAutoPlaying(false);
    setSelectedGameId(game.id);
    setCustomTitle(null);
    setActivePgn(game.pgn);
    setCurrentPly(0);
    setAnalysis([]);
    setSandboxFen(null);
    setSandboxLastMove(null);
    setSandboxEval(null);
    setSandboxSanMoves([]);
  }, []);

  // Загрузка линии из базы ECO прямо на доску
  const loadEcoLine = useCallback((ecoEntry) => {
    cancelAnalysisRef.current = true;
    setIsAnalyzing(false);
    setIsAutoPlaying(false);
    const c = new Chess();
    for (const san of ecoEntry.moves) {
      c.move(san);
    }
    const pgn = `[Event "База ECO: ${ecoEntry.eco}"]\n[White "Теория (${ecoEntry.eco})"]\n[Black "${ecoEntry.name}"]\n[Result "*"]\n\n${c.pgn()}`;
    setSelectedGameId(null);
    setCustomTitle(`${ecoEntry.eco} — ${ecoEntry.name}`);
    setActivePgn(pgn);
    setCurrentPly(ecoEntry.moves.length);
    setAnalysis([]);
    setSandboxFen(null);
    setSandboxLastMove(null);
    setSandboxEval(null);
    setSandboxSanMoves([]);
    setShowEcoDrawer(false);
  }, []);

  // Импорт пользовательского PGN
  const handleImportPgn = () => {
    setPgnError('');
    const trimmed = pgnInput.trim();
    if (!trimmed) {
      setPgnError('Вставьте PGN партии.');
      return;
    }
    try {
      const test = new Chess();
      test.loadPgn(trimmed);
      if (test.history().length === 0) {
        setPgnError('В PGN не найдено ни одного легального хода.');
        return;
      }
      cancelAnalysisRef.current = true;
      setIsAnalyzing(false);
      setIsAutoPlaying(false);
      setSelectedGameId(null);
      setCustomTitle('Пользовательская партия (PGN)');
      setActivePgn(trimmed);
      setCurrentPly(0);
      setAnalysis([]);
      setSandboxFen(null);
      setSandboxLastMove(null);
      setSandboxEval(null);
      setSandboxSanMoves([]);
      setShowPgnModal(false);
      setPgnInput('');
    } catch (err) {
      setPgnError(`Ошибка разбора PGN: ${err.message}`);
    }
  };

  // Автовоспроизведение ходов
  useEffect(() => {
    if (!isAutoPlaying) return undefined;
    if (currentPly >= maxPly) {
      setIsAutoPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setSandboxFen(null);
      setCurrentPly((prev) => Math.min(prev + 1, maxPly));
    }, 850);
    return () => clearTimeout(timer);
  }, [isAutoPlaying, currentPly, maxPly]);

  // Навигация с клавиатуры (стрелки влево/вправо)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (showPgnModal || showEcoDrawer) return;
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setSandboxFen(null);
        setCurrentPly((p) => Math.max(0, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setSandboxFen(null);
        setCurrentPly((p) => Math.min(maxPly, p + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [maxPly, showPgnModal, showEcoDrawer]);

  // Очистка при размонтировании
  useEffect(() => {
    return () => {
      cancelAnalysisRef.current = true;
    };
  }, []);

  // Запуск анализа всей партии движком
  const handleRunAnalysis = async () => {
    if (isAnalyzing) {
      cancelAnalysisRef.current = true;
      setIsAnalyzing(false);
      return;
    }
    cancelAnalysisRef.current = false;
    setIsAnalyzing(true);
    setAnalyzeProgress({ done: 0, total: maxPly });

    const res = await analyzeGamePositions(activePgn, engineDepth, {
      onProgress: (done, total) => setAnalyzeProgress({ done, total }),
      shouldCancel: () => cancelAnalysisRef.current,
    });

    if (res && !cancelAnalysisRef.current) {
      setAnalysis(res);
      if (onRecordAnalysis) {
        onRecordAnalysis();
      }
    }
    setIsAnalyzing(false);
  };

  // Свободный ход пользователя прямо на доске (проверка своего варианта)
  const handleBoardMove = ({ from, to, promotion }) => {
    setIsAutoPlaying(false);
    const baseFen = sandboxFen || currentNode.fen;
    const baseMoves = sandboxFen ? sandboxSanMoves : currentNode.sanMoves;
    const c = new Chess(baseFen);
    try {
      const mv = c.move({ from, to, promotion: promotion || 'q' });
      if (!mv) return;
      const nextFen = c.fen();
      setSandboxFen(nextFen);
      setSandboxLastMove({ from: mv.from, to: mv.to });
      setSandboxSanMoves([...baseMoves, mv.san]);
      const search = findBestMove(nextFen, engineDepth);
      setSandboxEval(search);
    } catch {
      // Игнорируем нелегальный ход
    }
  };

  // Текущая отображаемая позиция и данные
  const displayFen = sandboxFen || currentNode.fen;
  const displayLastMove = sandboxFen
    ? sandboxLastMove
    : currentNode.from
    ? { from: currentNode.from, to: currentNode.to }
    : null;

  const activeSanList = sandboxFen ? sandboxSanMoves : currentNode.sanMoves;
  const detectedEco = useMemo(
    () => detectEcoOpening(activeSanList),
    [activeSanList]
  );

  // Оценка и стрелка лучшего хода
  const currentAnalysisItem =
    !sandboxFen && currentPly > 0 ? analysis[currentPly - 1] || null : null;
  const nextAnalysisItem =
    !sandboxFen && currentPly < analysis.length ? analysis[currentPly] || null : null;

  const displayedEvalCp = sandboxFen
    ? sandboxEval?.scoreCp ?? 0
    : currentAnalysisItem
    ? currentAnalysisItem.evalCp
    : 0;

  const arrows = useMemo(() => {
    if (!showBestArrow) return [];
    if (sandboxFen && sandboxEval?.bestMove) {
      return [
        {
          from: sandboxEval.bestMove.from,
          to: sandboxEval.bestMove.to,
          color: 'emerald',
        },
      ];
    }
    // Показываем стрелку лучшего хода для текущей позиции (из анализа следующего полухода),
    // либо лучшего альтернативного хода при ошибке на текущем полуходе
    if (nextAnalysisItem?.bestMove) {
      return [
        {
          from: nextAnalysisItem.bestMove.from,
          to: nextAnalysisItem.bestMove.to,
          color: 'emerald',
        },
      ];
    }
    return [];
  }, [showBestArrow, sandboxFen, sandboxEval, nextAnalysisItem]);

  // Парные ходы для таблицы нотации
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 1; i < timeline.positions.length; i += 2) {
      pairs.push({
        moveNumber: Math.ceil(i / 2),
        white: timeline.positions[i],
        black: timeline.positions[i + 1] || null,
        whiteAnalysis: analysis[i - 1] || null,
        blackAnalysis: analysis[i] || null,
      });
    }
    return pairs;
  }, [timeline.positions, analysis]);

  const filteredEco = useMemo(() => {
    const q = ecoSearch.trim().toLowerCase();
    if (!q) return ECO_DATABASE;
    return ECO_DATABASE.filter(
      (e) =>
        e.eco.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.englishName.toLowerCase().includes(q)
    );
  }, [ecoSearch]);

  const whiteName =
    selectedSampleGame?.white || timeline.headers.White || 'Белые';
  const blackName =
    selectedSampleGame?.black || timeline.headers.Black || 'Чёрные';
  const topPlayer = orientation === 'w'
    ? { name: blackName, color: 'Чёрные', clk: currentNode.clkBlack }
    : { name: whiteName, color: 'Белые', clk: currentNode.clkWhite };
  const bottomPlayer = orientation === 'w'
    ? { name: whiteName, color: 'Белые', clk: currentNode.clkWhite }
    : { name: blackName, color: 'Чёрные', clk: currentNode.clkBlack };

  const keyNote =
    !sandboxFen && selectedSampleGame?.keyNotes?.[currentPly]
      ? selectedSampleGame.keyNotes[currentPly]
      : null;

  const presetInfo = ENGINE_DEPTH_PRESETS[engineDepth] || ENGINE_DEPTH_PRESETS.standard;

  return (
    <div className="space-y-4">
      {/* Верхняя панель выбора партии и инструментов */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {SAMPLE_GAMES.map((game, idx) => {
            const active = selectedGameId === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => loadGame(game)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200 shadow-sm'
                    : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {idx + 1}. {game.white.split(' ').pop()} — {game.black.split(' ').pop()}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEcoDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-500/50 hover:text-amber-200"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            База ECO ({ECO_DATABASE.length})
          </button>
          <button
            type="button"
            onClick={() => setShowPgnModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-200"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-400" />
            Импорт PGN
          </button>
        </div>
      </div>

      {/* Основная сетка: Доска + Eval Bar слева, График и нотация справа */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Левая колонка: Игроки с часами %clk, Eval Bar и доска */}
        <div className="space-y-3 xl:col-span-6">
          {/* Верхняя плашка игрока + часы %clk */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`h-3 w-3 shrink-0 rounded-full border ${
                  topPlayer.color === 'Белые'
                    ? 'border-slate-400 bg-slate-100'
                    : 'border-slate-500 bg-slate-800'
                }`}
              />
              <span className="truncate text-sm font-semibold text-slate-100">
                {topPlayer.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300">
              <Clock className="h-3.5 w-3.5 text-amber-400" />
              {topPlayer.clk || '--:--:--'}
            </div>
          </div>

          {/* Eval Bar + Шахматная доска */}
          <div className="flex items-stretch gap-2.5">
            <EvalBar scoreCp={displayedEvalCp} orientation={orientation} />
            <div className="flex-1">
              <ChessBoard
                fen={displayFen}
                orientation={orientation}
                interactive
                lastMove={displayLastMove}
                arrows={arrows}
                onMove={handleBoardMove}
                sizeClass="max-w-[520px]"
              />
            </div>
          </div>

          {/* Нижняя плашка игрока + часы %clk */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`h-3 w-3 shrink-0 rounded-full border ${
                  bottomPlayer.color === 'Белые'
                    ? 'border-slate-400 bg-slate-100'
                    : 'border-slate-500 bg-slate-800'
                }`}
              />
              <span className="truncate text-sm font-semibold text-slate-100">
                {bottomPlayer.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-300">
              <Clock className="h-3.5 w-3.5 text-emerald-400" />
              {bottomPlayer.clk || '--:--:--'}
            </div>
          </div>

          {/* Панель управления воспроизведением */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  setSandboxFen(null);
                  setCurrentPly(0);
                }}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="В начало партии"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  setSandboxFen(null);
                  setCurrentPly((p) => Math.max(0, p - 1));
                }}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="Предыдущий ход (←)"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSandboxFen(null);
                  if (currentPly >= maxPly) setCurrentPly(0);
                  setIsAutoPlaying((v) => !v);
                }}
                className="rounded-lg bg-emerald-500/20 px-3 py-2 text-emerald-300 hover:bg-emerald-500/30"
                title={isAutoPlaying ? 'Пауза' : 'Автопроигрывание'}
              >
                {isAutoPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  setSandboxFen(null);
                  setCurrentPly((p) => Math.min(maxPly, p + 1));
                }}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="Следующий ход (→)"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  setSandboxFen(null);
                  setCurrentPly(maxPly);
                }}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="В конец партии"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowBestArrow((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  showBestArrow
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-800 text-slate-400'
                }`}
                title="Показать/скрыть стрелку лучшего хода"
              >
                {showBestArrow ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
                Стрелка
              </button>
              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                title="Перевернуть доску"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                Поворот
              </button>
            </div>
          </div>

          {/* Плашка режима песочницы, если пользователь подвигал фигуры сам */}
          {sandboxFen && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-amber-300">
                  Режим проверки варианта (свободные ходы на доске)
                </p>
                <p className="text-slate-300">
                  Оценка движка: <span className="font-mono font-bold text-white">{formatEval(sandboxEval?.scoreCp)}</span>
                  {sandboxEval?.bestMove && (
                    <>
                      {' '}• Лучший ответ:{' '}
                      <span className="font-mono font-bold text-emerald-300">
                        {sandboxEval.bestMove.san}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSandboxFen(null);
                  setSandboxLastMove(null);
                  setSandboxEval(null);
                  setSandboxSanMoves([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1.5 font-semibold text-amber-200 hover:bg-amber-500/30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                К партии
              </button>
            </div>
          )}
        </div>

        {/* Правая колонка: Инфо о партии, ECO, кнопка анализа, график и список ходов */}
        <div className="space-y-4 xl:col-span-6">
          {/* Карточка партии и автоопределения ECO */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  {customTitle || selectedSampleGame?.title || 'Анализ партии'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {selectedSampleGame?.subtitle ||
                    `${whiteName} — ${blackName} • Результат: ${
                      timeline.headers.Result || '*'
                    }`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunAnalysis}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition shadow-lg ${
                  isAnalyzing
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-emerald-500/20'
                }`}
              >
                <Cpu className="h-4 w-4" />
                {isAnalyzing
                  ? `Стоп (${analyzeProgress.done}/${analyzeProgress.total})`
                  : `Анализировать (${presetInfo.label})`}
              </button>
            </div>

            {/* Прогресс-бар анализа */}
            {isAnalyzing && (
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-150"
                    style={{
                      width: `${
                        analyzeProgress.total > 0
                          ? Math.round(
                              (analyzeProgress.done / analyzeProgress.total) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Глубина движка: {presetInfo.label} ({presetInfo.depth} пл. + квиесценция) • Проверено ходов: {analyzeProgress.done} из {analyzeProgress.total}
                </p>
              </div>
            )}

            {/* Автоопределённый ECO дебют */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-300 border border-amber-500/30">
                  {detectedEco ? detectedEco.eco : 'ECO'}
                </span>
                <span className="text-xs font-medium text-slate-200">
                  {detectedEco
                    ? detectedEco.name
                    : 'Сделайте ходы или перейдите вперёд для определения дебюта'}
                </span>
              </div>
              {detectedEco && (
                <span className="text-[11px] text-slate-500">
                  {detectedEco.englishName}
                </span>
              )}
            </div>

            {/* Комментарий к ключевому ходу или оценка текущего хода */}
            {keyNote && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <p>{keyNote}</p>
              </div>
            )}

            {currentAnalysisItem && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-white">
                    {currentAnalysisItem.moveNumber}.
                    {currentAnalysisItem.color === 'b' ? '..' : ''}{' '}
                    {currentAnalysisItem.san}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      MOVE_CLASSIFICATIONS[currentAnalysisItem.classification]?.bgClass
                    }`}
                  >
                    {MOVE_CLASSIFICATIONS[currentAnalysisItem.classification]?.label}{' '}
                    {MOVE_CLASSIFICATIONS[currentAnalysisItem.classification]?.symbol}
                  </span>
                </div>
                <div className="text-slate-400">
                  Оценка:{' '}
                  <span className="font-mono font-bold text-slate-100">
                    {formatEval(currentAnalysisItem.evalCp)}
                  </span>
                  {currentAnalysisItem.bestMove &&
                    currentAnalysisItem.bestMove.san !== currentAnalysisItem.san && (
                      <>
                        {' '}• Лучше было:{' '}
                        <span className="font-mono font-bold text-emerald-300">
                          {currentAnalysisItem.bestMove.san}
                        </span>
                      </>
                    )}
                </div>
              </div>
            )}
          </div>

          {/* Интерактивный SVG-график оценки */}
          <EvaluationChart
            analysis={analysis}
            currentPly={currentPly}
            onSelectPly={(ply) => {
              setIsAutoPlaying(false);
              setSandboxFen(null);
              setCurrentPly(ply);
            }}
          />

          {/* Таблица ходов партии */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Нотация партии ({maxPly} полуходов)
              </h3>
              <span className="text-[11px] text-slate-500">
                Кликните на ход или используйте ← / →
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 gap-1">
                {movePairs.map((pair) => (
                  <div
                    key={pair.moveNumber}
                    className="grid grid-cols-[36px_1fr_1fr] items-center gap-1 text-xs"
                  >
                    <span className="font-mono text-slate-500 text-right pr-1.5">
                      {pair.moveNumber}.
                    </span>

                    {/* Ход белых */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        setSandboxFen(null);
                        setCurrentPly(pair.white.ply);
                      }}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono transition ${
                        !sandboxFen && currentPly === pair.white.ply
                          ? 'bg-emerald-500/25 text-white ring-1 ring-emerald-400/60'
                          : 'bg-slate-800/40 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <span>
                        {pair.white.san}
                        {pair.whiteAnalysis &&
                          MOVE_CLASSIFICATIONS[pair.whiteAnalysis.classification]
                            ?.symbol && (
                            <span
                              className="ml-1 font-sans text-[10px] font-bold"
                              style={{
                                color:
                                  MOVE_CLASSIFICATIONS[
                                    pair.whiteAnalysis.classification
                                  ].color,
                              }}
                            >
                              {
                                MOVE_CLASSIFICATIONS[
                                  pair.whiteAnalysis.classification
                                ].symbol
                              }
                            </span>
                          )}
                      </span>
                      {pair.white.clk && (
                        <span className="text-[10px] text-slate-500">
                          {pair.white.clk}
                        </span>
                      )}
                    </button>

                    {/* Ход чёрных */}
                    {pair.black ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoPlaying(false);
                          setSandboxFen(null);
                          setCurrentPly(pair.black.ply);
                        }}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono transition ${
                          !sandboxFen && currentPly === pair.black.ply
                            ? 'bg-emerald-500/25 text-white ring-1 ring-emerald-400/60'
                            : 'bg-slate-800/40 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <span>
                          {pair.black.san}
                          {pair.blackAnalysis &&
                            MOVE_CLASSIFICATIONS[pair.blackAnalysis.classification]
                              ?.symbol && (
                              <span
                                className="ml-1 font-sans text-[10px] font-bold"
                                style={{
                                  color:
                                    MOVE_CLASSIFICATIONS[
                                      pair.blackAnalysis.classification
                                    ].color,
                                }}
                              >
                                {
                                  MOVE_CLASSIFICATIONS[
                                    pair.blackAnalysis.classification
                                  ].symbol
                                }
                              </span>
                            )}
                        </span>
                        {pair.black.clk && (
                          <span className="text-[10px] text-slate-500">
                            {pair.black.clk}
                          </span>
                        )}
                      </button>
                    ) : (
                      <div />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Модальное окно: Импорт пользовательского PGN */}
      {showPgnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Импорт партии в формате PGN</h3>
              <button
                type="button"
                onClick={() => setShowPgnModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-400">
              Поддерживаются стандартный PGN и таймстемпы <code className="text-amber-300">{'{[%clk 0:10:00]}'}</code> из Lichess / Chess.com.
            </p>
            <textarea
              value={pgnInput}
              onChange={(e) => setPgnInput(e.target.value)}
              rows={7}
              placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
            {pgnError && (
              <p className="mt-2 text-xs font-medium text-rose-400">{pgnError}</p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPgnModal(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleImportPgn}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Загрузить партию
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно: Справочник базы ECO (63 дебюта) */}
      {showEcoDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">
                  Встроенная база дебютов ECO ({ECO_DATABASE.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Кликните на любой дебют, чтобы загрузить его табию на доску
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEcoDrawer(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={ecoSearch}
                onChange={(e) => setEcoSearch(e.target.value)}
                placeholder="Поиск по коду (B90, C50...) или названию..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {filteredEco.map((entry) => (
                <button
                  key={`${entry.eco}-${entry.name}`}
                  type="button"
                  onClick={() => loadEcoLine(entry)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-left transition hover:border-amber-500/40 hover:bg-slate-800/80"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                        {entry.eco}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {entry.name}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                      {entry.moves.join(' ')}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-emerald-400">
                    Открыть →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}