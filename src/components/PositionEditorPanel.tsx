import type { Color, PieceSymbol } from 'chess.js';
import { Eraser, Play, RotateCcw, Trash2 } from 'lucide-react';
import type { BoardTheme, PieceStyleId } from '../types/chess';
import { ChessPiece } from './ChessPiece';

export type EditorBrush = { type: PieceSymbol; color: Color } | 'erase';

interface PositionEditorPanelProps {
  theme: BoardTheme;
  pieceStyle: PieceStyleId;
  activeBrush: EditorBrush;
  editorTurn: Color;
  editorError: string | null;
  onSelectBrush: (brush: EditorBrush) => void;
  onChangeTurn: (turn: Color) => void;
  onResetStandard: () => void;
  onClearBoard: () => void;
  onApplyPosition: () => void;
}

const PIECE_ORDER: PieceSymbol[] = ['k', 'q', 'r', 'b', 'n', 'p'];

export function PositionEditorPanel({
  theme,
  pieceStyle,
  activeBrush,
  editorTurn,
  editorError,
  onSelectBrush,
  onChangeTurn,
  onResetStandard,
  onClearBoard,
  onApplyPosition,
}: PositionEditorPanelProps) {
  const isBrushActive = (type: PieceSymbol, color: Color) =>
    activeBrush !== 'erase' && activeBrush.type === type && activeBrush.color === color;

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
        Выберите фигуру ниже и нажимайте на клетки доски, чтобы расставить свою позицию. Повторное нажатие тем же инструментом уберёт фигуру.
      </p>

      {/* White pieces */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Белые фигуры
        </p>
        <div className="grid grid-cols-6 gap-1.5">
          {PIECE_ORDER.map((type) => {
            const active = isBrushActive(type, 'w');
            return (
              <button
                key={`w-${type}`}
                type="button"
                onClick={() => onSelectBrush({ type, color: 'w' })}
                className="aspect-square p-1.5 rounded-lg transition-transform duration-150 hover:scale-105 cursor-pointer"
                style={{
                  backgroundColor: active ? theme.accentSoftBg : theme.surfaceMutedBg,
                  border: `1.5px solid ${active ? theme.accentBg : theme.borderColor}`,
                }}
                aria-label={`Выбрать белую фигуру ${type}`}
              >
                <ChessPiece type={type} color="w" theme={theme} pieceStyle={pieceStyle} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Black pieces */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Чёрные фигуры
        </p>
        <div className="grid grid-cols-6 gap-1.5">
          {PIECE_ORDER.map((type) => {
            const active = isBrushActive(type, 'b');
            return (
              <button
                key={`b-${type}`}
                type="button"
                onClick={() => onSelectBrush({ type, color: 'b' })}
                className="aspect-square p-1.5 rounded-lg transition-transform duration-150 hover:scale-105 cursor-pointer"
                style={{
                  backgroundColor: active ? theme.accentSoftBg : theme.surfaceMutedBg,
                  border: `1.5px solid ${active ? theme.accentBg : theme.borderColor}`,
                }}
                aria-label={`Выбрать чёрную фигуру ${type}`}
              >
                <ChessPiece type={type} color="b" theme={theme} pieceStyle={pieceStyle} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Eraser */}
      <button
        type="button"
        onClick={() => onSelectBrush('erase')}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
        style={{
          backgroundColor: activeBrush === 'erase' ? theme.accentSoftBg : theme.surfaceMutedBg,
          border: `1.5px solid ${activeBrush === 'erase' ? theme.accentBg : theme.borderColor}`,
          color: activeBrush === 'erase' ? theme.accentSoftText : theme.textPrimary,
        }}
      >
        <Eraser className="w-3.5 h-3.5" />
        Ластик (удалять фигуры с клеток)
      </button>

      {/* Side to move */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Чей ход
        </p>
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-lg"
          style={{ backgroundColor: theme.surfaceMutedBg }}
        >
          {(
            [
              { id: 'w', label: 'Ход белых' },
              { id: 'b', label: 'Ход чёрных' },
            ] as const
          ).map((side) => {
            const active = editorTurn === side.id;
            return (
              <button
                key={side.id}
                type="button"
                onClick={() => onChangeTurn(side.id)}
                className="py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? theme.surfaceBg : 'transparent',
                  color: active ? theme.textPrimary : theme.textMuted,
                  boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                {side.label}
              </button>
            );
          })}
        </div>
      </div>

      {editorError && (
        <div
          role="alert"
          className="rounded-lg px-3 py-2 text-xs leading-relaxed"
          style={{
            backgroundColor: theme.isDark ? 'rgba(185, 42, 42, 0.2)' : '#FDECEC',
            border: `1px solid ${theme.isDark ? 'rgba(220, 76, 70, 0.45)' : '#F2B8B5'}`,
            color: theme.isDark ? '#FCA5A5' : '#8C1D18',
          }}
        >
          {editorError}
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2 pt-2" style={{ borderTop: `1px solid ${theme.borderColor}` }}>
        <button
          type="button"
          onClick={onResetStandard}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: theme.surfaceMutedBg,
            border: `1px solid ${theme.borderColor}`,
            color: theme.textPrimary,
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Начальная
        </button>
        <button
          type="button"
          onClick={onClearBoard}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: theme.surfaceMutedBg,
            border: `1px solid ${theme.borderColor}`,
            color: theme.textPrimary,
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Очистить
        </button>
      </div>

      <button
        type="button"
        onClick={onApplyPosition}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
        style={{
          backgroundColor: theme.accentBg,
          color: theme.accentText,
        }}
      >
        <Play className="w-3.5 h-3.5" />
        Применить позицию и играть
      </button>
    </div>
  );
}
