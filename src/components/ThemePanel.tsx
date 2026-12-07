import { Check } from 'lucide-react';
import { BOARD_THEMES } from '../data/themes';
import type { BoardTheme, CoordinateMode, PieceStyleId, ThemeId } from '../types/chess';
import { ChessPiece } from './ChessPiece';

interface ThemePanelProps {
  theme: BoardTheme;
  pieceStyle: PieceStyleId;
  coordMode: CoordinateMode;
  onSelectTheme: (id: ThemeId) => void;
  onSelectPieceStyle: (style: PieceStyleId) => void;
  onSelectCoordMode: (mode: CoordinateMode) => void;
}

export function ThemePanel({
  theme,
  pieceStyle,
  coordMode,
  onSelectTheme,
  onSelectPieceStyle,
  onSelectCoordMode,
}: ThemePanelProps) {
  const coordOptions: Array<{ id: CoordinateMode; label: string; hint: string }> = [
    {
      id: 'frame-all',
      label: 'На рамке с 4 сторон',
      hint: 'Буквы сверху и снизу, цифры слева и справа — как на классической семейной доске',
    },
    {
      id: 'frame-bl',
      label: 'На рамке слева и снизу',
      hint: 'Традиционная лаконичная подпись вдоль левого и нижнего краёв',
    },
    {
      id: 'inside',
      label: 'Внутри крайних клеток',
      hint: 'Компактный вид без широкой рамки — максимум площади под клетки',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Board Themes */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Тема доски и оформления
        </p>
        <div className="space-y-2">
          {BOARD_THEMES.map((item) => {
            const isActive = item.id === theme.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTheme(item.id)}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer"
                style={{
                  backgroundColor: isActive ? theme.accentSoftBg : theme.surfaceMutedBg,
                  border: `1.5px solid ${isActive ? theme.accentBg : theme.borderColor}`,
                }}
              >
                {/* Mini 2x2 chessboard preview with frame */}
                <div
                  className="w-11 h-11 rounded-lg p-1 shrink-0 shadow-xs"
                  style={{
                    backgroundColor: item.frameBg,
                    border: `1px solid ${item.frameOuterBorder}`,
                  }}
                  aria-hidden="true"
                >
                  <div className="grid grid-cols-2 grid-rows-2 w-full h-full rounded-[2px] overflow-hidden">
                    <div style={{ backgroundColor: item.lightSquare }} />
                    <div style={{ backgroundColor: item.darkSquare }} />
                    <div style={{ backgroundColor: item.darkSquare }} />
                    <div style={{ backgroundColor: item.lightSquare }} />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {item.name}
                  </p>
                  <p className="text-xs truncate" style={{ color: theme.textMuted }}>
                    {item.tagline}
                  </p>
                </div>

                {isActive && (
                  <Check className="w-4 h-4 shrink-0" style={{ color: theme.accentSoftText }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Piece Style */}
      <div className="pt-4 space-y-2.5" style={{ borderTop: `1px solid ${theme.borderColor}` }}>
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Стиль фигур
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              { id: 'staunton', label: 'Классика Стаунтон' },
              { id: 'family', label: 'Семейная графика' },
            ] as const
          ).map((opt) => {
            const isActive = pieceStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectPieceStyle(opt.id)}
                className="flex flex-col items-center gap-2 p-3 rounded-xl transition-colors duration-150 cursor-pointer"
                style={{
                  backgroundColor: isActive ? theme.accentSoftBg : theme.surfaceMutedBg,
                  border: `1.5px solid ${isActive ? theme.accentBg : theme.borderColor}`,
                }}
              >
                <div className="flex items-center gap-1.5">
                  <div className="w-8 h-8">
                    <ChessPiece type="n" color="w" theme={theme} pieceStyle={opt.id} />
                  </div>
                  <div className="w-8 h-8">
                    <ChessPiece type="k" color="b" theme={theme} pieceStyle={opt.id} />
                  </div>
                </div>
                <span
                  className="text-xs font-semibold text-center"
                  style={{ color: isActive ? theme.accentSoftText : theme.textPrimary }}
                >
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Coordinate Label Style */}
      <div className="pt-4 space-y-2.5" style={{ borderTop: `1px solid ${theme.borderColor}` }}>
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Подписи краёв (a–h и 1–8)
        </p>
        <div className="space-y-2">
          {coordOptions.map((opt) => {
            const isActive = coordMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectCoordMode(opt.id)}
                className="w-full text-left px-3.5 py-2.5 rounded-xl transition-colors duration-150 cursor-pointer"
                style={{
                  backgroundColor: isActive ? theme.accentSoftBg : theme.surfaceMutedBg,
                  border: `1.5px solid ${isActive ? theme.accentBg : theme.borderColor}`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: theme.textPrimary }}>
                    {opt.label}
                  </span>
                  {isActive && (
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentSoftText }} />
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug" style={{ color: theme.textMuted }}>
                  {opt.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
