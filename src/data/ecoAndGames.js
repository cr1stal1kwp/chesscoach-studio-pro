export const ECO_DATABASE = [
  // A: Фланговые дебюты и нестандартные начала
  {
    eco: 'A00',
    name: 'Дебют Сокольского (Орангутанг)',
    englishName: 'Polish Opening',
    moves: ['b4'],
  },
  {
    eco: 'A01',
    name: 'Дебют Ларсена',
    englishName: 'Nimzo-Larsen Attack',
    moves: ['b3'],
  },
  {
    eco: 'A02',
    name: 'Дебют Бёрда',
    englishName: "Bird's Opening",
    moves: ['f4'],
  },
  {
    eco: 'A04',
    name: 'Дебют Рети',
    englishName: 'Reti Opening',
    moves: ['Nf3'],
  },
  {
    eco: 'A07',
    name: 'Староиндийское начало',
    englishName: "King's Indian Attack",
    moves: ['Nf3', 'd5', 'g3'],
  },
  {
    eco: 'A10',
    name: 'Английское начало',
    englishName: 'English Opening',
    moves: ['c4'],
  },
  {
    eco: 'A20',
    name: 'Английское начало: вариант 1...e5',
    englishName: "English Opening: King's English",
    moves: ['c4', 'e5'],
  },
  {
    eco: 'A30',
    name: 'Английское начало: симметричный вариант',
    englishName: 'English Opening: Symmetrical Variation',
    moves: ['c4', 'c5'],
  },
  {
    eco: 'A40',
    name: 'Дебют ферзевой пешки',
    englishName: "Queen's Pawn Game",
    moves: ['d4'],
  },
  {
    eco: 'A45',
    name: 'Дебют Тромповского',
    englishName: 'Trompowsky Attack',
    moves: ['d4', 'Nf6', 'Bg5'],
  },
  {
    eco: 'A52',
    name: 'Будапештский гамбит',
    englishName: 'Budapest Gambit',
    moves: ['d4', 'Nf6', 'c4', 'e5'],
  },
  {
    eco: 'A57',
    name: 'Волжский гамбит (Гамбит Бенко)',
    englishName: 'Benko Gambit',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5'],
  },
  {
    eco: 'A60',
    name: 'Защита Бенони',
    englishName: 'Modern Benoni',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6'],
  },
  {
    eco: 'A80',
    name: 'Голландская защита',
    englishName: 'Dutch Defense',
    moves: ['d4', 'f5'],
  },

  // B: Полуоткрытые дебюты
  {
    eco: 'B00',
    name: 'Дебют Нимцовича',
    englishName: 'Nimzowitsch Defense',
    moves: ['e4', 'Nc6'],
  },
  {
    eco: 'B01',
    name: 'Скандинавская защита',
    englishName: 'Scandinavian Defense',
    moves: ['e4', 'd5'],
  },
  {
    eco: 'B02',
    name: 'Защита Алехина',
    englishName: "Alekhine's Defense",
    moves: ['e4', 'Nf6'],
  },
  {
    eco: 'B06',
    name: 'Современная защита (Робача)',
    englishName: 'Modern Defense',
    moves: ['e4', 'g6'],
  },
  {
    eco: 'B07',
    name: 'Защита Пирца — Уфимцева',
    englishName: 'Pirc Defense',
    moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'],
  },
  {
    eco: 'B10',
    name: 'Защита Каро — Канн',
    englishName: 'Caro-Kann Defense',
    moves: ['e4', 'c6'],
  },
  {
    eco: 'B12',
    name: 'Защита Каро — Канн: закрытый вариант',
    englishName: 'Caro-Kann: Advance Variation',
    moves: ['e4', 'c6', 'd4', 'd5', 'e5'],
  },
  {
    eco: 'B13',
    name: 'Защита Каро — Канн: разменный вариант',
    englishName: 'Caro-Kann: Exchange Variation',
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5'],
  },
  {
    eco: 'B15',
    name: 'Защита Каро — Канн: классический вариант',
    englishName: 'Caro-Kann: Classical / Tartakower',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4'],
  },
  {
    eco: 'B20',
    name: 'Сицилианская защита',
    englishName: 'Sicilian Defense',
    moves: ['e4', 'c5'],
  },
  {
    eco: 'B22',
    name: 'Сицилианская защита: вариант Алапина',
    englishName: 'Sicilian: Alapin Variation',
    moves: ['e4', 'c5', 'c3'],
  },
  {
    eco: 'B23',
    name: 'Сицилианская защита: закрытый вариант',
    englishName: 'Sicilian: Closed Variation',
    moves: ['e4', 'c5', 'Nc3'],
  },
  {
    eco: 'B30',
    name: 'Сицилианская защита: вариант Россолимо',
    englishName: 'Sicilian: Rossolimo Variation',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5'],
  },
  {
    eco: 'B33',
    name: 'Сицилианская защита: вариант Свешникова',
    englishName: 'Sicilian: Sveshnikov Variation',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5'],
  },
  {
    eco: 'B40',
    name: 'Сицилианская защита: вариант 2...e6',
    englishName: 'Sicilian: French Variation',
    moves: ['e4', 'c5', 'Nf3', 'e6'],
  },
  {
    eco: 'B50',
    name: 'Сицилианская защита: система 2...d6',
    englishName: 'Sicilian Defense: 2...d6',
    moves: ['e4', 'c5', 'Nf3', 'd6'],
  },
  {
    eco: 'B70',
    name: 'Сицилианская защита: вариант Дракона',
    englishName: 'Sicilian: Dragon Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'],
  },
  {
    eco: 'B90',
    name: 'Сицилианская защита: вариант Найдорфа',
    englishName: 'Sicilian: Najdorf Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
  },

  // C: Открытые дебюты и Французская защита
  {
    eco: 'C00',
    name: 'Французская защита',
    englishName: 'French Defense',
    moves: ['e4', 'e6'],
  },
  {
    eco: 'C02',
    name: 'Французская защита: закрытый вариант',
    englishName: 'French: Advance Variation',
    moves: ['e4', 'e6', 'd4', 'd5', 'e5'],
  },
  {
    eco: 'C11',
    name: 'Французская защита: классический вариант',
    englishName: 'French: Classical Variation',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6'],
  },
  {
    eco: 'C15',
    name: 'Французская защита: вариант Винавера',
    englishName: 'French: Winawer Variation',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4'],
  },
  {
    eco: 'C20',
    name: 'Дебют королевской пешки',
    englishName: "King's Pawn Game",
    moves: ['e4', 'e5'],
  },
  {
    eco: 'C23',
    name: 'Дебют слона',
    englishName: "Bishop's Opening",
    moves: ['e4', 'e5', 'Bc4'],
  },
  {
    eco: 'C25',
    name: 'Венская партия',
    englishName: 'Vienna Game',
    moves: ['e4', 'e5', 'Nc3'],
  },
  {
    eco: 'C30',
    name: 'Королевский гамбит',
    englishName: "King's Gambit",
    moves: ['e4', 'e5', 'f4'],
  },
  {
    eco: 'C41',
    name: 'Защита Филидора',
    englishName: 'Philidor Defense',
    moves: ['e4', 'e5', 'Nf3', 'd6'],
  },
  {
    eco: 'C42',
    name: 'Русская партия (Защита Петрова)',
    englishName: "Petrov's Defense",
    moves: ['e4', 'e5', 'Nf3', 'Nf6'],
  },
  {
    eco: 'C44',
    name: 'Шотландская партия',
    englishName: 'Scotch Game',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'],
  },
  {
    eco: 'C47',
    name: 'Дебют четырёх коней',
    englishName: 'Four Knights Game',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6'],
  },
  {
    eco: 'C50',
    name: 'Итальянская партия',
    englishName: 'Italian Game',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
  },
  {
    eco: 'C51',
    name: 'Гамбит Эванса',
    englishName: 'Evans Gambit',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4'],
  },
  {
    eco: 'C52',
    name: 'Гамбит Эванса: принятый вариант',
    englishName: 'Evans Gambit Accepted',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5'],
  },
  {
    eco: 'C55',
    name: 'Защита двух коней',
    englishName: 'Two Knights Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'],
  },
  {
    eco: 'C60',
    name: 'Испанская партия (Руй Лопес)',
    englishName: 'Ruy Lopez',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
  },
  {
    eco: 'C65',
    name: 'Испанская партия: Берлинская защита',
    englishName: 'Ruy Lopez: Berlin Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6'],
  },
  {
    eco: 'C78',
    name: 'Испанская партия: защита Морфи',
    englishName: 'Ruy Lopez: Morphy Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O'],
  },

  // D: Закрытые дебюты
  {
    eco: 'D00',
    name: 'Лондонская система',
    englishName: 'London System',
    moves: ['d4', 'd5', 'Bf4'],
  },
  {
    eco: 'D02',
    name: 'Лондонская система (через Кf3)',
    englishName: 'London System (Nf3)',
    moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'],
  },
  {
    eco: 'D06',
    name: 'Ферзевый гамбит',
    englishName: "Queen's Gambit",
    moves: ['d4', 'd5', 'c4'],
  },
  {
    eco: 'D10',
    name: 'Славянская защита',
    englishName: 'Slav Defense',
    moves: ['d4', 'd5', 'c4', 'c6'],
  },
  {
    eco: 'D20',
    name: 'Принятый ферзевый гамбит',
    englishName: "Queen's Gambit Accepted",
    moves: ['d4', 'd5', 'c4', 'dxc4'],
  },
  {
    eco: 'D30',
    name: 'Отказанный ферзевый гамбит',
    englishName: "Queen's Gambit Declined",
    moves: ['d4', 'd5', 'c4', 'e6'],
  },
  {
    eco: 'D80',
    name: 'Защита Грюнфельда',
    englishName: 'Grunfeld Defense',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'],
  },
  {
    eco: 'D92',
    name: 'Защита Грюнфельда (порядок ходов Рети)',
    englishName: 'Grunfeld Defense: Reti Move Order',
    moves: ['Nf3', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'd4', 'O-O', 'Bf4', 'd5'],
  },

  // E: Индийские защиты
  {
    eco: 'E00',
    name: 'Каталонское начало',
    englishName: 'Catalan Opening',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'g3'],
  },
  {
    eco: 'E12',
    name: 'Новоиндийская защита',
    englishName: "Queen's Indian Defense",
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6'],
  },
  {
    eco: 'E20',
    name: 'Защита Нимцовича',
    englishName: 'Nimzo-Indian Defense',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
  },
  {
    eco: 'E60',
    name: 'Староиндийская защита',
    englishName: "King's Indian Defense",
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7'],
  },
];

