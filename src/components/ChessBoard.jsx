import React, { useMemo, useState, useEffect } from 'react';
import { Chess } from 'chess.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

/**
 * Встроенные векторные SVG-фигуры (классический стиль Staunton, 100% оффлайн).
 */
export function ChessPieceSvg({ type, color, className = 'w-full h-full' }) {
  const isWhite = color === 'w';
  const fill = isWhite ? '#f8fafc' : '#1e293b';
  const stroke = isWhite ? '#0f172a' : '#020617';
  const detailStroke = isWhite ? '#0f172a' : '#e2e8f0';

  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {!isWhite && (
            <path
              d="M15 36.5h15"
              fill="none"
              stroke={detailStroke}
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.55"
            />
          )}
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
            <path d="M34 14l-3 3H14l-3-3" />
            <path d="M31 17v12.5H14V17" />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          </g>
          <path
            d="M14 17h17M14 29.5h17M12 35.5h21"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.15"
            opacity={isWhite ? 0.65 : 0.55}
          />
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          </g>
          <circle cx="15" cy="15.5" r="1.2" fill={detailStroke} />
          <path
            d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z"
            fill={detailStroke}
            opacity={isWhite ? 0.15 : 0.35}
          />
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            <circle cx="22.5" cy="8" r="2.5" />
          </g>
          <path
            d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="14" cy="9" r="2.5" />
            <circle cx="22.5" cy="8" r="2.5" />
            <circle cx="31" cy="9" r="2.5" />
            <circle cx="39" cy="12" r="2.5" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          </g>
          <path
            d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.3"
            opacity={isWhite ? 0.75 : 0.65}
          />
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22.5 11.63V6M20 8h5" fill="none" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          </g>
          <path
            d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.3"
            opacity={isWhite ? 0.8 : 0.65}
          />
        </svg>
      );

    default:
      return null;
  }
}

function squareToCoords(square, orientation) {
  const fileIdx = FILES.indexOf(square[0]);
  const rankIdx = RANKS.indexOf(square[1]);
  if (fileIdx === -1 || rankIdx === -1) return null;
  const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
  return {
    x: col * 12.5 + 6.25,
    y: row * 12.5 + 6.25,
  };
}

const HIGHLIGHT_COLOR_CLASSES = {
  emerald: 'ring-inset ring-4 ring-emerald-400/90 bg-emerald-500/35',
  amber: 'ring-inset ring-4 ring-amber-400/90 bg-amber-500/35',
  rose: 'ring-inset ring-4 ring-rose-400/90 bg-rose-500/35',
  cyan: 'ring-inset ring-4 ring-cyan-400/90 bg-cyan-500/35',
};

