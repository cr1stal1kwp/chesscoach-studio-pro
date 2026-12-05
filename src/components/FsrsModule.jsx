import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Chess } from 'chess.js';
import {
  Brain,
  Flame,
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Play,
  Sparkles,
} from 'lucide-react';
import ChessBoard from './ChessBoard.jsx';
import {
  calculateRetrievability,
  scheduleFsrsCard,
  previewIntervals,
  formatInterval,
} from '../engine/chessEngine.js';

function getCardStatusBadge(card, now, isInPenalty) {
  if (isInPenalty) {
    return {
      label: 'Петля наказания',
      cls: 'border-rose-500/50 bg-rose-500/20 text-rose-300',
    };
  }
  if (card.state === 'new' || card.reps === 0) {
    return {
      label: 'Новая',
      cls: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
    };
  }
  if (card.state === 'relearning' || (card.due && card.due <= now)) {
    return {
      label: 'Пора повторить',
      cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    };
  }
  return {
    label: 'В памяти',
    cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  };
}

export default function FsrsModule({ cards = [], onUpdateCard }) {
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Очередь текущей сессии (массив id карточек) и множество карточек в «Петле наказания»
  const [sessionQueue, setSessionQueue] = useState(() => {
    const now = Date.now();
    const dueIds = cards
      .filter((c) => c.state === 'new' || !c.due || c.due <= now)
      .map((c) => c.id);
    return dueIds.length > 0 ? dueIds : cards.map((c) => c.id);
  });
  const [penaltyIds, setPenaltyIds] = useState([]);
  const [sessionCompletedCount, setSessionCompletedCount] = useState(0);

  // Локальное состояние текущей активной карточки
  const activeCardId = sessionQueue[0] || null;
  const activeCard = useMemo(
    () => cards.find((c) => c.id === activeCardId) || null,
    [cards, activeCardId]
  );

  const [boardFen, setBoardFen] = useState(activeCard ? activeCard.fen : new Chess().fen());
  const [stepIdx, setStepIdx] = useState(0);
  const [lastMove, setLastMove] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [hadMistake, setHadMistake] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [feedback, setFeedback] = useState({
    type: 'info',
    text: 'Найдите точное продолжение на доске.',
  });

  // Обновляем метку времени раз в минуту для точного retrievability
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  // Сброс позиции при переключении активной карточки
  const loadCardState = useCallback((card) => {
    if (!card) return;
    setBoardFen(card.fen);
    setStepIdx(0);
    setLastMove(null);
    setShowHint(false);
    setHadMistake(false);
    setIsSolved(false);
    setIsReplying(false);
    setFeedback({
      type: 'info',
      text: card.prompt,
    });
  }, []);

  useEffect(() => {
    if (activeCard) {
      loadCardState(activeCard);
    }
  }, [activeCardId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Подсказка в виде стрелки на доске
  const hintArrows = useMemo(() => {
    if (!showHint || !activeCard || isSolved) return [];
    const expectedSan = activeCard.solution[stepIdx];
    if (!expectedSan) return [];
    const probe = new Chess(boardFen);
    try {
      const mv = probe.move(expectedSan);
      if (mv) return [{ from: mv.from, to: mv.to, color: 'amber' }];
    } catch {
      return [];
    }
    return [];
  }, [showHint, activeCard, isSolved, stepIdx, boardFen]);

  // Обработка хода пользователя на доске
  const handleBoardMove = ({ from, to, promotion, san }) => {
    if (!activeCard || isSolved || isReplying) return;
    const expectedSan = activeCard.solution[stepIdx];
    if (!expectedSan) return;

    const cleanPlayed = san.replace(/[+#]/g, '');
    const cleanExpected = expectedSan.replace(/[+#]/g, '');

    if (cleanPlayed !== cleanExpected) {
      setHadMistake(true);
      if (!penaltyIds.includes(activeCard.id)) {
        setPenaltyIds((prev) => [...prev, activeCard.id]);
      }
      setFeedback({
        type: 'error',
        text: `Ход ${san} неверен! Карточка попала в «Петлю наказания» и вернётся в этой сессии снова. Попробуйте ещё раз или используйте подсказку.`,
      });
      return;
    }

    // Верный ход!
    const c = new Chess(boardFen);
    const uMv = c.move({ from, to, promotion: promotion || 'q' });
    const nextFen = c.fen();
    setBoardFen(nextFen);
    setLastMove({ from: uMv.from, to: uMv.to });
    setShowHint(false);

    const nextIdx = stepIdx + 1;
    if (nextIdx >= activeCard.solution.length) {
      // Финальный ход решения выполнен
      setStepIdx(nextIdx);
      setIsSolved(true);
      setFeedback({
        type: hadMistake ? 'warning' : 'success',
        text: hadMistake
          ? `${activeCard.explanation} Поскольку была допущена ошибка, карточка останется в «Петле наказания» до чистого решения.`
          : `Безупречно! ${activeCard.explanation} Оцените лёгкость вспоминания для алгоритма FSRS.`,
      });
      return;
    }

    // Автоматический ответ соперника
    setIsReplying(true);
    setFeedback({
      type: 'success',
      text: `Верный ход ${san}! Продолжайте комбинацию...`,
    });

    setTimeout(() => {
      const replySan = activeCard.solution[nextIdx];
      const replyChess = new Chess(nextFen);
      try {
        const rMv = replyChess.move(replySan);
        if (rMv) {
          setBoardFen(replyChess.fen());
          setLastMove({ from: rMv.from, to: rMv.to });
        }
      } catch {
        // Игнорируем
      }
      const afterReplyIdx = nextIdx + 1;
      setStepIdx(afterReplyIdx);
      setIsReplying(false);
      if (afterReplyIdx >= activeCard.solution.length) {
        setIsSolved(true);
      }
    }, 440);
  };

  // Применение оценки FSRS (1=Снова/Петля, 2=Трудно, 3=Хорошо, 4=Легко)
  const handleRateCard = (rating) => {
    if (!activeCard) return;
    const now = Date.now();
    const effectiveRating = hadMistake ? 1 : rating;
    const updated = scheduleFsrsCard(activeCard, effectiveRating, now);
    if (onUpdateCard) {
      onUpdateCard(updated);
    }

    const restQueue = sessionQueue.slice(1);

    if (effectiveRating === 1) {
      // «Петля наказания»: карточка возвращается в конец очереди текущей сессии!
      const nextQueue = [...restQueue, activeCard.id];
      setSessionQueue(nextQueue);
      if (!penaltyIds.includes(activeCard.id)) {
        setPenaltyIds((prev) => [...prev, activeCard.id]);
      }
      // Если эта карточка была единственной в очереди — сразу перезагружаем её позицию
      if (nextQueue[0] === activeCard.id) {
        loadCardState(updated);
      }
    } else {
      // Карточка успешно пройдена без ошибок! Убираем из «Петли наказания» и очереди
      setPenaltyIds((prev) => prev.filter((id) => id !== activeCard.id));
      setSessionQueue(restQueue);
      setSessionCompletedCount((c) => c + 1);
    }
    setNowTick(now);
  };

  // Запуск полной сессии повторения по всем карточкам
  const startFullSession = () => {
    const allIds = cards.map((c) => c.id);
    setSessionQueue(allIds);
    setPenaltyIds([]);
    setSessionCompletedCount(0);
    if (cards[0]) {
      loadCardState(cards[0]);
    }
  };

  // Переход к конкретной карточке из списка колоды
  const jumpToCard = (cardId) => {
    const without = sessionQueue.filter((id) => id !== cardId);
    setSessionQueue([cardId, ...without]);
    const target = cards.find((c) => c.id === cardId);
    if (target) loadCardState(target);
  };

  // Общая статистика колоды
  const deckStats = useMemo(() => {
    const now = nowTick;
    let totalR = 0;
    let reviewedCount = 0;
    let dueCount = 0;

    for (const c of cards) {
      if (c.state === 'new' || !c.due || c.due <= now) {
        dueCount += 1;
      }
      if (c.reps > 0) {
        totalR += calculateRetrievability(c, now);
        reviewedCount += 1;
      }
    }

    const avgRetentionPct =
      reviewedCount > 0 ? Math.round((totalR / reviewedCount) * 100) : 0;

    return {
      total: cards.length,
      dueCount,
      reviewedCount,
      avgRetentionPct,
    };
  }, [cards, nowTick]);

  const activeIntervals = useMemo(
    () => (activeCard ? previewIntervals(activeCard, nowTick) : null),
    [activeCard, nowTick]
  );

  const activeRetrievabilityPct = activeCard
    ? Math.round(calculateRetrievability(activeCard, nowTick) * 100)
    : 0;

  return (
    <div className="space-y-4">
      {/* Верхняя сводка FSRS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            В очереди сессии
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {sessionQueue.length}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {deckStats.total} карт.
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Средняя память (R)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-400">
            {deckStats.reviewedCount > 0 ? `${deckStats.avgRetentionPct}%` : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Петля наказания
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Flame
              className={`h-5 w-5 ${
                penaltyIds.length > 0 ? 'text-rose-400' : 'text-slate-600'
              }`}
            />
            <span
              className={`text-2xl font-extrabold ${
                penaltyIds.length > 0 ? 'text-rose-400' : 'text-slate-300'
              }`}
            >
              {penaltyIds.length}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Чисто пройдено
          </p>
          <p className="mt-1 text-2xl font-extrabold text-amber-300">
            {sessionCompletedCount}
          </p>
        </div>
      </div>

      {/* Основная рабочая область: Тренировка слева + Колода карточек справа */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Левая/центральная часть: активная карточка */}
        <div className="xl:col-span-7">
          {!activeCard ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-10 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="text-xl font-extrabold text-white">
                Сессия FSRS полностью завершена!
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-300">
                Все карточки отработаны без ошибок, а интервалы следующего повторения пересчитаны алгоритмом FSRS. Петля наказания пуста!
              </p>
              <button
                type="button"
                onClick={startFullSession}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <Play className="h-4 w-4" />
                Повторить все {cards.length} карточек вне очереди
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Заголовок активной карточки и индикатор памяти */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        {activeCard.category}
                      </span>
                      {(penaltyIds.includes(activeCard.id) || hadMistake) && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                          <Flame className="h-3 w-3" />
                          Петля наказания
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-white">
                      {activeCard.title}
                    </h2>
                  </div>

                  {/* Индикатор Retrievability */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Память (Retrievability)
                    </p>
                    <p className="font-mono text-base font-extrabold text-emerald-400">
                      {activeCard.reps > 0 ? `${activeRetrievabilityPct}%` : 'Новая'}
                    </p>
                  </div>
                </div>

                {/* Прогресс-бар памяти (R) */}
                <div className="mt-3 space-y-1">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        activeRetrievabilityPct >= 80
                          ? 'bg-emerald-400'
                          : activeRetrievabilityPct >= 50
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                      }`}
                      style={{
                        width: `${
                          activeCard.reps > 0 ? Math.max(6, activeRetrievabilityPct) : 10
                        }%`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>
                      Стабильность S:{' '}
                      <strong className="text-slate-200">
                        {activeCard.stability || 0} дн.
                      </strong>
                    </span>
                    <span>
                      Сложность D:{' '}
                      <strong className="text-slate-200">
                        {activeCard.difficulty?.toFixed(1) || '5.0'} / 10
                      </strong>
                    </span>
                    <span>
                      Повторений:{' '}
                      <strong className="text-slate-200">{activeCard.reps}</strong> (ошибок:{' '}
                      {activeCard.lapses})
                    </span>
                  </div>
                </div>
              </div>

              {/* Шахматная доска */}
              <ChessBoard
                fen={boardFen}
                orientation={activeCard.side}
                interactive={!isSolved && !isReplying}
                allowedColor={activeCard.side}
                lastMove={lastMove}
                arrows={hintArrows}
                onMove={handleBoardMove}
                sizeClass="max-w-[500px]"
              />

              {/* Сообщение и подсказка */}
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  feedback.type === 'error'
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
                    : feedback.type === 'warning'
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-100'
                    : feedback.type === 'success'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                    : 'border-slate-800 bg-slate-900/80 text-slate-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {feedback.type === 'error' ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  ) : (
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  <p className="leading-relaxed">{feedback.text}</p>
                </div>
              </div>

              {showHint && !isSolved && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <strong className="text-amber-300">Подсказка:</strong>{' '}
                  {activeCard.hint}
                </div>
              )}

              {/* Кнопки действий до решения или кнопки оценок FSRS после решения */}
              {!isSolved ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">
                    Ход {activeCard.side === 'w' ? 'белых' : 'чёрных'} • Шаг{' '}
                    {Math.floor(stepIdx / 2) + 1} из{' '}
                    {Math.ceil(activeCard.solution.length / 2)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                    >
                      <Lightbulb className="h-4 w-4" />
                      Подсказка
                    </button>
                    <button
                      type="button"
                      onClick={() => loadCardState(activeCard)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Сбросить ход
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-300">
                    {hadMistake
                      ? 'В этой карточке была ошибка — срабатывает «Петля наказания»:'
                      : 'Оцените, насколько уверенно вы нашли решение (FSRS рассчитает следующий интервал):'}
                  </p>

                  {hadMistake ? (
                    <button
                      type="button"
                      onClick={() => handleRateCard(1)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/60 bg-rose-500/20 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/30"
                    >
                      <Flame className="h-4 w-4 text-rose-400" />
                      Вернуть в «Петлю наказания» (Снова в этой сессии)
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {[
                        {
                          rating: 1,
                          label: 'Снова',
                          cls: 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
                        },
                        {
                          rating: 2,
                          label: 'Трудно',
                          cls: 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
                        },
                        {
                          rating: 3,
                          label: 'Хорошо',
                          cls: 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30',
                        },
                        {
                          rating: 4,
                          label: 'Легко',
                          cls: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25',
                        },
                      ].map((btn) => (
                        <button
                          key={btn.rating}
                          type="button"
                          onClick={() => handleRateCard(btn.rating)}
                          className={`flex flex-col items-center rounded-xl border px-3 py-2.5 transition ${btn.cls}`}
                        >
                          <span className="text-xs font-bold">{btn.label}</span>
                          <span className="mt-0.5 font-mono text-[10px] opacity-85">
                            {activeIntervals?.[btn.rating]}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Правая колонка: вся колода FSRS (6 карточек) с процентами памяти */}
        <div className="space-y-3 xl:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Колода FSRS ({cards.length} карточек)
                </h3>
              </div>
              <button
                type="button"
                onClick={startFullSession}
                className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                Повторить все
              </button>
            </div>

            <div className="space-y-2">
              {cards.map((card) => {
                const isActive = card.id === activeCardId;
                const inPenalty = penaltyIds.includes(card.id);
                const rPct = Math.round(calculateRetrievability(card, nowTick) * 100);
                const badge = getCardStatusBadge(card, nowTick, inPenalty);

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => jumpToCard(card.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isActive
                        ? 'border-emerald-500/60 bg-emerald-500/15 shadow-sm'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {card.title}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-slate-400">
                      <span>{card.category}</span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Brain className="h-3 w-3 text-emerald-400" />
                        {card.reps > 0 ? `R: ${rPct}%` : 'R: —'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3 text-amber-400" />
                        {card.lastIntervalDays !== undefined
                          ? formatInterval(card.lastIntervalDays)
                          : 'Новая'}
                      </span>
                    </div>

                    {/* Мини-шкала памяти */}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          inPenalty
                            ? 'bg-rose-500'
                            : rPct >= 80
                            ? 'bg-emerald-400'
                            : rPct >= 50
                            ? 'bg-amber-400'
                            : 'bg-cyan-400'
                        }`}
                        style={{
                          width: `${card.reps > 0 ? Math.max(8, rPct) : 6}%`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Пояснение механики FSRS и Петли наказания */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] leading-relaxed text-slate-400">
              <p className="font-semibold text-slate-200 mb-1">
                Как работает FSRS + «Петля наказания»:
              </p>
              <p>
                Алгоритм FSRS вычисляет вероятность вспоминания{' '}
                <span className="font-mono text-emerald-300">R(t, S)</span> и подбирает оптимальный интервал до следующего повторения. Если вы ошибаетесь ходом или выбираете «Снова», карточка попадает в{' '}
                <span className="font-semibold text-rose-300">Петлю наказания</span> и будет возвращаться в текущую сессию, пока не будет решена чисто с первой попытки.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}