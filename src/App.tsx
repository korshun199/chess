import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Check,
  Pause,
  Play,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CoordinateMode,
  HistoryStep,
  MaterialBalance,
  ParsedEntry,
  PieceStyleId,
  ThemeId,
} from './types/chess';
import { getThemeById } from './data/themes';
import { INITIAL_FEN } from './data/presets';
import { parseChessNotation } from './utils/chessParser';
import { playChessSound } from './utils/sound';
import { ChessBoard, type BoardCell } from './components/ChessBoard';
import { ChessPiece } from './components/ChessPiece';
import { FileLoaderPanel } from './components/FileLoaderPanel';
import { ThemePanel } from './components/ThemePanel';
import { PositionEditorPanel, type EditorBrush } from './components/PositionEditorPanel';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

type SidebarTab = 'game' | 'files' | 'theme' | 'editor';

const ALL_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const ALL_RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;
const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function buildInitialHistory(fen = INITIAL_FEN): HistoryStep[] {
  return [
    {
      fen,
      san: null,
      from: null,
      to: null,
      captured: null,
      color: null,
      moveNumber: 0,
    },
  ];
}

function computeMaterial(chess: Chess): MaterialBalance {
  const initialCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const whiteOnBoard: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const blackOnBoard: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.color === 'w') whiteOnBoard[cell.type]++;
      else blackOnBoard[cell.type]++;
    }
  }

  const order: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
  const whiteCaptured: PieceSymbol[] = []; // black pieces captured by white
  const blackCaptured: PieceSymbol[] = []; // white pieces captured by black

  let whiteScore = 0;
  let blackScore = 0;

  for (const p of order) {
    whiteScore += whiteOnBoard[p] * PIECE_VALUES[p];
    blackScore += blackOnBoard[p] * PIECE_VALUES[p];

    const missingBlack = Math.max(0, initialCounts[p] - blackOnBoard[p]);
    const missingWhite = Math.max(0, initialCounts[p] - whiteOnBoard[p]);
    for (let i = 0; i < missingBlack; i++) whiteCaptured.push(p);
    for (let i = 0; i < missingWhite; i++) blackCaptured.push(p);
  }

  return {
    whiteCaptured,
    blackCaptured,
    advantage: whiteScore - blackScore,
  };
}

function fenToEditorBoard(fen: string): Map<Square, { type: PieceSymbol; color: Color }> {
  const map = new Map<Square, { type: PieceSymbol; color: Color }>();
  const placement = fen.split(' ')[0];
  const rankStrings = placement.split('/');
  for (let r = 0; r < 8 && r < rankStrings.length; r++) {
    let f = 0;
    for (const ch of rankStrings[r]) {
      if (/\d/.test(ch)) {
        f += Number(ch);
      } else if (f < 8) {
        const isUpper = ch === ch.toUpperCase();
        const type = ch.toLowerCase() as PieceSymbol;
        if (['p', 'n', 'b', 'r', 'q', 'k'].includes(type)) {
          const sq = `${ALL_FILES[f]}${ALL_RANKS[r]}` as Square;
          map.set(sq, { type, color: isUpper ? 'w' : 'b' });
        }
        f++;
      }
    }
  }
  return map;
}

function editorBoardToFen(board: Map<Square, { type: PieceSymbol; color: Color }>, turn: Color): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let rowStr = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const sq = `${ALL_FILES[f]}${ALL_RANKS[r]}` as Square;
      const piece = board.get(sq);
      if (!piece) {
        empty++;
      } else {
        if (empty > 0) {
          rowStr += String(empty);
          empty = 0;
        }
        rowStr += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
    }
    if (empty > 0) rowStr += String(empty);
    rows.push(rowStr);
  }

  // Infer basic castling availability if kings and rooks are on home squares
  let castling = '';
  const wk = board.get('e1');
  if (wk?.color === 'w' && wk.type === 'k') {
    if (board.get('h1')?.color === 'w' && board.get('h1')?.type === 'r') castling += 'K';
    if (board.get('a1')?.color === 'w' && board.get('a1')?.type === 'r') castling += 'Q';
  }
  const bk = board.get('e8');
  if (bk?.color === 'b' && bk.type === 'k') {
    if (board.get('h8')?.color === 'b' && board.get('h8')?.type === 'r') castling += 'k';
    if (board.get('a8')?.color === 'b' && board.get('a8')?.type === 'r') castling += 'q';
  }
  if (!castling) castling = '-';

  return `${rows.join('/')} ${turn} ${castling} - 0 1`;
}

