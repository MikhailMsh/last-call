# LAST CALL — Последний звонок

Пиксельный нуар-детектив. Сан-Меридиан, 1996. Глава 1 «Тот, кто позвонил», полностью играбельна.

## Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # обычная сборка в dist/
npm run single     # один самодостаточный index.html в dist-single/
```

Отладочный переход к сцене: `?scene=location&id=morgue`, `?scene=interrogation&id=frank`, `?scene=board`, `?scene=gallery`.

## Стек

Phaser 3.90, TypeScript (strict), Vite. Ни одного внешнего ассета: вся графика генерируется кодом в палитре
(`src/game/art`), вся музыка и звуки синтезируются WebAudio (`src/game/audio`). Шрифты Tiny5 и Press Start 2P (SIL OFL) запекаются в битмап-шрифты при загрузке.

## Структура

- `src/content/` — весь сюжет как данные: улики, персонажи, сценарии, допросы, доска, локации (глава 1).
- `src/game/systems`, `src/game/state` — состояние, сохранения (localStorage, 3 слота + автосохранение), настройки.
- `src/game/scenes` — сцены Phaser: титул, интро, локации, диалоги, допросы, улики, доска, дорога, меню, финал.
- `docs/` — дизайн-документ, арт-дирекшн, заметки по звуку.
