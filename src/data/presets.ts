export interface ChessPreset {
  id: string;
  name: string;
  category: 'Партия (PGN)' | 'Позиция (FEN)' | 'Задача (FEN)';
  description: string;
  content: string;
  filename: string;
}

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const CHESS_PRESETS: ChessPreset[] = [
  {
    id: 'italian',
    name: 'Итальянская партия',
    category: 'Партия (PGN)',
    description: 'Классический открытый дебют — отличный пример для семейного разбора',
    filename: 'italian_game.pgn',
    content: `[Event "Семейная партия"]
[Site "Домашний клуб"]
[Date "2026.01.15"]
[White "Белые"]
[Black "Чёрные"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O *`,
  },
  {
    id: 'scholars',
    name: 'Детский мат (4 хода)',
    category: 'Партия (PGN)',
    description: 'Знаменитая учебная ловушка на поле f7 — полезно показать детям',
    filename: 'scholars_mate.pgn',
    content: `[Event "Учебный пример"]
[Site "Домашние шахматы"]
[Date "2026.02.01"]
[White "Учитель"]
[Black "Ученик"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`,
  },
  {
    id: 'immortal',
    name: 'Бессмертная партия (1851)',
    category: 'Партия (PGN)',
    description: 'Адольф Андерсен — Лионель Кизерицкий, Лондон',
    filename: 'immortal_game_1851.pgn',
    content: `[Event "Бессмертная партия"]
[Site "Лондон"]
[Date "1851.06.21"]
[White "Адольф Андерсен"]
[Black "Лионель Кизерицкий"]
[Result "1-0"]

1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7# 1-0`,
  },
  {
    id: 'mate-in-2',
    name: 'Задача: мат в 2 хода',
    category: 'Задача (FEN)',
    description: 'Ход белых. Найдите красивый тихий ход ферзём или ладьёй',
    filename: 'mate_in_2.fen',
    content: 'r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 1',
  },
  {
    id: 'endgame-lucena',
    name: 'Эндшпиль: позиция Лусены',
    category: 'Позиция (FEN)',
    description: 'Классическая победная техника в ладейном окончании (ход белых)',
    filename: 'lucena_position.fen',
    content: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
  },
];
