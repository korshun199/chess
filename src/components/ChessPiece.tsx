import type { Color, PieceSymbol } from 'chess.js';
import type { BoardTheme, PieceStyleId } from '../types/chess';

interface ChessPieceProps {
  type: PieceSymbol;
  color: Color;
  theme: BoardTheme;
  pieceStyle: PieceStyleId;
  className?: string;
}

/**
 * Crisp custom-crafted vector chess pieces (45x45 viewBox) in two styles:
 * - 'staunton': Classic Staunton detailing with warm ivory/walnut fills and delicate inner highlights
 * - 'family': Friendly, slightly bolder modern-classic silhouettes with high legibility for all ages
 */
export function ChessPiece({ type, color, theme, pieceStyle, className = 'w-full h-full' }: ChessPieceProps) {
  const isWhite = color === 'w';
  const fill = isWhite ? theme.whitePieceFill : theme.blackPieceFill;
  const stroke = isWhite ? theme.whitePieceStroke : theme.blackPieceStroke;
  const innerStroke = isWhite ? theme.whitePieceStroke : '#E9DFD2';
  const strokeWidth = pieceStyle === 'family' ? 1.85 : 1.5;

  const pieceNameRu: Record<PieceSymbol, string> = {
    k: 'Король',
    q: 'Ферзь',
    r: 'Ладья',
    b: 'Слон',
    n: 'Конь',
    p: 'Пешка',
  };
  const label = `${isWhite ? 'Белый' : 'Чёрный'} ${pieceNameRu[type]}`;

  if (pieceStyle === 'family') {
    return (
      <svg
        viewBox="0 0 45 45"
        className={className}
        role="img"
        aria-label={label}
        style={{
          filter: isWhite
            ? 'drop-shadow(0 1.5px 1.5px rgba(30, 18, 10, 0.28))'
            : 'drop-shadow(0 1.5px 1.8px rgba(0, 0, 0, 0.34))',
        }}
      >
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {type === 'p' && (
            <>
              <circle cx="22.5" cy="14" r="5.3" />
              <path d="M16.5 22.5 C16.5 19.6 19 18 22.5 18 C26 18 28.5 19.6 28.5 22.5 C28.5 24.4 27 25.8 25.4 26.5 C28.4 28.2 31.2 31.5 32.5 37.5 L12.5 37.5 C13.8 31.5 16.6 28.2 19.6 26.5 C18 25.8 16.5 24.4 16.5 22.5 Z" />
              <rect x="11" y="36.5" width="23" height="3.2" rx="1.6" />
            </>
          )}
          {type === 'r' && (
            <>
              <path d="M12 10 L16 10 L16 14 L20.2 14 L20.2 10 L24.8 10 L24.8 14 L29 14 L29 10 L33 10 L33 18 L30 20.5 L30 32.5 L33.5 35.5 L33.5 39.5 L11.5 39.5 L11.5 35.5 L15 32.5 L15 20.5 L12 18 Z" />
              <line x1="15" y1="20.5" x2="30" y2="20.5" stroke={innerStroke} strokeWidth="1.2" />
              <line x1="14.5" y1="32.5" x2="30.5" y2="32.5" stroke={innerStroke} strokeWidth="1.2" />
            </>
          )}
          {type === 'n' && (
            <>
              <path d="M13 38.5 L33.5 38.5 C34.5 28 33 17.5 27.5 12.2 C25.8 10.6 23.6 9.8 22 9.5 L20.5 6.8 L18.2 10.2 C14.5 12.2 11.4 16.8 11 21 C10.8 23 12.2 24.5 14 24.3 C16.4 24 18.5 22 20.5 20.2 C20.8 23.5 18 27 14.5 31 C13.2 32.5 12.6 35.5 13 38.5 Z" />
              <circle cx="17.8" cy="15.2" r="1.2" fill={innerStroke} stroke="none" />
              <rect x="11" y="36.8" width="24" height="3" rx="1.5" />
            </>
          )}
          {type === 'b' && (
            <>
              <circle cx="22.5" cy="8.2" r="2.6" />
              <path d="M22.5 11.2 C16.2 14.5 13.5 20.2 15.2 26.8 C16 29.6 17.8 31.2 17.8 31.2 L27.2 31.2 C27.2 31.2 29 29.6 29.8 26.8 C31.5 20.2 28.8 14.5 22.5 11.2 Z" />
              <path d="M19.2 19.5 L25.8 19.5 M22.5 16.2 L22.5 22.8" stroke={innerStroke} strokeWidth="1.5" />
              <path d="M11 38.5 C15 35.2 19.2 34.5 22.5 36.2 C25.8 34.5 30 35.2 34 38.5 L32.2 39.8 C28.5 37.2 25 37.2 22.5 38.8 C20 37.2 16.5 37.2 12.8 39.8 Z" />
              <rect x="15.5" y="31.2" width="14" height="3.2" rx="1.5" />
            </>
          )}
          {type === 'q' && (
            <>
              <circle cx="9.5" cy="13" r="2.3" />
              <circle cx="15.8" cy="9.5" r="2.3" />
              <circle cx="22.5" cy="8.2" r="2.4" />
              <circle cx="29.2" cy="9.5" r="2.3" />
              <circle cx="35.5" cy="13" r="2.3" />
              <path d="M11 16 L15.5 27 L16.2 12.2 L21.2 25.5 L22.5 11 L23.8 25.5 L28.8 12.2 L29.5 27 L34 16 L32 33.5 L13 33.5 Z" />
              <path d="M13 33.5 C17.5 31.5 27.5 31.5 32 33.5 L33.5 37.2 C27.5 39.6 17.5 39.6 11.5 37.2 Z" />
              <path d="M14 33.5 C18 32 27 32 31 33.5" fill="none" stroke={innerStroke} strokeWidth="1.2" />
            </>
          )}
          {type === 'k' && (
            <>
              <path d="M22.5 6.5 L22.5 13 M19.2 9.2 L25.8 9.2" strokeWidth="2.2" />
              <path d="M22.5 24 C22.5 24 26.8 16.5 25.5 14 C24.8 12.8 23.6 12.2 22.5 12.2 C21.4 12.2 20.2 12.8 19.5 14 C18.2 16.5 22.5 24 22.5 24 Z" />
              <path d="M12.5 34.5 C9.2 27.5 9.2 18.5 15.5 17.5 C19.5 16.8 21.8 20.5 22.5 24 C23.2 20.5 25.5 16.8 29.5 17.5 C35.8 18.5 35.8 27.5 32.5 34.5 Z" />
              <path d="M12.5 34.5 C17.5 31.8 27.5 31.8 32.5 34.5 L33.5 38.2 C27.5 40.2 17.5 40.2 11.5 38.2 Z" />
              <path d="M13.8 34.8 C18.2 32.6 26.8 32.6 31.2 34.8" fill="none" stroke={innerStroke} strokeWidth="1.2" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // Classic Staunton SVG geometry (45x45 viewBox)
  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      role="img"
      aria-label={label}
      style={{
        filter: isWhite
          ? 'drop-shadow(0 1.5px 1.6px rgba(28, 16, 8, 0.3))'
          : 'drop-shadow(0 1.5px 1.8px rgba(0, 0, 0, 0.36))',
      }}
    >
      {type === 'p' && (
        <path
          d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      )}

      {type === 'r' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M11 14h23" fill="none" stroke={innerStroke} strokeWidth="1.15" />
          {!isWhite && (
            <>
              <path d="M14 17h17" fill="none" stroke={innerStroke} strokeWidth="1" />
              <path d="M14 29.5h17" fill="none" stroke={innerStroke} strokeWidth="1" />
              <path d="M12.5 32h20" fill="none" stroke={innerStroke} strokeWidth="1" />
              <path d="M11.5 36h22" fill="none" stroke={innerStroke} strokeWidth="1" />
            </>
          )}
        </g>
      )}

      {type === 'n' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="9.5" cy="25.5" r="0.6" fill={innerStroke} stroke={innerStroke} />
          <path
            d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z"
            fill={innerStroke}
            stroke={innerStroke}
          />
          {!isWhite && (
            <path
              d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z"
              fill={innerStroke}
              stroke="none"
              opacity="0.7"
            />
          )}
        </g>
      )}

      {type === 'b' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.5" />
          <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke={innerStroke} strokeWidth="1.25" />
        </g>
      )}

      {type === 'q' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="14" cy="9" r="2.2" />
          <circle cx="22.5" cy="8" r="2.2" />
          <circle cx="31" cy="9" r="2.2" />
          <circle cx="39" cy="12" r="2.2" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={innerStroke} strokeWidth="1.15" />
          {!isWhite && (
            <path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke={innerStroke} strokeWidth="1.15" />
          )}
        </g>
      )}

      {type === 'k' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22.5 11.63V6M20 8h5" fill="none" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path
            d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"
            fill="none"
            stroke={innerStroke}
            strokeWidth="1.2"
          />
        </g>
      )}
    </svg>
  );
}