function readStored<T extends string>(key: string, fallback: T): T {
  try {
    const val = window.localStorage.getItem(key);
    return (val as T) || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Appearance settings (persisted)
  const [themeId, setThemeId] = useState<ThemeId>(() => readStored<ThemeId>('chess_theme', 'walnut'));
  const [pieceStyle, setPieceStyle] = useState<PieceStyleId>(() =>
    readStored<PieceStyleId>('chess_pieces', 'staunton'),
  );
  const [coordMode, setCoordMode] = useState<CoordinateMode>(() =>
    readStored<CoordinateMode>('chess_coords', 'frame-all'),
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('chess_sound') !== 'off';
    } catch {
      return true;
    }
  });

  const theme = useMemo(() => getThemeById(themeId), [themeId]);

  useEffect(() => {
    try {
      window.localStorage.setItem('chess_theme', themeId);
      window.localStorage.setItem('chess_pieces', pieceStyle);
      window.localStorage.setItem('chess_coords', coordMode);
      window.localStorage.setItem('chess_sound', soundEnabled ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.frameBg);
    }
  }, [themeId, pieceStyle, coordMode, soundEnabled, theme.frameBg]);

  // Game & replay state
  const [history, setHistory] = useState<HistoryStep[]>(() => buildInitialHistory(INITIAL_FEN));
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
  } | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);

  // Loaded file / metadata state
  const [gameTitle, setGameTitle] = useState<string>('Начальная позиция');
  const [gameSubtitle, setGameSubtitle] = useState<string>('Свободная партия · загрузите файл FEN или PGN');
  const [gameHeaders, setGameHeaders] = useState<Record<string, string>>({});
  const [loadedEntries, setLoadedEntries] = useState<ParsedEntry[]>([]);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // UI & navigation state
  const [activeTab, setActiveTab] = useState<SidebarTab>('game');
  const [isPageDragOver, setIsPageDragOver] = useState<boolean>(false);
  const [fenCopied, setFenCopied] = useState<boolean>(false);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  // Position editor state
  const [editorBoard, setEditorBoard] = useState<Map<Square, { type: PieceSymbol; color: Color }>>(() =>
    fenToEditorBoard(INITIAL_FEN),
  );
  const [editorBrush, setEditorBrush] = useState<EditorBrush>({ type: 'q', color: 'w' });
  const [editorTurn, setEditorTurn] = useState<Color>('w');
  const [editorError, setEditorError] = useState<string | null>(null);

  const isEditorMode = activeTab === 'editor';

  // Active chess instance derived from current step
  const currentStep = history[stepIndex] ?? history[0];
  const currentChess = useMemo(() => {
    const c = new Chess();
    try {
      c.load(currentStep.fen);
    } catch {
      c.reset();
    }
    return c;
  }, [currentStep.fen]);

  // Enter editor mode synced with current board
  const handleSelectTab = (tab: SidebarTab) => {
    if (tab === 'editor' && activeTab !== 'editor') {
      setEditorBoard(fenToEditorBoard(currentStep.fen));
      setEditorTurn(currentChess.turn());
      setEditorError(null);
      setIsAutoPlaying(false);
      setSelectedSquare(null);
      setPendingPromotion(null);
    }
    setActiveTab(tab);
  };

  // Visual files & ranks respecting board flip
  const files = useMemo(
    () => (isFlipped ? [...ALL_FILES].reverse() : [...ALL_FILES]),
    [isFlipped],
  );
  const ranks = useMemo(
    () => (isFlipped ? [...ALL_RANKS].reverse() : [...ALL_RANKS]),
    [isFlipped],
  );

  // Build 8x8 visual cells matrix
  const cells = useMemo<BoardCell[][]>(() => {
    return ranks.map((rank) =>
      files.map((file) => {
        const square = `${file}${rank}` as Square;
        if (isEditorMode) {
          const piece = editorBoard.get(square) ?? null;
          return { square, piece };
        }
        const piece = currentChess.get(square) ?? null;
        return { square, piece };
      }),
    );
  }, [ranks, files, isEditorMode, editorBoard, currentChess]);

  // Legal targets for selected square
  const legalTargets = useMemo(() => {
    const set = new Set<Square>();
    if (isEditorMode || !selectedSquare) return set;
    const moves = currentChess.moves({ square: selectedSquare, verbose: true });
    for (const m of moves) {
      set.add(m.to as Square);
    }
    return set;
  }, [isEditorMode, selectedSquare, currentChess]);

  // Check square (if king is in check)
  const checkSquare = useMemo<Square | null>(() => {
    if (isEditorMode || !currentChess.inCheck()) return null;
    const turn = currentChess.turn();
    for (const row of currentChess.board()) {
      for (const cell of row) {
        if (cell && cell.type === 'k' && cell.color === turn) {
          return cell.square as Square;
        }
      }
    }
    return null;
  }, [isEditorMode, currentChess]);

  const material = useMemo(() => computeMaterial(currentChess), [currentChess]);

  // Game status text in plain Russian
  const gameStatus = useMemo(() => {
    if (isEditorMode) {
      return {
        label: 'Режим расстановки фигур',
        tone: 'neutral' as const,
      };
    }
    if (currentChess.isCheckmate()) {
      const winner = currentChess.turn() === 'w' ? 'чёрных' : 'белых';
      return { label: `Мат — победа ${winner}`, tone: 'end' as const };
    }
    if (currentChess.isStalemate()) {
      return { label: 'Пат — ничья', tone: 'end' as const };
    }
    if (currentChess.isInsufficientMaterial()) {
      return { label: 'Ничья — недостаточно фигур', tone: 'end' as const };
    }
    if (currentChess.isThreefoldRepetition()) {
      return { label: 'Ничья — троекратное повторение', tone: 'end' as const };
    }
    if (currentChess.isDraw()) {
      return { label: 'Ничья', tone: 'end' as const };
    }
    const turnName = currentChess.turn() === 'w' ? 'Ход белых' : 'Ход чёрных';
    if (currentChess.inCheck()) {
      return { label: `${turnName} · Шах`, tone: 'check' as const };
    }
    return { label: turnName, tone: 'normal' as const };
  }, [isEditorMode, currentChess]);

  // Build PGN string from current history for export
  const currentPgn = useMemo(() => {
    const lines: string[] = [];
    const headerEntries = Object.entries(gameHeaders);
    if (headerEntries.length > 0) {
      for (const [k, v] of headerEntries) {
        lines.push(`[${k} "${v}"]`);
      }
    } else {
      lines.push(`[Event "${gameTitle}"]`);
      if (history[0].fen !== INITIAL_FEN) {
        lines.push('[SetUp "1"]');
        lines.push(`[FEN "${history[0].fen}"]`);
      }
    }
    lines.push('');

    const moveTokens: string[] = [];
    const startTurn = history[0].fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const startMoveNum = Number(history[0].fen.split(' ')[5]) || 1;
    let moveNum = startMoveNum;

    for (let i = 1; i < history.length; i++) {
      const step = history[i];
      if (!step.san) continue;
      if (step.color === 'w') {
        moveTokens.push(`${moveNum}. ${step.san}`);
      } else {
        if (i === 1 && startTurn === 'b') {
          moveTokens.push(`${moveNum}... ${step.san}`);
        } else {
          moveTokens.push(step.san);
        }
        moveNum++;
      }
    }
    lines.push(moveTokens.join(' ') || '*');
    return lines.join('\n');
  }, [gameHeaders, gameTitle, history]);

  // Execute a legal move on the board
  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
      const clone = new Chess();
      clone.load(currentStep.fen);

      try {
        const result = clone.move({ from, to, promotion });
        if (!result) return false;

        const nextStep: HistoryStep = {
          fen: clone.fen(),
          san: result.san,
          from: result.from as Square,
          to: result.to as Square,
          captured: (result.captured as PieceSymbol | undefined) ?? null,
          color: result.color as Color,
          moveNumber: Number(currentStep.fen.split(' ')[5]) || 1,
        };

        const truncated = history.slice(0, stepIndex + 1);
        const updated = [...truncated, nextStep];
        setHistory(updated);
        setStepIndex(updated.length - 1);
        setSelectedSquare(null);
        setPendingPromotion(null);
        setIsAutoPlaying(false);

        if (clone.isCheckmate() || clone.isDraw()) {
          playChessSound('gameover', soundEnabled);
        } else if (clone.inCheck()) {
          playChessSound('check', soundEnabled);
        } else if (result.captured) {
          playChessSound('capture', soundEnabled);
        } else {
          playChessSound('move', soundEnabled);
        }
        return true;
      } catch {
        return false;
      }
    },
    [currentStep.fen, history, stepIndex, soundEnabled],
  );

  // Attempt move (checks for pawn promotion first)
  const attemptMove = useCallback(
    (from: Square, to: Square) => {
      const piece = currentChess.get(from);
      if (!piece || piece.color !== currentChess.turn()) return false;

      const moves = currentChess.moves({ square: from, verbose: true });
      const matching = moves.filter((m) => m.to === to);
      if (matching.length === 0) return false;

      if (matching.some((m) => m.promotion)) {
        setPendingPromotion({ from, to, color: piece.color });
        return true;
      }
      return commitMove(from, to);
    },
    [currentChess, commitMove],
  );

  // Square click handler (both Play and Editor modes)
  const handleSquareClick = useCallback(
    (square: Square) => {
      if (isEditorMode) {
        setEditorError(null);
        setEditorBoard((prev) => {
          const next = new Map(prev);
          if (editorBrush === 'erase') {
            next.delete(square);
          } else {
            const existing = next.get(square);
            if (existing && existing.type === editorBrush.type && existing.color === editorBrush.color) {
              next.delete(square);
            } else {
              next.set(square, { type: editorBrush.type, color: editorBrush.color });
            }
          }
          return next;
        });
        return;
      }

      if (pendingPromotion) return;

      // If clicking a legal destination of already-selected piece
      if (selectedSquare && legalTargets.has(square)) {
        attemptMove(selectedSquare, square);
        return;
      }

      // Clicking the same square deselects
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }

      // Select own piece
      const piece = currentChess.get(square);
      if (piece && piece.color === currentChess.turn()) {
        setSelectedSquare(square);
      } else {
        setSelectedSquare(null);
      }
    },
    [isEditorMode, editorBrush, pendingPromotion, selectedSquare, legalTargets, attemptMove, currentChess],
  );

  const handlePieceDrop = useCallback(
    (from: Square, to: Square) => {
      if (isEditorMode) return;
      attemptMove(from, to);
    },
    [isEditorMode, attemptMove],
  );

  // Apply parsed entry (FEN, PGN, or EPD)
  const applyEntry = useCallback((entry: ParsedEntry) => {
    const startMoveNum = Number(entry.initialFen.split(' ')[5]) || 1;
    let moveNum = startMoveNum;

    const steps: HistoryStep[] = [
      {
        fen: entry.initialFen,
        san: null,
        from: null,
        to: null,
        captured: null,
        color: null,
        moveNumber: 0,
      },
    ];

    for (const mv of entry.moves) {
      steps.push({
        fen: mv.fen,
        san: mv.san,
        from: mv.from,
        to: mv.to,
        captured: mv.captured,
        color: mv.color,
        moveNumber: moveNum,
        comment: mv.comment,
      });
      if (mv.color === 'b') moveNum++;
    }

    setHistory(steps);
    // For PGN with moves, start at move 0 so user can step forward (or if 1-move/FEN start at 0)
    setStepIndex(entry.format === 'PGN' && steps.length > 1 ? steps.length - 1 : 0);
    setActiveEntryId(entry.id);
    setGameTitle(entry.title);
    setGameSubtitle(
      entry.subtitle ||
        (entry.format === 'PGN' ? `Партия PGN · ${entry.moves.length} полуходов` : `Позиция ${entry.format}`),
    );
    setGameHeaders(entry.headers);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setIsAutoPlaying(false);
    setActiveTab('game');
  }, []);

  const handleImportText = useCallback(
    (text: string, sourceName?: string) => {
      const result = parseChessNotation(text, sourceName);
      if (result.error || result.entries.length === 0) {
        setImportError(result.error || 'Не удалось прочитать шахматную запись.');
        setImportStatus(null);
        setActiveTab('files');
        return;
      }
      setImportError(null);
      setLoadedEntries(result.entries);
      applyEntry(result.entries[0]);
      setImportStatus(
        result.entries.length > 1
          ? `Загружено записей: ${result.entries.length}. Вы можете переключаться между ними во вкладке «Файлы».`
          : `Загружено: ${result.entries[0].title} (${result.entries[0].format}).`,
      );
    },
    [applyEntry],
  );

  // Page-wide file drop support
  const handlePageDrop = (e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setIsPageDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleImportText(content, file.name);
    };
    reader.readAsText(file, 'utf-8');
  };

  // Auto-replay timer
  useEffect(() => {
    if (!isAutoPlaying) return;
    if (stepIndex >= history.length - 1) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = Math.min(prev + 1, history.length - 1);
        const step = history[next];
        if (step?.captured) playChessSound('capture', soundEnabled);
        else playChessSound('move', soundEnabled);
        return next;
      });
    }, 850);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, stepIndex, history, soundEnabled]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (isEditorMode) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setSelectedSquare(null);
        setStepIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setSelectedSquare(null);
        setStepIndex((prev) => Math.min(history.length - 1, prev + 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setSelectedSquare(null);
        setStepIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setSelectedSquare(null);
        setStepIndex(history.length - 1);
      } else if (e.key.toLowerCase() === 'f') {
        setIsFlipped((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [history.length, isEditorMode]);

  // Apply custom position from editor
  const handleApplyEditorPosition = () => {
    let whiteKings = 0;
    let blackKings = 0;
    for (const p of editorBoard.values()) {
      if (p.type === 'k' && p.color === 'w') whiteKings++;
      if (p.type === 'k' && p.color === 'b') blackKings++;
    }
    if (whiteKings !== 1 || blackKings !== 1) {
      setEditorError('На доске должно быть ровно по одному белому и одному чёрному королю.');
      return;
    }
    const candidateFen = editorBoardToFen(editorBoard, editorTurn);
    try {
      const validator = new Chess();
      validator.load(candidateFen);
      setHistory(buildInitialHistory(validator.fen()));
      setStepIndex(0);
      setGameTitle('Собственная расстановка');
      setGameSubtitle(editorTurn === 'w' ? 'Ход белых · создано в редакторе' : 'Ход чёрных · создано в редакторе');
      setGameHeaders({ SetUp: '1', FEN: validator.fen() });
      setLoadedEntries([]);
      setActiveEntryId(null);
      setEditorError(null);
      setActiveTab('game');
    } catch {
      setEditorError('Позиция некорректна по правилам шахмат (проверьте расположение королей и пешек).');
    }
  };

  // Group moves into pairs for clean 2-column algebraic move list
  const moveRows = useMemo(() => {
    const rows: Array<{
      number: number;
      white?: { step: HistoryStep; idx: number };
      black?: { step: HistoryStep; idx: number };
    }> = [];

    for (let i = 1; i < history.length; i++) {
      const step = history[i];
      if (step.color === 'w') {
        rows.push({ number: step.moveNumber, white: { step, idx: i } });
      } else {
        const last = rows[rows.length - 1];
        if (last && !last.black && last.number === step.moveNumber) {
          last.black = { step, idx: i };
        } else {
          rows.push({ number: step.moveNumber, black: { step, idx: i } });
        }
      }
    }
    return rows;
  }, [history]);

  const handleResetGame = () => {
    setHistory(buildInitialHistory(INITIAL_FEN));
    setStepIndex(0);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setIsAutoPlaying(false);
    setGameTitle('Начальная позиция');
    setGameSubtitle('Свободная партия · загрузите файл FEN или PGN');
    setGameHeaders({});
    setLoadedEntries([]);
    setActiveEntryId(null);
    setImportError(null);
    setImportStatus(null);
  };

  const handleCopyCurrentFen = async () => {
    try {
      await navigator.clipboard.writeText(currentStep.fen);
      setFenCopied(true);
      window.setTimeout(() => setFenCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  const topPlayerColor: Color = isFlipped ? 'w' : 'b';
  const bottomPlayerColor: Color = isFlipped ? 'b' : 'w';

  const renderPlayerStrip = (side: Color) => {
    const captured = side === 'w' ? material.whiteCaptured : material.blackCaptured;
    const adv = side === 'w' ? material.advantage : -material.advantage;
    const isTurn = !isEditorMode && currentChess.turn() === side && !currentChess.isGameOver();
    const headerName = side === 'w' ? gameHeaders.White : gameHeaders.Black;
    const displayName =
      headerName && headerName !== '?' ? headerName : side === 'w' ? 'Белые' : 'Чёрные';

    return (
      <div className="flex items-center justify-between gap-3 px-1 py-1.5 min-h-[34px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-3.5 h-3.5 rounded-full shrink-0"
            style={{
              backgroundColor: side === 'w' ? theme.whitePieceFill : theme.blackPieceFill,
              border: `1.5px solid ${side === 'w' ? theme.whitePieceStroke : theme.borderColor}`,
            }}
            aria-hidden="true"
          />
          <span
            className="text-sm font-semibold truncate"
            style={{ color: theme.textPrimary }}
          >
            {displayName}
          </span>
          {isTurn && (
            <span className="text-xs font-medium shrink-0" style={{ color: theme.accentSoftText }}>
              · ваш ход
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center -space-x-1">
            {captured.slice(0, 12).map((p, i) => (
              <div key={`${side}-cap-${p}-${i}`} className="w-4 h-4 sm:w-4.5 sm:h-4.5">
                <ChessPiece
                  type={p}
                  color={side === 'w' ? 'b' : 'w'}
                  theme={theme}
                  pieceStyle={pieceStyle}
                />
              </div>
            ))}
          </div>
          {adv > 0 && (
            <span
              className="ml-1 font-mono text-xs font-semibold tabular-nums"
              style={{ color: theme.textSecondary }}
            >
              +{adv}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{ backgroundColor: theme.pageBg, color: theme.textPrimary }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsPageDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsPageDragOver(false);
      }}
      onDrop={handlePageDrop}
    >
      {/* Hidden quick file input for header CTA */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept=".fen,.pgn,.epd,.txt,text/plain"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              handleImportText(typeof reader.result === 'string' ? reader.result : '', file.name);
            };
            reader.readAsText(file, 'utf-8');
          }
          e.target.value = '';
        }}
      />

      {/* Full-page drag-and-drop overlay */}
      {isPageDragOver && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 pointer-events-none"
          style={{ backgroundColor: 'rgba(26, 18, 12, 0.55)' }}
        >
          <div
            className="rounded-2xl px-8 py-7 text-center shadow-2xl"
            style={{
              backgroundColor: theme.surfaceBg,
              border: `2px dashed ${theme.accentBg}`,
              color: theme.textPrimary,
            }}
          >
            <Upload className="w-8 h-8 mx-auto mb-2" style={{ color: theme.accentBg }} />
            <p className="font-serif text-lg font-semibold">Отпустите файл с позицией</p>
            <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
              Поддерживаются стандартные форматы FEN, PGN, EPD и TXT
            </p>
          </div>
        </div>
      )}

      {/* Top Bar — 3-zone contract */}
      <header
        className="sticky top-0 z-30 transition-colors duration-200"
        style={{
          backgroundColor: theme.surfaceBg,
          borderBottom: `1px solid ${theme.borderColor}`,
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTab('game')}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: theme.textPrimary }}
          >
            Домашние шахматы
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Разделы"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                { id: 'game', label: 'Партия' },
                { id: 'files', label: 'Файлы FEN / PGN' },
                { id: 'theme', label: 'Темы доски' },
                { id: 'editor', label: 'Расстановка' },
              ] as const
            ).map((navItem) => {
              const active = activeTab === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => handleSelectTab(navItem.id)}
                  className="py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  style={{
                    color: active ? theme.accentSoftText : theme.textSecondary,
                    borderBottom: active ? `2px solid ${theme.accentBg}` : '2px solid transparent',
                  }}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => quickFileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: theme.accentBg,
                color: theme.accentText,
              }}
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Загрузить файл</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-6 lg:gap-8 items-start">
          {/* Left Column: Focal Chessboard Arena */}
          <section className="flex flex-col items-center">
            <div className="w-full max-w-[620px]">
              {/* Top Player Strip */}
              {renderPlayerStrip(topPlayerColor)}

              {/* The Chessboard */}
              <ChessBoard
                cells={cells}
                files={files}
                ranks={ranks}
                theme={theme}
                pieceStyle={pieceStyle}
                coordMode={coordMode}
                selectedSquare={selectedSquare}
                legalTargets={legalTargets}
                lastMove={
                  !isEditorMode && currentStep.from && currentStep.to
                    ? { from: currentStep.from, to: currentStep.to }
                    : null
                }
                checkSquare={checkSquare}
                isEditorMode={isEditorMode}
                pendingPromotion={pendingPromotion}
                onSquareClick={handleSquareClick}
                onPieceDrop={handlePieceDrop}
                onSelectPromotion={(piece) => {
                  if (pendingPromotion) {
                    commitMove(pendingPromotion.from, pendingPromotion.to, piece);
                  }
                }}
                onCancelPromotion={() => setPendingPromotion(null)}
              />

              {/* Bottom Player Strip */}
              {renderPlayerStrip(bottomPlayerColor)}

              {/* Compact Board Controls Bar */}
              <div
                className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2"
                style={{
                  backgroundColor: theme.surfaceBg,
                  border: `1px solid ${theme.borderColor}`,
                }}
              >
                {/* Status label (non-hue-only text) */}
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="text-xs sm:text-sm font-semibold truncate"
                    style={{
                      color:
                        gameStatus.tone === 'check' || gameStatus.tone === 'end'
                          ? theme.accentSoftText
                          : theme.textPrimary,
                    }}
                  >
                    {gameStatus.label}
                  </span>
                </div>

                {/* Playback & board utility controls */}
                <div className="flex items-center gap-1">
                  {!isEditorMode && history.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoPlaying(false);
                          setSelectedSquare(null);
                          setStepIndex(0);
                        }}
                        disabled={stepIndex === 0}
                        title="В начало партии (Home)"
                        aria-label="В начало партии"
                        className="p-2 rounded-lg transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        style={{ color: theme.textPrimary }}
                      >
                        <ChevronsLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoPlaying(false);
                          setSelectedSquare(null);
                          setStepIndex((p) => Math.max(0, p - 1));
                        }}
                        disabled={stepIndex === 0}
                        title="Предыдущий ход (←)"
                        aria-label="Предыдущий ход"
                        className="p-2 rounded-lg transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        style={{ color: theme.textPrimary }}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (stepIndex >= history.length - 1) {
                            setStepIndex(0);
                          }
                          setIsAutoPlaying((prev) => !prev);
                        }}
                        title={isAutoPlaying ? 'Пауза' : 'Воспроизвести ходы'}
                        aria-label={isAutoPlaying ? 'Пауза' : 'Воспроизвести ходы'}
                        className="p-2 rounded-lg transition-colors cursor-pointer"
                        style={{
                          backgroundColor: isAutoPlaying ? theme.accentSoftBg : 'transparent',
                          color: isAutoPlaying ? theme.accentSoftText : theme.textPrimary,
                        }}
                      >
                        {isAutoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoPlaying(false);
                          setSelectedSquare(null);
                          setStepIndex((p) => Math.min(history.length - 1, p + 1));
                        }}
                        disabled={stepIndex >= history.length - 1}
                        title="Следующий ход (→)"
                        aria-label="Следующий ход"
                        className="p-2 rounded-lg transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        style={{ color: theme.textPrimary }}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoPlaying(false);
                          setSelectedSquare(null);
                          setStepIndex(history.length - 1);
                        }}
                        disabled={stepIndex >= history.length - 1}
                        title="В конец партии (End)"
                        aria-label="В конец партии"
                        className="p-2 rounded-lg transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        style={{ color: theme.textPrimary }}
                      >
                        <ChevronsRight className="w-4 h-4" />
                      </button>
                      <span
                        className="mx-1 h-4 w-px"
                        style={{ backgroundColor: theme.borderColor }}
                        aria-hidden="true"
                      />
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsFlipped((prev) => !prev)}
                    title="Перевернуть доску (клавиша F)"
                    aria-label="Перевернуть доску"
                    className="p-2 rounded-lg transition-colors cursor-pointer"
                    style={{ color: theme.textPrimary }}
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    title={soundEnabled ? 'Выключить звук ходов' : 'Включить звук ходов'}
                    aria-label={soundEnabled ? 'Выключить звук ходов' : 'Включить звук ходов'}
                    className="p-2 rounded-lg transition-colors cursor-pointer"
                    style={{ color: soundEnabled ? theme.textPrimary : theme.textMuted }}
                  >
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetGame}
                    title="Сбросить к начальной позиции"
                    aria-label="Сбросить к начальной позиции"
                    className="p-2 rounded-lg transition-colors cursor-pointer"
                    style={{ color: theme.textPrimary }}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Workspace Card */}
          <aside
            className="rounded-2xl p-4 sm:p-5 flex flex-col"
            style={{
              backgroundColor: theme.surfaceBg,
              border: `1px solid ${theme.borderColor}`,
              boxShadow: theme.isDark
                ? '0 10px 30px -15px rgba(0, 0, 0, 0.5)'
                : '0 10px 28px -18px rgba(48, 30, 14, 0.16)',
            }}
          >
            {/* Mobile & compact segmented tab switcher */}
            <div
              className="grid grid-cols-4 gap-1 p-1 rounded-xl mb-5"
              style={{ backgroundColor: theme.surfaceMutedBg }}
              role="tablist"
              aria-label="Инструменты доски"
            >
              {(
                [
                  { id: 'game', label: 'Партия' },
                  { id: 'files', label: 'Файлы' },
                  { id: 'theme', label: 'Темы' },
                  { id: 'editor', label: 'Редактор' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectTab(tab.id)}
                    className="py-2 px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate"
                    style={{
                      backgroundColor: active ? theme.surfaceBg : 'transparent',
                      color: active ? theme.textPrimary : theme.textMuted,
                      boxShadow: active ? '0 1px 2px rgba(0, 0, 0, 0.08)' : 'none',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Game & Move History */}
            {activeTab === 'game' && (
              <div className="space-y-4">
                <div>
                  <h1
                    className="font-serif text-lg sm:text-xl font-semibold leading-snug"
                    style={{ color: theme.textPrimary }}
                  >
                    {gameTitle}
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                    {gameSubtitle}
                  </p>
                </div>

                {/* Move Comment if present in PGN */}
                {currentStep.comment && (
                  <div
                    className="rounded-xl px-3.5 py-2.5 text-xs leading-relaxed italic font-serif"
                    style={{
                      backgroundColor: theme.accentSoftBg,
                      color: theme.accentSoftText,
                    }}
                  >
                    {currentStep.comment}
                  </div>
                )}

                {/* Algebraic Move Table */}
                <div
                  className="rounded-xl overflow-hidden"
                  style={{
                    backgroundColor: theme.surfaceMutedBg,
                    border: `1px solid ${theme.borderColor}`,
                  }}
                >
                  <div
                    className="grid grid-cols-[44px_1fr_1fr] px-3 py-2 text-[11px] font-semibold"
                    style={{
                      borderBottom: `1px solid ${theme.borderColor}`,
                      color: theme.textMuted,
                    }}
                  >
                    <span>№</span>
                    <span>Белые</span>
                    <span>Чёрные</span>
                  </div>

                  {moveRows.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <p className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                        Ходов пока нет
                      </p>
                      <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
                        Сделайте ход на доске или загрузите партию PGN / позицию FEN во вкладке «Файлы».
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto divide-y" style={{ borderColor: theme.borderColor }}>
                      {moveRows.map((row) => (
                        <div
                          key={row.number}
                          className="grid grid-cols-[44px_1fr_1fr] items-center px-3 py-1 font-mono text-xs tabular-nums"
                          style={{ borderColor: theme.borderColor }}
                        >
                          <span style={{ color: theme.textMuted }}>{row.number}.</span>
                          <div>
                            {row.white ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsAutoPlaying(false);
                                  setSelectedSquare(null);
                                  setStepIndex(row.white!.idx);
                                }}
                                className="px-2 py-1 rounded-md font-medium transition-colors cursor-pointer"
                                style={{
                                  backgroundColor:
                                    stepIndex === row.white.idx ? theme.accentBg : 'transparent',
                                  color:
                                    stepIndex === row.white.idx ? theme.accentText : theme.textPrimary,
                                }}
                              >
                                {row.white.step.san}
                              </button>
                            ) : (
                              <span style={{ color: theme.textMuted }}>…</span>
                            )}
                          </div>
                          <div>
                            {row.black ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsAutoPlaying(false);
                                  setSelectedSquare(null);
                                  setStepIndex(row.black!.idx);
                                }}
                                className="px-2 py-1 rounded-md font-medium transition-colors cursor-pointer"
                                style={{
                                  backgroundColor:
                                    stepIndex === row.black.idx ? theme.accentBg : 'transparent',
                                  color:
                                    stepIndex === row.black.idx ? theme.accentText : theme.textPrimary,
                                }}
                              >
                                {row.black.step.san}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Current FEN readout */}
                <div className="space-y-1.5 pt-2" style={{ borderTop: `1px solid ${theme.borderColor}` }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                      Текущая позиция (FEN)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCurrentFen}
                      className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer transition-opacity hover:opacity-80"
                      style={{ color: theme.accentSoftText }}
                    >
                      {fenCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {fenCopied ? 'Скопировано' : 'Копировать'}
                    </button>
                  </div>
                  <div
                    className="rounded-lg px-3 py-2 font-mono text-[11px] break-all select-all"
                    style={{
                      backgroundColor: theme.surfaceMutedBg,
                      border: `1px solid ${theme.borderColor}`,
                      color: theme.textSecondary,
                    }}
                  >
                    {currentStep.fen}
                  </div>
                </div>

                {/* Subtle quick theme bar for one-tap switching */}
                <div className="pt-2 flex items-center justify-between gap-2" style={{ borderTop: `1px solid ${theme.borderColor}` }}>
                  <span className="text-xs" style={{ color: theme.textMuted }}>
                    Тема: <strong style={{ color: theme.textPrimary }}>{theme.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('theme')}
                    className="text-xs font-semibold cursor-pointer hover:underline"
                    style={{ color: theme.accentSoftText }}
                  >
                    Сменить тему
                  </button>
                </div>
              </div>
            )}

            {/* Tab 2: File Import / Export & Presets */}
            {activeTab === 'files' && (
              <FileLoaderPanel
                theme={theme}
                currentFen={currentStep.fen}
                currentPgn={currentPgn}
                loadedEntries={loadedEntries}
                activeEntryId={activeEntryId}
                errorMessage={importError}
                statusMessage={importStatus}
                onImportText={handleImportText}
                onSelectEntry={applyEntry}
              />
            )}

            {/* Tab 3: Themes, Pieces & Coordinates */}
            {activeTab === 'theme' && (
              <ThemePanel
                theme={theme}
                pieceStyle={pieceStyle}
                coordMode={coordMode}
                onSelectTheme={setThemeId}
                onSelectPieceStyle={setPieceStyle}
                onSelectCoordMode={setCoordMode}
              />
            )}

            {/* Tab 4: Position Editor */}
            {activeTab === 'editor' && (
              <PositionEditorPanel
                theme={theme}
                pieceStyle={pieceStyle}
                activeBrush={editorBrush}
                editorTurn={editorTurn}
                editorError={editorError}
                onSelectBrush={setEditorBrush}
                onChangeTurn={setEditorTurn}
                onResetStandard={() => {
                  setEditorBoard(fenToEditorBoard(INITIAL_FEN));
                  setEditorTurn('w');
                  setEditorError(null);
                }}
                onClearBoard={() => {
                  setEditorBoard(new Map());
                  setEditorError(null);
                }}
                onApplyPosition={handleApplyEditorPosition}
              />
            )}

            {/* Install on phone button (automatically hides when already installed as PWA) */}
            <div className="mt-5 pt-4" style={{ borderTop: `1px solid ${theme.borderColor}` }}>
              <PWAInstallButton theme={theme} />
            </div>
          </aside>
        </div>
      </main>

      <OfflineIndicator theme={theme} />
    </div>
  );
}
