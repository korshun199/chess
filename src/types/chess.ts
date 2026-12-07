import type { Color, PieceSymbol, Square } from 'chess.js';

export type ThemeId = 'walnut' | 'club' | 'hearth' | 'book' | 'nordic';

export type PieceStyleId = 'staunton' | 'family';

export type CoordinateMode = 'frame-all' | 'frame-bl' | 'inside';

export interface BoardTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  hasWoodGrain: boolean;
  // Page & UI palette
  pageBg: string;
  surfaceBg: string;
  surfaceMutedBg: string;
  borderColor: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentBg: string;
  accentHoverBg: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftText: string;
  // Board & frame palette
  frameBg: string;
  frameInnerBorder: string;
  frameOuterBorder: string;
  frameCoordText: string;
  lightSquare: string;
  darkSquare: string;
  lightCoordOnSquare: string;
  darkCoordOnSquare: string;
  // Interactive board highlights
  selectedSquare: string;
  lastMoveLight: string;
  lastMoveDark: string;
  checkHighlight: string;
  legalDot: string;
  legalCaptureRing: string;
  // Piece palette tweaks
  whitePieceFill: string;
  whitePieceStroke: string;
  blackPieceFill: string;
  blackPieceStroke: string;
}

export interface HistoryStep {
  fen: string;
  san: string | null;
  from: Square | null;
  to: Square | null;
  captured: PieceSymbol | null;
  color: Color | null;
  moveNumber: number;
  comment?: string;
}

export interface ParsedEntry {
  id: string;
  title: string;
  subtitle?: string;
  format: 'FEN' | 'PGN' | 'EPD';
  initialFen: string;
  moves: Array<{
    san: string;
    from: Square;
    to: Square;
    fen: string;
    captured: PieceSymbol | null;
    color: Color;
    comment?: string;
  }>;
  headers: Record<string, string>;
  rawText: string;
}

export interface MaterialBalance {
  whiteCaptured: PieceSymbol[];
  blackCaptured: PieceSymbol[];
  advantage: number; // positive = white ahead, negative = black ahead
}