export default function ChessBoard({
  fen,
  orientation = 'w',
  interactive = true,
  allowedColor = null,
  lastMove = null,
  arrows = [],
  highlightSquares = {},
  onMove,
  showCoordinates = true,
  sizeClass = 'max-w-[540px]',
}) {
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [dragFrom, setDragFrom] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);

  // При смене позиции сбрасываем локальное выделение
  useEffect(() => {
    setSelectedSquare(null);
    setDragFrom(null);
    setPendingPromotion(null);
  }, [fen]);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const boardMatrix = chess.board();
  const activeTurn = chess.turn();
  const inCheck = chess.isCheck();

  const checkedKingSquare = useMemo(() => {
    if (!inCheck) return null;
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const piece = boardMatrix[r][c];
        if (piece && piece.type === 'k' && piece.color === activeTurn) {
          return `${FILES[c]}${RANKS[r]}`;
        }
      }
    }
    return null;
  }, [inCheck, boardMatrix, activeTurn]);

  const legalMovesFromSelected = useMemo(() => {
    if (!selectedSquare || !interactive) return [];
    try {
      return chess.moves({ square: selectedSquare, verbose: true });
    } catch {
      return [];
    }
  }, [chess, selectedSquare, interactive]);

  const legalTargetMap = useMemo(() => {
    const map = {};
    for (const m of legalMovesFromSelected) {
      map[m.to] = m;
    }
    return map;
  }, [legalMovesFromSelected]);

  const canSelectPiece = (piece) => {
    if (!interactive || !piece) return false;
    if (piece.color !== activeTurn) return false;
    if (allowedColor && piece.color !== allowedColor) return false;
    return true;
  };

  const attemptMove = (from, to) => {
    if (!interactive || !onMove) return false;
    let candidates = [];
    try {
      candidates = chess
        .moves({ square: from, verbose: true })
        .filter((m) => m.to === to);
    } catch {
      return false;
    }
    if (candidates.length === 0) return false;

    const isPromotion = candidates.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      setPendingPromotion({ from, to, color: activeTurn });
      setSelectedSquare(null);
      return true;
    }

    const moveObj = candidates[0];
    setSelectedSquare(null);
    setDragFrom(null);
    onMove({
      from: moveObj.from,
      to: moveObj.to,
      promotion: undefined,
      san: moveObj.san,
    });
    return true;
  };

  const handlePromotionChoice = (promoPiece) => {
    if (!pendingPromotion || !onMove) return;
    const { from, to } = pendingPromotion;
    const candidates = chess
      .moves({ square: from, verbose: true })
      .filter((m) => m.to === to && m.promotion === promoPiece);
    const moveObj = candidates[0];
    setPendingPromotion(null);
    if (moveObj) {
      onMove({
        from: moveObj.from,
        to: moveObj.to,
        promotion: promoPiece,
        san: moveObj.san,
      });
    }
  };

  const handleSquareClick = (square, piece) => {
    if (!interactive) return;

    if (selectedSquare && legalTargetMap[square]) {
      attemptMove(selectedSquare, square);
      return;
    }

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (canSelectPiece(piece)) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  };

  const handleDragStart = (e, square, piece) => {
    if (!canSelectPiece(piece)) {
      e.preventDefault();
      return;
    }
    setDragFrom(square);
    setSelectedSquare(square);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', square);
    } catch {
      // Игнорируем ограничения мобильных браузеров
    }
  };

  const handleDrop = (e, targetSquare) => {
    e.preventDefault();
    const fromSquare = dragFrom || e.dataTransfer.getData('text/plain');
    setDragFrom(null);
    if (!fromSquare || fromSquare === targetSquare) return;
    attemptMove(fromSquare, targetSquare);
  };

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  return (
    <div className={`relative w-full ${sizeClass} mx-auto chess-no-select`}>
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border-2 border-slate-700/90 shadow-2xl shadow-black/60 bg-slate-900">
        {/* Сетка 8x8 */}
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {displayRanks.map((rank, rowIdx) =>
            displayFiles.map((file, colIdx) => {
              const square = `${file}${rank}`;
              const rIdx = RANKS.indexOf(rank);
              const fIdx = FILES.indexOf(file);
              const piece = boardMatrix[rIdx][fIdx];
              const isLight = (rIdx + fIdx) % 2 === 0;
              const isSelected = selectedSquare === square;
              const isLastMove =
                lastMove &&
                (lastMove.from === square || lastMove.to === square);
              const isLegalTarget = Boolean(legalTargetMap[square]);
              const isCheckedKing = checkedKingSquare === square;
              const customTone = highlightSquares[square];

              const baseBg = isLight
                ? 'bg-[#cbd5e1]'
                : 'bg-[#475569]';

              const coordColor = isLight ? 'text-slate-700' : 'text-slate-200';

              return (
                <div
                  key={square}
                  role="button"
                  tabIndex={interactive ? 0 : -1}
                  aria-label={`Клетка ${square}`}
                  onClick={() => handleSquareClick(square, piece)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSquareClick(square, piece);
                    }
                  }}
                  onDragOver={(e) => {
                    if (interactive) e.preventDefault();
                  }}
                  onDrop={(e) => handleDrop(e, square)}
                  className={`relative flex items-center justify-center transition-colors duration-100 ${baseBg} ${
                    interactive && (canSelectPiece(piece) || isLegalTarget)
                      ? 'cursor-pointer'
                      : 'cursor-default'
                  }`}
                >
                  {/* Подсветка последнего хода */}
                  {isLastMove && (
                    <div className="pointer-events-none absolute inset-0 bg-amber-400/35" />
                  )}

                  {/* Подсветка выбранной клетки */}
                  {isSelected && (
                    <div className="pointer-events-none absolute inset-0 bg-emerald-400/45 ring-2 ring-inset ring-emerald-300" />
                  )}

                  {/* Пользовательская подсветка (подсказки/ошибки) */}
                  {customTone && HIGHLIGHT_COLOR_CLASSES[customTone] && (
                    <div
                      className={`pointer-events-none absolute inset-0 ${HIGHLIGHT_COLOR_CLASSES[customTone]}`}
                    />
                  )}

                  {/* Подсветка короля под шахом */}
                  {isCheckedKing && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(244,63,94,0.85) 0%, rgba(225,29,72,0.45) 55%, transparent 80%)',
                      }}
                    />
                  )}

                  {/* Координаты ранга (левый край) */}
                  {showCoordinates && colIdx === 0 && (
                    <span
                      className={`pointer-events-none absolute left-0.5 top-0.5 text-[10px] font-bold leading-none opacity-80 ${coordColor}`}
                    >
                      {rank}
                    </span>
                  )}

                  {/* Координаты вертикали (нижний край) */}
                  {showCoordinates && rowIdx === 7 && (
                    <span
                      className={`pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-bold leading-none opacity-80 ${coordColor}`}
                    >
                      {file}
                    </span>
                  )}

                  {/* Индикатор легального хода (точка или кольцо взятия) */}
                  {isLegalTarget && !piece && (
                    <div className="pointer-events-none z-10 h-[28%] w-[28%] rounded-full bg-emerald-500/75 shadow-sm" />
                  )}
                  {isLegalTarget && piece && (
                    <div className="pointer-events-none absolute inset-[6%] z-10 rounded-full border-[4px] border-emerald-500/80" />
                  )}

                  {/* Шахматная фигура */}
                  {piece && (
                    <div
                      draggable={canSelectPiece(piece)}
                      onDragStart={(e) => handleDragStart(e, square, piece)}
                      onDragEnd={() => setDragFrom(null)}
                      className={`relative z-20 flex h-[88%] w-[88%] items-center justify-center transition-transform duration-100 ${
                        isSelected ? 'scale-105' : 'hover:scale-[1.03]'
                      }`}
                    >
                      <ChessPieceSvg
                        type={piece.type}
                        color={piece.color}
                        className="h-full w-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Слой SVG-стрелок поверх доски */}
        {arrows && arrows.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full"
          >
            <defs>
              <marker
                id="arrow-emerald"
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.7"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#10b981" />
              </marker>
              <marker
                id="arrow-amber"
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.7"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#f59e0b" />
              </marker>
              <marker
                id="arrow-cyan"
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.7"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#22d3ee" />
              </marker>
              <marker
                id="arrow-rose"
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.7"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#f43f5e" />
              </marker>
            </defs>

            {arrows.map((arrow, idx) => {
              const start = squareToCoords(arrow.from, orientation);
              const end = squareToCoords(arrow.to, orientation);
              if (!start || !end) return null;

              const dx = end.x - start.x;
              const dy = end.y - start.y;
              const dist = Math.hypot(dx, dy) || 1;
              const trimEnd = Math.min(3.4, dist * 0.35);
              const x2 = end.x - (dx / dist) * trimEnd;
              const y2 = end.y - (dy / dist) * trimEnd;

              const palette = {
                emerald: { stroke: '#10b981', marker: 'url(#arrow-emerald)' },
                amber: { stroke: '#f59e0b', marker: 'url(#arrow-amber)' },
                cyan: { stroke: '#22d3ee', marker: 'url(#arrow-cyan)' },
                rose: { stroke: '#f43f5e', marker: 'url(#arrow-rose)' },
              };
              const style = palette[arrow.color] || palette.emerald;

              return (
                <line
                  key={`${arrow.from}-${arrow.to}-${idx}`}
                  x1={start.x}
                  y1={start.y}
                  x2={x2}
                  y2={y2}
                  stroke={style.stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  opacity="0.86"
                  markerEnd={style.marker}
                />
              );
            })}
          </svg>
        )}

        {/* Диалог выбора фигуры при превращении пешки */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs">
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl">
              <p className="mb-3 text-center text-sm font-semibold text-slate-200">
                Превращение пешки
              </p>
              <div className="grid grid-cols-4 gap-2">
                {['q', 'r', 'b', 'n'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePromotionChoice(p)}
                    className="flex h-16 w-16 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 p-2 transition hover:border-emerald-400 hover:bg-slate-700"
                    title={
                      p === 'q'
                        ? 'Ферзь'
                        : p === 'r'
                        ? 'Ладья'
                        : p === 'b'
                        ? 'Слон'
                        : 'Конь'
                    }
                  >
                    <ChessPieceSvg type={p} color={pendingPromotion.color} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotion(null)}
                className="mt-3 w-full rounded-lg bg-slate-800 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-700 hover:text-slate-200"
              >
                Отмена
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}