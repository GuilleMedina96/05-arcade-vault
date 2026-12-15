# Estado móvil

| Pantalla               | Vertical | Horizontal | Ficheros tocados                           | Última revisión |
| ---------------------- | -------- | ---------- | ------------------------------------------ | --------------- |
| inicio                 | ok       | ok         | globals.css                                | 2026-12-14      |
| biblioteca             | ok       | ok         | globals.css                                | 2026-12-14      |
| ranking                | ok       | ok         | globals.css                                | 2026-12-14      |
| acerca de              | ok       | ok         | globals.css                                | 2026-12-14      |
| menú y pie             | ok       | ok         | globals.css, nav.tsx, footer.tsx           | 2026-12-14      |
| asteroids (consola)    | ok       | ok         | globals.css, lib/games/asteroids/engine.ts | 2026-12-14      |
| tetris (consola)       | ok       | ok         | globals.css, lib/games/tetris/engine.ts    | 2026-12-14      |
| arkanoid (consola)     | ok       | ok         | globals.css, lib/games/arkanoid/engine.ts  | 2026-12-14      |
| snake (consola)        | ok       | ok         | globals.css, lib/games/snake/engine.ts     | 2026-12-14      |
| páginas de juego (web) | ok       | ok         | globals.css                                | 2026-12-14      |

`ok` = verificado solo en emulación (Chromium), no en móvil real. Cambios del 2026-12-14 sin commitear.

## Pendiente en móvil real

- Multitáctil con dedos (Asteroids: girar + propulsar + A) y deslizar el pulgar entre flechas.
- Teclado virtual sobre el formulario de puntuación (vertical y horizontal) y sobre contacto; sin zoom al enfocar.
- Barras de Safari/Chrome con `100dvh`; notch e indicador de inicio en ambas orientaciones.
- Pausa al bloquear el móvil y al cambiar de app; pulsación larga sin menú contextual ni selección.
- Legibilidad del HUD del canvas a 360px y del texto gris tenue (`--ink-faint`).
- Sonidos de Arkanoid en iOS.

## Notas

- Breakpoints web: `max-width` 900 (texto a 12px), 720 (márgenes 16px), 600 (biblioteca a 2 columnas), 520 (ticker, cabeceras, botones). Zonas de 44px, inputs a 16px y safe-area van en `pointer: coarse`.
- Consola: skins y SALIR se quedan a 10px a propósito; a 12px la barra se parte a 360px y el monitor encoge.
- Verificación táctil: `browser.newContext({ hasTouch: true, isMobile: true })` desde `browser_run_code_unsafe`; multitáctil con CDP `Input.dispatchTouchEvent`.
- Antes de auditar, comprobar que el CSS servido contiene `.console-exit`: el 2026-12-14 un `next dev` ya abierto servía CSS sin los estilos de la SPEC 10. Alternativa: `npm run build` y `npm run start -- -p 3100`.
- Comparar escritorio antes/después: congelar animaciones, ocultar canvas, `scrollTo(0, 0)` (si no, la barra fija sale a media página).
- Game over sin enviar nada: START en Snake y esperar a chocar.
- Fallos ajenos al móvil, avisados y sin tocar: `/auth` da 404 (CTAs de inicio); `.cover-snake::after` tiene CSS inválido (portada lisa); en inicio queda la cuarta tarjeta sola; el menú no enlaza Biblioteca.
