import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type { ParsedEntry } from '../types/chess';
import { INITIAL_FEN } from '../data/presets';

export interface ParseResult {
  entries: ParsedEntry[];
  error?: string;
}

function normalizeFenCandidate(line: string): { fen: string; title?: string } | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';')) {
    return null;
  }

  // Handle EPD format (4 fields + optional operations like bm / id)
  // Example: r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - id "Example";
  const tokens = trimmed.split(/\s+/);
  if (tokens.length < 4) return null;

  // Validate piece placement field has 7 slashes (8 ranks)
  if ((tokens[0].match(/\//g) || []).length !== 7) return null;

  const side = tokens[1] === 'b' ? 'b' : tokens[1] === 'w' ? 'w' : null;
  if (!side) return null;

  const castling = tokens[2];
  const ep = tokens[3];

  let halfmove = '0';
  let fullmove = '1';
  let title: string | undefined;

  if (tokens.length >= 6 && /^\d+$/.test(tokens[4]) && /^\d+$/.test(tokens[5])) {
    halfmove = tokens[4];
    fullmove = tokens[5];
    const rest = tokens.slice(6).join(' ').trim();
    if (rest) title = rest.replace(/^[-–—|;:]+\s*/, '');
  } else {
    // EPD operations
    const rest = tokens.slice(4).join(' ');
    const idMatch = rest.match(/id\s+"([^"]+)"/i);
    if (idMatch) {
      title = idMatch[1];
    } else if (rest.trim()) {
      title = rest.trim().slice(0, 60);
    }
  }

  const candidateFen = `${tokens[0]} ${side} ${castling} ${ep} ${halfmove} ${fullmove}`;
  try {
    const test = new Chess();
    test.load(candidateFen);
    return { fen: test.fen(), title };
  } catch {
    return null;
  }
}

function splitPgnGames(content: string): string[] {
  const cleaned = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  // Split by blank lines followed by a PGN tag header [Event ...] or similar
  const blocks: string[] = [];
  const lines = cleaned.split('\n');
  let current: string[] = [];
  let hasMoves = false;

  for (const line of lines) {
    const isHeader = /^\s*\[[A-Za-z0-9_]+\s+"[^"]*"\]\s*$/.test(line);
    if (isHeader && hasMoves && current.length > 0) {
      blocks.push(current.join('\n').trim());
      current = [line];
      hasMoves = false;
    } else {
      current.push(line);
      if (line.trim() && !isHeader) {
        hasMoves = true;
      }
    }
  }
  if (current.length > 0) {
    blocks.push(current.join('\n').trim());
  }
  return blocks.filter(Boolean);
}

function parseSinglePgn(pgnBlock: string, index: number, fallbackTitle: string): ParsedEntry | null {
  try {
    const game = new Chess();
    game.loadPgn(pgnBlock, { strict: false });

    const headersRaw = game.getHeaders();
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(headersRaw)) {
      if (v) headers[k] = v;
    }

    const startFen = headers.FEN || INITIAL_FEN;
    const verboseMoves = game.history({ verbose: true });

    // Reconstruct FEN at every ply using a replay board
    const replay = new Chess();
    if (headers.FEN) {
      replay.load(headers.FEN);
    }

    // Extract comments mapped by FEN from chess.js
    const commentMap = new Map<string, string>();
    for (const entry of game.getComments()) {
      commentMap.set(entry.fen, entry.comment);
    }

    const moves: ParsedEntry['moves'] = [];
    for (const mv of verboseMoves) {
      const applied = replay.move(mv);
      if (applied) {
        const fenAfter = replay.fen();
        moves.push({
          san: applied.san,
          from: applied.from as Square,
          to: applied.to as Square,
          fen: fenAfter,
          captured: (applied.captured as PieceSymbol | undefined) ?? null,
          color: applied.color as Color,
          comment: commentMap.get(fenAfter),
        });
      }
    }

    const white = headers.White && headers.White !== '?' ? headers.White : '';
    const black = headers.Black && headers.Black !== '?' ? headers.Black : '';
    const event = headers.Event && headers.Event !== '?' ? headers.Event : '';

    let title = fallbackTitle;
    if (white && black) {
      title = `${white} — ${black}`;
    } else if (event) {
      title = event;
    } else if (index > 0) {
      title = `${fallbackTitle} #${index + 1}`;
    }

    const subtitleParts: string[] = [];
    if (event && event !== title) subtitleParts.push(event);
    if (headers.Date && headers.Date !== '????.??.??') subtitleParts.push(headers.Date);
    if (headers.Result && headers.Result !== '*') subtitleParts.push(`Результат: ${headers.Result}`);

    return {
      id: `pgn-${index}-${Date.now()}`,
      title,
      subtitle: subtitleParts.length > 0 ? subtitleParts.join(' · ') : `${moves.length} полуходов`,
      format: 'PGN',
      initialFen: startFen,
      moves,
      headers,
      rawText: pgnBlock,
    };
  } catch {
    return null;
  }
}

