import { useState, type DragEvent } from 'react';
import type { Color, PieceSymbol, Square } from 'chess.js';
import type { BoardTheme, CoordinateMode, PieceStyleId } from '../types/chess';
import { ChessPiece } from './ChessPiece';

export interface BoardCell {
  square: Square;
  piece: { type: PieceSymbol; color: Color } | null;
}

interface ChessBoardProps {
  cells: BoardCell[][]; // 8x8 matrix in visual top-to-bottom, left-to-right order
  files: string[];
  ranks: string[];
  theme: BoardTheme;
  pieceStyle: PieceStyleId;
  coordMode: CoordinateMode;
  selectedSquare: Square | null;
  legalTargets: Set<Square>;
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  isEditorMode: boolean;
  pendingPromotion: { from: Square; to: Square; color: Color } | null;
  onSquareClick: (square: Square) => void;
  onPieceDrop: (from: Square, to: Square) => void;
  onSelectPromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onCancelPromotion: () => void;
}

export function ChessBoard({
  cells,
  files,
  ranks,
  theme,
  pieceStyle,
  coordMode,
  selectedSquare,
  legalTargets,
  lastMove,
  checkSquare,
  isEditorMode,
  pendingPromotion,
  onSquareClick,
  onPieceDrop,
  onSelectPromotion,
  onCancelPromotion,
}: ChessBoardProps) {
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const [dragOver, setDragOver] = useState<Square | null>(null);

  const showTopBottomFrame = coordMode === 'frame-all';
  const showBottomFrame = coordMode === 'frame-all' || coordMode === 'frame-bl';
  const showLeftFrame = coordMode === 'frame-all' || coordMode === 'frame-bl';
  const showRightFrame = coordMode === 'frame-all';
  const showInsideCoords = coordMode === 'inside';

  const handleDragStart = (e: DragEvent<HTMLDivElement>, square: Square) => {
    if (isEditorMode) return;
    setDragFrom(square);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', square);
    // Also trigger click selection so legal moves highlight during drag
    if (selectedSquare !== square) {
      onSquareClick(square);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLButtonElement>, square: Square) => {
    if (isEditorMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOver !== square) {
      setDragOver(square);
    }
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>, toSquare: Square) => {
    if (isEditorMode) return;
    e.preventDefault();
    const source = (e.dataTransfer.getData('text/plain') as Square) || dragFrom;
    setDragFrom(null);
    setDragOver(null);
    if (source && source !== toSquare) {
      onPieceDrop(source, toSquare);
    }
  };

  const handleDragEnd = () => {
    setDragFrom(null);
    setDragOver(null);
  };

  return (
    <div
      className={`relative select-none rounded-2xl transition-colors duration-200 ${
        theme.hasWoodGrain && coordMode !== 'inside' ? 'wood-grain-overlay' : ''
      }`}
      style={{
        backgroundColor: coordMode === 'inside' ? theme.surfaceBg : theme.frameBg,
        border: `1.5px solid ${coordMode === 'inside' ? theme.borderColor : theme.frameOuterBorder}`,
        padding:
          coordMode === 'frame-all'
            ? 'clamp(6px, 1.4vw, 12px)'
            : coordMode === 'frame-bl'
              ? 'clamp(8px, 1.6vw, 14px) clamp(8px, 1.6vw, 14px) clamp(6px, 1.2vw, 10px) clamp(6px, 1.2vw, 10px)'
              : 'clamp(6px, 1.2vw, 10px)',
        boxShadow: theme.isDark
          ? '0 20px 44px -16px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06)'
          : '0 22px 46px -22px rgba(48, 30, 14, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
      }}
    >
      {/* Top file letters (a-h) */}
      {showTopBottomFrame && (
        <div
          className="grid items-center"
          style={{
            gridTemplateColumns: `${showLeftFrame ? 'clamp(20px, 3vw, 28px)' : '0px'} repeat(8, minmax(0, 1fr)) ${
              showRightFrame ? 'clamp(20px, 3vw, 28px)' : '0px'
            }`,
            marginBottom: '4px',
          }}
          aria-hidden="true"
        >
          <div />
          {files.map((file) => (
            <div
              key={`top-${file}`}
              className="text-center font-mono text-[11px] sm:text-xs font-semibold tracking-wider uppercase"
              style={{ color: theme.frameCoordText }}
            >
              {file}
            </div>
          ))}
          <div />
        </div>
      )}

      {/* Middle row: left ranks + 8x8 board + right ranks */}
      <div
        className="grid items-stretch"
        style={{
          gridTemplateColumns: `${showLeftFrame ? 'clamp(20px, 3vw, 28px)' : '0px'} minmax(0, 1fr) ${
            showRightFrame ? 'clamp(20px, 3vw, 28px)' : '0px'
          }`,
        }}
      >
        {/* Left rank numbers (8-1) */}
        {showLeftFrame ? (
          <div className="grid grid-rows-8 pr-1.5" aria-hidden="true">
            {ranks.map((rank) => (
              <div
                key={`left-${rank}`}
                className="flex items-center justify-center font-mono text-[11px] sm:text-xs font-semibold tabular-nums"
                style={{ color: theme.frameCoordText }}
              >
                {rank}
              </div>
            ))}
          </div>
        ) : (
          <div />
        )}

        {/* 8x8 Chessboard Grid */}
        <div
          className="relative aspect-square w-full overflow-hidden rounded-[4px]"
          style={{
            border: `1.5px solid ${theme.frameInnerBorder}`,
            boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
          }}
        >
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
            {cells.map((row, rowIndex) =>
              row.map((cell, colIndex) => {
                const isLight = (rowIndex + colIndex) % 2 === 0;
                const isSelected = selectedSquare === cell.square;
                const isLegal = legalTargets.has(cell.square);
                const isLastMove =
                  lastMove !== null && (lastMove.from === cell.square || lastMove.to === cell.square);
                const isCheck = checkSquare === cell.square;
                const isDropTarget = dragOver === cell.square;

                let bgColor = isLight ? theme.lightSquare : theme.darkSquare;
                if (isLastMove) {
                  bgColor = isLight ? theme.lastMoveLight : theme.lastMoveDark;
                }

                const coordColor = isLight ? theme.lightCoordOnSquare : theme.darkCoordOnSquare;
                const isBottomEdge = rowIndex === 7;
                const isLeftEdge = colIndex === 0;

                return (
                  <button
                    key={cell.square}
                    type="button"
                    onClick={() => onSquareClick(cell.square)}
                    onDragOver={(e) => handleDragOver(e, cell.square)}
                    onDragLeave={() => setDragOver((prev) => (prev === cell.square ? null : prev))}
                    onDrop={(e) => handleDrop(e, cell.square)}
                    aria-label={`Клетка ${cell.square}${cell.piece ? '' : ', пустая'}`}
                    className="relative flex items-center justify-center w-full h-full p-0 border-0 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amber-500 transition-[filter] duration-150"
                    style={{
                      backgroundColor: bgColor,
                      cursor: isEditorMode
                        ? 'crosshair'
                        : cell.piece || isLegal
                          ? 'pointer'
                          : 'default',
                    }}
                  >
                    {/* Selected overlay */}
                    {isSelected && (
                      <span
                        className="pointer-events-none absolute inset-0"
                        style={{ backgroundColor: theme.selectedSquare }}
                      />
                    )}

                    {/* Drag-over highlight */}
                    {isDropTarget && (
                      <span
                        className="pointer-events-none absolute inset-0 ring-3 ring-inset"
                        style={{ boxShadow: `inset 0 0 0 3px ${theme.accentBg}` }}
                      />
                    )}

                    {/* Check glow */}
                    {isCheck && (
                      <span
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: `radial-gradient(circle, ${theme.checkHighlight} 0%, rgba(196,48,43,0.18) 68%, transparent 100%)`,
                        }}
                      />
                    )}

                    {/* Inside-square coordinate labels (when coordMode === 'inside') */}
                    {showInsideCoords && isLeftEdge && (
                      <span
                        className="pointer-events-none absolute top-0.5 left-1 font-mono text-[10px] sm:text-[11px] font-semibold leading-none tabular-nums"
                        style={{ color: coordColor }}
                        aria-hidden="true"
                      >
                        {ranks[rowIndex]}
                      </span>
                    )}
                    {showInsideCoords && isBottomEdge && (
                      <span
                        className="pointer-events-none absolute bottom-0.5 right-1 font-mono text-[10px] sm:text-[11px] font-semibold leading-none"
                        style={{ color: coordColor }}
                        aria-hidden="true"
                      >
                        {files[colIndex]}
                      </span>
                    )}

                    {/* Legal move marker: dot for empty square, ring for capture */}
                    {isLegal && !cell.piece && (
                      <span
                        className="pointer-events-none z-10 rounded-full"
                        style={{
                          width: '30%',
                          height: '30%',
                          backgroundColor: theme.legalDot,
                        }}
                      />
                    )}
                    {isLegal && cell.piece && (
                      <span
                        className="pointer-events-none absolute inset-[6%] z-10 rounded-full"
                        style={{
                          border: `4px solid ${theme.legalCaptureRing}`,
                        }}
                      />
                    )}

                    {/* Chess piece */}
                    {cell.piece && (
                      <div
                        draggable={!isEditorMode}
                        onDragStart={(e) => handleDragStart(e, cell.square)}
                        onDragEnd={handleDragEnd}
                        className={`relative z-10 w-[86%] h-[86%] transition-transform duration-150 ${
                          dragFrom === cell.square ? 'opacity-40 scale-95' : 'hover:scale-[1.04]'
                        }`}
                      >
                        <ChessPiece
                          type={cell.piece.type}
                          color={cell.piece.color}
                          theme={theme}
                          pieceStyle={pieceStyle}
                        />
                      </div>
                    )}
                  </button>
                );
              }),
            )}
          </div>

          {/* Pawn Promotion Picker Overlay */}
          {pendingPromotion && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center p-4"
              style={{ backgroundColor: 'rgba(20, 14, 10, 0.62)' }}
              onClick={onCancelPromotion}
            >
              <div
                className="rounded-xl p-4 sm:p-5 shadow-2xl max-w-xs w-full"
                style={{
                  backgroundColor: theme.surfaceBg,
                  border: `1px solid ${theme.borderColor}`,
                  color: theme.textPrimary,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <p className="font-serif text-base font-semibold text-center mb-3">
                  Превращение пешки
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {(['q', 'r', 'b', 'n'] as const).map((pieceCode) => {
                    const labels = { q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь' };
                    return (
                      <button
                        key={pieceCode}
                        type="button"
                        onClick={() => onSelectPromotion(pieceCode)}
                        className="flex flex-col items-center gap-1 p-2 rounded-lg transition-transform duration-150 hover:scale-105 cursor-pointer"
                        style={{
                          backgroundColor: theme.surfaceMutedBg,
                          border: `1px solid ${theme.borderColor}`,
                        }}
                      >
                        <div className="w-10 h-10 sm:w-11 sm:h-11">
                          <ChessPiece
                            type={pieceCode}
                            color={pendingPromotion.color}
                            theme={theme}
                            pieceStyle={pieceStyle}
                          />
                        </div>
                        <span className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>
                          {labels[pieceCode]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right rank numbers (8-1) */}
        {showRightFrame ? (
          <div className="grid grid-rows-8 pl-1.5" aria-hidden="true">
            {ranks.map((rank) => (
              <div
                key={`right-${rank}`}
                className="flex items-center justify-center font-mono text-[11px] sm:text-xs font-semibold tabular-nums"
                style={{ color: theme.frameCoordText }}
              >
                {rank}
              </div>
            ))}
          </div>
        ) : (
          <div />
        )}
      </div>

      {/* Bottom file letters (a-h) */}
      {showBottomFrame && (
        <div
          className="grid items-center"
          style={{
            gridTemplateColumns: `${showLeftFrame ? 'clamp(20px, 3vw, 28px)' : '0px'} repeat(8, minmax(0, 1fr)) ${
              showRightFrame ? 'clamp(20px, 3vw, 28px)' : '0px'
            }`,
            marginTop: '4px',
          }}
          aria-hidden="true"
        >
          <div />
          {files.map((file) => (
            <div
              key={`bottom-${file}`}
              className="text-center font-mono text-[11px] sm:text-xs font-semibold tracking-wider uppercase"
              style={{ color: theme.frameCoordText }}
            >
              {file}
            </div>
          ))}
          <div />
        </div>
      )}
    </div>
  );
}