export const SAMPLE_GAMES = [
  {
    id: 'game-opera-1858',
    title: 'Оперная партия — Морфи vs Консультанты',
    subtitle: 'Париж, 1858 • Эталон быстрого развития и жертв',
    white: 'Пол Морфи',
    black: 'Герцог Брауншвейгский и граф Изуар',
    result: '1-0',
    timeControl: '15+0',
    difficulty: 'Учебная классика',
    summary:
      'Главная учебная партия в истории шахмат: Морфи демонстрирует цену темпа, открытых вертикалей и взаимодействия тяжёлых фигур, завершая атаку эффектной жертвой ферзя на b8.',
    keyNotes: {
      19: '10. Nxb5! — Морфи жертвует коня, чтобы не дать чёрным рокировать и мгновенно захватить открытую линию d.',
      25: '13. Rxd7! — классическое уничтожение защитника с сохранением смертельной связки.',
      31: '16. Qb8+!! — знаменитая жертва ферзя для отвлечения коня d7 перед матом ладьёй.',
    },
    pgn: `[Event "Оперная партия"]
[Site "Париж, Гранд-Опера"]
[Date "1858.11.02"]
[White "Пол Морфи"]
[Black "Герцог Брауншвейгский и граф Изуар"]
[Result "1-0"]
[TimeControl "900"]

1. e4 {[%clk 0:14:47]} e5 {[%clk 0:14:40]} 2. Nf3 {[%clk 0:14:39]} d6 {[%clk 0:14:25]} 3. d4 {[%clk 0:14:17]} Bg4 {[%clk 0:14:15]} 4. dxe5 {[%clk 0:14:00]} Bxf3 {[%clk 0:13:51]} 5. Qxf3 {[%clk 0:13:48]} dxe5 {[%clk 0:13:32]} 6. Bc4 {[%clk 0:13:41]} Nf6 {[%clk 0:13:18]} 7. Qb3 {[%clk 0:13:20]} Qe7 {[%clk 0:13:09]} 8. Nc3 {[%clk 0:13:04]} c6 {[%clk 0:12:46]} 9. Bg5 {[%clk 0:12:53]} b5 {[%clk 0:12:28]} 10. Nxb5 {[%clk 0:12:15]} cxb5 {[%clk 0:12:15]} 11. Bxb5+ {[%clk 0:11:55]} Nbd7 {[%clk 0:12:07]} 12. O-O-O {[%clk 0:11:40]} Rd8 {[%clk 0:11:45]} 13. Rxd7 {[%clk 0:10:55]} Rxd7 {[%clk 0:11:28]} 14. Rd1 {[%clk 0:10:31]} Qe6 {[%clk 0:11:16]} 15. Bxd7+ {[%clk 0:10:12]} Nxd7 {[%clk 0:11:09]} 16. Qb8+ {[%clk 0:09:44]} Nxb8 {[%clk 0:10:48]} 17. Rd8# {[%clk 0:09:35]} 1-0`,
  },
  {
    id: 'game-reti-1910',
    title: 'Миниатюра Рети — Тартаковер',
    subtitle: 'Вена, 1910 • Двойной шах и жертва ферзя',
    white: 'Рихард Рети',
    black: 'Савелий Тартаковер',
    result: '1-0',
    timeControl: '10+0',
    difficulty: 'Миниатюра',
    summary:
      'Короткая, но блестящая партия в защите Каро-Канн, показывающая сокрушительную силу двойного шаха и открытой линии d после длинной рокировки.',
    keyNotes: {
      15: '8. O-O-O! — Рети хладнокровно убирает короля и подготавливает смертельный рентген по вертикали d.',
      17: '9. Qd8+!! — блестящая жертва ферзя, завлекающая короля под двойной шах.',
      19: '10. Bg5+! — двойной шах от слона и ладьи не оставляет чёрным защиты.',
    },
    pgn: `[Event "Венский турнир"]
[Site "Вена"]
[Date "1910.04.12"]
[White "Рихард Рети"]
[Black "Савелий Тартаковер"]
[Result "1-0"]
[TimeControl "600"]

1. e4 {[%clk 0:09:47]} c6 {[%clk 0:09:40]} 2. d4 {[%clk 0:09:39]} d5 {[%clk 0:09:25]} 3. Nc3 {[%clk 0:09:17]} dxe4 {[%clk 0:09:15]} 4. Nxe4 {[%clk 0:09:00]} Nf6 {[%clk 0:08:51]} 5. Qd3 {[%clk 0:08:48]} e5 {[%clk 0:08:32]} 6. dxe5 {[%clk 0:08:41]} Qa5+ {[%clk 0:08:18]} 7. Bd2 {[%clk 0:08:20]} Qxe5 {[%clk 0:08:09]} 8. O-O-O {[%clk 0:07:55]} Nxe4 {[%clk 0:07:46]} 9. Qd8+ {[%clk 0:07:13]} Kxd8 {[%clk 0:07:28]} 10. Bg5+ {[%clk 0:07:07]} Kc7 {[%clk 0:07:15]} 11. Bd8# {[%clk 0:06:47]} 1-0`,
  },
  {
    id: 'game-evergreen-1852',
    title: 'Вечнозелёная партия — Андерсен vs Дюфрень',
    subtitle: 'Берлин, 1852 • Гамбит Эванса и каскад жертв',
    white: 'Адольф Андерсен',
    black: 'Жан Дюфрень',
    result: '1-0',
    timeControl: '30+0',
    difficulty: 'Комбинационная',
    summary:
      'Вершина романтических шахмат XIX века: тихий ход 19. Rad1! создаёт неудержимую матовую сеть, после чего Андерсен жертвует ладью и ферзя.',
    keyNotes: {
      37: '19. Rad1!! — тихий ход перед бурей: белые не боятся взятия на f3, связывая ферзя и коня чёрных.',
      39: '20. Rxe7+! — начало форсированного мата в 5 ходов.',
      41: '21. Qxd7+!! — жертва ферзя, затягивающая чёрного короля в геометрический мат двумя слонами.',
    },
    pgn: `[Event "Вечнозелёная партия"]
[Site "Берлин"]
[Date "1852.06.01"]
[White "Адольф Андерсен"]
[Black "Жан Дюфрень"]
[Result "1-0"]
[TimeControl "1800"]

1. e4 {[%clk 0:29:47]} e5 {[%clk 0:29:40]} 2. Nf3 {[%clk 0:29:39]} Nc6 {[%clk 0:29:25]} 3. Bc4 {[%clk 0:29:17]} Bc5 {[%clk 0:29:15]} 4. b4 {[%clk 0:29:00]} Bxb4 {[%clk 0:28:51]} 5. c3 {[%clk 0:28:48]} Ba5 {[%clk 0:28:32]} 6. d4 {[%clk 0:28:41]} exd4 {[%clk 0:28:18]} 7. O-O {[%clk 0:28:06]} d3 {[%clk 0:28:09]} 8. Qb3 {[%clk 0:27:50]} Qf6 {[%clk 0:27:46]} 9. e5 {[%clk 0:27:39]} Qg6 {[%clk 0:27:28]} 10. Re1 {[%clk 0:27:33]} Nge7 {[%clk 0:27:15]} 11. Ba3 {[%clk 0:27:13]} b5 {[%clk 0:27:07]} 12. Qxb5 {[%clk 0:26:58]} Rb8 {[%clk 0:26:45]} 13. Qa4 {[%clk 0:26:48]} Bb6 {[%clk 0:26:28]} 14. Nbd2 {[%clk 0:26:24]} Bb7 {[%clk 0:26:16]} 15. Ne4 {[%clk 0:26:05]} Qf5 {[%clk 0:26:09]} 16. Bxd3 {[%clk 0:25:51]} Qh5 {[%clk 0:25:48]} 17. Nf6+ {[%clk 0:24:46]} gxf6 {[%clk 0:25:32]} 18. exf6 {[%clk 0:24:23]} Rg8 {[%clk 0:25:21]} 19. Rad1 {[%clk 0:22:48]} Qxf3 {[%clk 0:25:15]} 20. Rxe7+ {[%clk 0:21:56]} Nxe7 {[%clk 0:24:55]} 21. Qxd7+ {[%clk 0:21:16]} Kxd7 {[%clk 0:24:40]} 22. Bf5+ {[%clk 0:20:54]} Ke8 {[%clk 0:24:30]} 23. Bd7+ {[%clk 0:20:37]} Kf8 {[%clk 0:24:06]} 24. Bxe7# {[%clk 0:20:25]} 1-0`,
  },
  {
    id: 'game-fischer-1956',
    title: 'Партия века — Д. Бирн vs Р. Фишер',
    subtitle: 'Нью-Йорк, 1956 • Гениальная жертва ферзя 13-летнего Фишера',
    white: 'Дональд Бирн',
    black: 'Роберт Фишер',
    result: '0-1',
    timeControl: '60+0',
    difficulty: 'Гроссмейстерская',
    summary:
      '13-летний Бобби Фишер жертвует ферзя ходом 17... Be6!! и запускает «мельницу» из коня и слонов, полностью сметая позицию белых и завершая партию матом в центре доски.',
    keyNotes: {
      22: '11... Na4! — Фишер начинает контратаку на ослабленный центр и ферзевый фланг белых.',
      34: '17... Be6!! — бессмертная жертва ферзя: белые не могут избежать разгромной «мельницы».',
      48: '24... Ra4 — после «мельницы» чёрные получают ладью, два слона и коня за ферзя с решающей атакой.',
    },
    pgn: `[Event "Мемориал Розенвальда"]
[Site "Нью-Йорк"]
[Date "1956.10.17"]
[White "Дональд Бирн"]
[Black "Роберт Фишер"]
[Result "0-1"]
[TimeControl "3600"]

1. Nf3 {[%clk 0:59:47]} Nf6 {[%clk 0:59:40]} 2. c4 {[%clk 0:59:39]} g6 {[%clk 0:59:25]} 3. Nc3 {[%clk 0:59:17]} Bg7 {[%clk 0:59:15]} 4. d4 {[%clk 0:59:00]} O-O {[%clk 0:58:51]} 5. Bf4 {[%clk 0:58:48]} d5 {[%clk 0:58:32]} 6. Qb3 {[%clk 0:58:41]} dxc4 {[%clk 0:58:18]} 7. Qxc4 {[%clk 0:58:20]} c6 {[%clk 0:58:09]} 8. e4 {[%clk 0:58:04]} Nbd7 {[%clk 0:57:46]} 9. Rd1 {[%clk 0:57:53]} Nb6 {[%clk 0:57:28]} 10. Qc5 {[%clk 0:57:47]} Bg4 {[%clk 0:57:15]} 11. Bg5 {[%clk 0:57:27]} Na4 {[%clk 0:54:55]} 12. Qa3 {[%clk 0:57:12]} Nxc3 {[%clk 0:54:33]} 13. bxc3 {[%clk 0:57:02]} Nxe4 {[%clk 0:54:16]} 14. Bxe7 {[%clk 0:56:38]} Qb6 {[%clk 0:54:04]} 15. Bc4 {[%clk 0:56:19]} Nxc3 {[%clk 0:53:57]} 16. Bc5 {[%clk 0:56:05]} Rfe8+ {[%clk 0:53:36]} 17. Kf1 {[%clk 0:55:56]} Be6 {[%clk 0:49:16]} 18. Bxb6 {[%clk 0:55:33]} Bxc4+ {[%clk 0:49:05]} 19. Kg1 {[%clk 0:55:15]} Ne2+ {[%clk 0:48:59]} 20. Kf1 {[%clk 0:55:02]} Nxd4+ {[%clk 0:48:39]} 21. Kg1 {[%clk 0:54:54]} Ne2+ {[%clk 0:48:24]} 22. Kf1 {[%clk 0:54:32]} Nc3+ {[%clk 0:48:14]} 23. Kg1 {[%clk 0:54:15]} axb6 {[%clk 0:47:50]} 24. Qb4 {[%clk 0:54:03]} Ra4 {[%clk 0:46:20]} 25. Qxb6 {[%clk 0:53:56]} Nxd1 {[%clk 0:46:06]} 26. h3 {[%clk 0:53:35]} Rxa2 {[%clk 0:45:57]} 27. Kh2 {[%clk 0:53:19]} Nxf2 {[%clk 0:45:34]} 28. Re1 {[%clk 0:53:08]} Rxe1 {[%clk 0:45:16]} 29. Qd8+ {[%clk 0:53:02]} Bf8 {[%clk 0:45:03]} 30. Nxe1 {[%clk 0:52:42]} Bd5 {[%clk 0:44:55]} 31. Nf3 {[%clk 0:52:27]} Ne4 {[%clk 0:44:33]} 32. Qb8 {[%clk 0:52:17]} b5 {[%clk 0:44:16]} 33. h4 {[%clk 0:51:53]} h5 {[%clk 0:44:04]} 34. Ne5 {[%clk 0:51:34]} Kg7 {[%clk 0:43:57]} 35. Kg1 {[%clk 0:51:20]} Bc5+ {[%clk 0:43:36]} 36. Kf1 {[%clk 0:51:11]} Ng3+ {[%clk 0:43:20]} 37. Ke1 {[%clk 0:50:48]} Bb4+ {[%clk 0:42:05]} 38. Kd1 {[%clk 0:50:30]} Bb3+ {[%clk 0:41:59]} 39. Kc1 {[%clk 0:50:17]} Ne2+ {[%clk 0:41:39]} 40. Kb1 {[%clk 0:50:09]} Nc3+ {[%clk 0:41:24]} 41. Kc1 {[%clk 0:49:47]} Rc2# {[%clk 0:41:14]} 0-1`,
  },
  {
    id: 'game-kasparov-1999',
    title: 'Бессмертная Каспарова — Каспаров vs Топалов',
    subtitle: 'Вейк-ан-Зее, 1999 • 24. Rxd4!! и охота на короля через всю доску',
    white: 'Гарри Каспаров',
    black: 'Веселин Топалов',
    result: '1-0',
    timeControl: '90+0',
    difficulty: 'Шедевр расчёта',
    summary:
      'Один из величайших тактических расчётов в истории шахмат: Каспаров жертвует две ладьи и прогоняет чёрного короля от a7 до d1 под шквалом шахов.',
    keyNotes: {
      47: '24. Rxd4!! — невероятная жертва ладьи, вскрывающая позицию чёрного короля.',
      49: '25. Re7+! — ладья вторгается с шахом, не позволяя чёрным консолидироваться.',
      65: '33. c3+! — король чёрных затаскивается вглубь лагеря белых, где теряет всю армию.',
      73: '37. Rd7! — финальный удар, после которого чёрные остаются без ладьи и сдаются на 44-м ходу.',
    },
    pgn: `[Event "Hoogovens Wijk aan Zee"]
[Site "Вейк-ан-Зее"]
[Date "1999.01.20"]
[White "Гарри Каспаров"]
[Black "Веселин Топалов"]
[Result "1-0"]
[TimeControl "5400"]

1. e4 {[%clk 1:29:47]} d6 {[%clk 1:29:40]} 2. d4 {[%clk 1:29:39]} Nf6 {[%clk 1:29:25]} 3. Nc3 {[%clk 1:29:17]} g6 {[%clk 1:29:15]} 4. Be3 {[%clk 1:29:00]} Bg7 {[%clk 1:28:51]} 5. Qd2 {[%clk 1:28:48]} c6 {[%clk 1:28:32]} 6. f3 {[%clk 1:28:41]} b5 {[%clk 1:28:18]} 7. Nge2 {[%clk 1:28:20]} Nbd7 {[%clk 1:28:09]} 8. Bh6 {[%clk 1:28:04]} Bxh6 {[%clk 1:27:46]} 9. Qxh6 {[%clk 1:27:53]} Bb7 {[%clk 1:27:28]} 10. a3 {[%clk 1:27:47]} e5 {[%clk 1:27:15]} 11. O-O-O {[%clk 1:27:27]} Qe7 {[%clk 1:27:07]} 12. Kb1 {[%clk 1:27:12]} a6 {[%clk 1:26:45]} 13. Nc1 {[%clk 1:27:02]} O-O-O {[%clk 1:26:28]} 14. Nb3 {[%clk 1:26:38]} exd4 {[%clk 1:26:16]} 15. Rxd4 {[%clk 1:26:19]} c5 {[%clk 1:26:09]} 16. Rd1 {[%clk 1:26:05]} Nb6 {[%clk 1:25:48]} 17. g3 {[%clk 1:25:56]} Kb8 {[%clk 1:25:32]} 18. Na5 {[%clk 1:25:33]} Ba8 {[%clk 1:25:21]} 19. Bh3 {[%clk 1:25:15]} d5 {[%clk 1:25:15]} 20. Qf4+ {[%clk 1:25:02]} Ka7 {[%clk 1:24:55]} 21. Rhe1 {[%clk 1:24:54]} d4 {[%clk 1:24:40]} 22. Nd5 {[%clk 1:24:32]} Nbxd5 {[%clk 1:24:30]} 23. exd5 {[%clk 1:24:15]} Qd6 {[%clk 1:24:06]} 24. Rxd4 {[%clk 1:17:15]} cxd4 {[%clk 1:23:47]} 25. Re7+ {[%clk 1:14:15]} Kb6 {[%clk 1:23:33]} 26. Qxd4+ {[%clk 1:13:54]} Kxa5 {[%clk 1:23:24]} 27. b4+ {[%clk 1:12:04]} Ka4 {[%clk 1:23:01]} 28. Qc3 {[%clk 1:11:53]} Qxd5 {[%clk 1:22:43]} 29. Ra7 {[%clk 1:11:47]} Bb7 {[%clk 1:22:30]} 30. Rxb7 {[%clk 1:11:27]} Qc4 {[%clk 1:22:22]} 31. Qxf6 {[%clk 1:11:12]} Kxa3 {[%clk 1:22:00]} 32. Qxa6+ {[%clk 1:11:02]} Kxb4 {[%clk 1:21:43]} 33. c3+ {[%clk 1:08:52]} Kxc3 {[%clk 1:21:31]} 34. Qa1+ {[%clk 1:08:33]} Kd2 {[%clk 1:21:24]} 35. Qb2+ {[%clk 1:08:19]} Kd1 {[%clk 1:21:03]} 36. Bf1 {[%clk 1:08:10]} Rd2 {[%clk 1:20:47]} 37. Rd7 {[%clk 1:06:35]} Rxd7 {[%clk 1:20:36]} 38. Bxc4 {[%clk 1:06:17]} bxc4 {[%clk 1:20:30]} 39. Qxh8 {[%clk 1:06:04]} Rd3 {[%clk 1:20:10]} 40. Qa8 {[%clk 1:05:56]} c3 {[%clk 1:19:55]} 41. Qa4+ {[%clk 1:05:34]} Ke1 {[%clk 1:19:45]} 42. f4 {[%clk 1:05:17]} f5 {[%clk 1:19:21]} 43. Kc1 {[%clk 1:05:05]} Rd2 {[%clk 1:19:02]} 44. Qa7 {[%clk 1:04:58]} 1-0`,
  },
];

