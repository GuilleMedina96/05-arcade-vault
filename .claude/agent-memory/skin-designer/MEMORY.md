# Estado de skins

| Juego     | classic | neon | retro | Ficheros tocados                                                                                             | Última revisión                                               |
| --------- | ------- | ---- | ----- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| asteroids | ok      | ok   | ok    | lib/games/asteroids/{skins,engine,entities}.ts, components/asteroids-game.tsx, app/juegos/asteroids/page.tsx | 2026-12-01 (visual ok; balas cuadradas retro sin ver en vivo) |
| tetris    | ok      | ok   | ok    | lib/games/tetris/{skins,engine}.ts, components/tetris-game.tsx, app/juegos/tetris/page.tsx                   | 2026-12-01 (visual ok)                                        |
| arkanoid  | ok      | ok   | ok    | lib/games/arkanoid/{skins,engine}.ts, components/arkanoid-game.tsx, app/juegos/arkanoid/page.tsx             | 2026-12-01 (visual ok)                                        |
| snake     | ok      | ok   | ok    | lib/games/snake/{skins,engine}.ts, components/snake-game.tsx, app/juegos/snake/page.tsx                      | 2026-12-01 (visual ok)                                        |

## Notas

- Infra común: `lib/games/skins.ts` (SkinId, SKINS, readSkin/writeSkin/subscribeSkin, setGlow), `components/skin-selector.tsx` (`SkinSelector` + hook `useSkin()` con useSyncExternalStore, SSR = classic), estilos `.skin-*` en `app/globals.css`.
- Persistencia: localStorage `av-skin`, evento propio `av-skin-change`.
- Patrón por juego: `lib/games/<juego>/skins.ts` con `Record<SkinId, <Game>Skin>`; el motor recibe `options.getSkin()` y lo lee cada fotograma (cambio en caliente); el componente guarda la skin en una ref actualizada por `useSkin()`.
- Selector: dentro de `<header className="game-head">`, tras el párrafo (visible sin scroll, encima del canvas). Mismo sitio en los 4 juegos. Las fórmulas de ancho del CRT en globals.css usan 574px (antes 526) para descontar la fila del selector.
- `lib/games/input.ts` ignora teclas con foco dentro de `[role="radiogroup"]`.
- Paletas: neon = fondo #05020f, cian #00f5ff, magenta #ff2bd6, lima #b6ff00, glow 12. retro = verde fósforo (#041a07 fondo, #33ff66/#22cc4a/#aaffbb) sin glow; tetris retro usa 4 tonos Game Boy (#0f380f/#306230/#8bac0f/#9bbc0f).
- Sprites: arkanoid `useSprites` (classic = spritesheet; neon/retro = formas vectoriales con paleta, explosión como destello). snake `fruitStyle` ("sprites" = fruits.png, neon añade halo con shadowBlur; "pixel" = manzana plana 8x8 en retro). Sin recolorear PNG.
- asteroids retro: balas cuadradas (`squareBullets`).
- Convención: classic importa constantes originales (tetris COLORS/GRID_LINE) para no duplicar valores.
- `npm run lint` global falla por ficheros de `references/`; lintear con `npx eslint lib/games components app/juegos`.
- Verificación visual: headless Chrome por CDP (script en scratchpad, user-data-dir absoluto, arranque lento ~20s); no hay herramientas de navegador MCP.
- Prettier (hook) puede reescribir finales de línea de ficheros no tocados (CRLF); git diff --stat solo muestra cambios reales.