export function parseChessNotation(content: string, sourceName = 'Загруженная позиция'): ParseResult {
  const cleaned = content.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return { entries: [], error: 'Файл или поле ввода пустое.' };
  }

  const baseName = sourceName.replace(/\.(fen|pgn|epd|txt)$/i, '');

  // 1. Try line-by-line FEN / EPD detection first (if lines look like FEN/EPD)
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const fenEntries: ParsedEntry[] = [];
  let nonEmptyCount = 0;
  for (let i = 0; i < lines.length; i++) {
    nonEmptyCount++;
    const parsed = normalizeFenCandidate(lines[i]);
    if (parsed) {
      const isEpd = lines[i].includes(';') || /\b(bm|am|id)\b/.test(lines[i]);
      fenEntries.push({
        id: `fen-${i}-${Date.now()}`,
        title: parsed.title || (lines.length === 1 ? baseName : `${baseName} — позиция ${fenEntries.length + 1}`),
        subtitle: parsed.fen.split(' ')[1] === 'w' ? 'Ход белых' : 'Ход чёрных',
        format: isEpd ? 'EPD' : 'FEN',
        initialFen: parsed.fen,
        moves: [],
        headers: { FEN: parsed.fen },
        rawText: lines[i],
      });
    }
  }

  // If all (or majority when no PGN headers) lines are valid FEN/EPD
  if (fenEntries.length > 0 && (fenEntries.length === nonEmptyCount || !cleaned.includes('['))) {
    return { entries: fenEntries };
  }

  // 2. Try PGN (single or multi-game)
  const pgnBlocks = splitPgnGames(cleaned);
  const pgnEntries: ParsedEntry[] = [];
  for (let i = 0; i < pgnBlocks.length; i++) {
    const parsed = parseSinglePgn(pgnBlocks[i], i, baseName);
    if (parsed && (parsed.moves.length > 0 || parsed.headers.FEN)) {
      pgnEntries.push(parsed);
    }
  }

  if (pgnEntries.length > 0) {
    return { entries: pgnEntries };
  }

  // 3. Fallback: try single FEN anywhere in text
  for (const line of lines) {
    const parsed = normalizeFenCandidate(line);
    if (parsed) {
      return {
        entries: [
          {
            id: `fen-fallback-${Date.now()}`,
            title: parsed.title || baseName,
            subtitle: parsed.fen.split(' ')[1] === 'w' ? 'Ход белых' : 'Ход чёрных',
            format: 'FEN',
            initialFen: parsed.fen,
            moves: [],
            headers: { FEN: parsed.fen },
            rawText: line,
          },
        ],
      };
    }
  }

  return {
    entries: [],
    error:
      'Не удалось распознать шахматную запись. Поддерживаются стандартные форматы FEN, PGN и EPD (файлы .fen, .pgn, .epd, .txt).',
  };
}

export function triggerTextDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