/**
 * Автоматически определяет дебют из базы ECO по массиву SAN-ходов.
 * Возвращает наиболее специфичное (самое длинное) совпадение префикса.
 */
export function detectEcoOpening(sanMoves = []) {
  if (!Array.isArray(sanMoves) || sanMoves.length === 0) {
    return null;
  }

  let bestMatch = null;
  for (const entry of ECO_DATABASE) {
    if (entry.moves.length > sanMoves.length) continue;
    let matched = true;
    for (let i = 0; i < entry.moves.length; i += 1) {
      const a = sanMoves[i].replace(/[+#!?]/g, '');
      const b = entry.moves[i].replace(/[+#!?]/g, '');
      if (a !== b) {
        matched = false;
        break;
      }
    }
    if (matched) {
      if (!bestMatch || entry.moves.length > bestMatch.moves.length) {
        bestMatch = entry;
      }
    }
  }

  return bestMatch;
}

/**
 * Извлекает таймстемпы {[%clk H:MM:SS]} из PGN в порядке полуходов.
 * Возвращает массив строк длиной, соответствующей количеству комментариев %clk.
 */
export function parseClkFromPgn(pgn = '') {
  if (!pgn || typeof pgn !== 'string') return [];
  const clocks = [];
  const regex = /\[%clk\s+([0-9:]+(?:\.[0-9]+)?)\]/g;
  let match = regex.exec(pgn);
  while (match !== null) {
    clocks.push(match[1]);
    match = regex.exec(pgn);
  }
  return clocks;
}