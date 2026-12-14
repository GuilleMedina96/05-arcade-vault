# SPEC 10 — Jugar en móvil con mandos arcade táctiles

> **Estado:** Implementada
> **Depende de:** SPEC 05 (patrón de motor + canvas y marco `.crt`), SPEC 06 (`ScoreSubmit` y `LeaderboardPanel`), SPEC 07 (Tetris y `lib/games/input.ts`), SPEC 08 (Arkanoid), SPEC 09 (Snake)
> **Fecha:** 2026-12-10
> **Objetivo:** Que Asteroids, Tetris, Arkanoid y Snake se puedan jugar en un dispositivo táctil, en vertical y horizontal, con un modo consola de flechas y botones arcade.

---

## Alcance

**Dentro:**

- Detección de dispositivo táctil con `(pointer: coarse)`. El escritorio no cambia, salvo la pausa nueva de Asteroids.
- **Modo consola:** al abrir una página de juego en táctil, el juego y los mandos ocupan toda la ventana, sin scroll. Tiene un botón **SALIR** que devuelve a la página normal (título, selector de skins y Top 10) y un botón **JUGAR** en la página para volver.
- Entrar y salir del modo consola no desmonta el canvas ni reinicia la partida. Salir pausa el juego.
- **Selector de skin** también dentro del modo consola, junto a SALIR; cambiar de skin no reinicia la partida.
- **Botones de flecha** en cruz. Se activan al tocarlos y el pulgar puede deslizarse de una a otra.
- **Botones de acción** solo donde se usan, más **START** y **PAUSA** en los cuatro juegos:

| Juego     | Flechas                                                | Botones                  |
| --------- | ------------------------------------------------------ | ------------------------ |
| Asteroids | ← → girar, ↑ propulsar (8 direcciones, con diagonales) | A disparar               |
| Tetris    | ← → mover, ↓ bajar (4 direcciones)                     | A rotar, B caída directa |
| Arkanoid  | ← → mover la pala (2 direcciones)                      | A saque                  |
| Snake     | ← → ↑ ↓ girar (4 direcciones)                          | ninguno                  |

- **Esperar START:** en táctil ningún juego avanza hasta que el jugador pulsa START (o A/B donde el juego usa Espacio). Tetris y Asteroids ganan para esto un estado de espera que solo se activa en táctil.
- **Pausa en Asteroids**, con el botón PAUSA y con la tecla `P` (también en escritorio).
- **Pausa automática** en táctil: al ocultar la pestaña o la app, al bloquear el móvil, al girarlo y al salir del modo consola. No se reanuda sola.
- Vertical (juego arriba, mandos abajo) y horizontal (flechas a la izquierda, juego en el centro, botones a la derecha).
- Textos del canvas adaptados en táctil ("PULSA START" en vez de "ESPACIO PARA…", sin referencias a teclas).
- Al terminar la partida en modo consola, el formulario de puntuación aparece **superpuesto** al juego, con ENVIAR y OMITIR; tras enviar, un botón **CERRAR**.
- En táctil se oculta la leyenda de teclas (`.game-controls`).

**Fuera de alcance (para otras specs):**

- Revisión móvil de inicio, biblioteca, ranking, "acerca de" y menú de navegación.
- Vibración, pantalla completa del navegador (Fullscreen API), sonido nuevo, PWA e instalación.
- Gestos sobre el canvas, arrastrar la pala, mandos físicos (Gamepad API) y botones remapeables.
- Cambios en la base de datos, `submitScore`, `LeaderboardPanel`, `lib/scores.ts` y las reglas de los juegos.
- Tests automatizados.

---

## Modelo de datos

No hay datos nuevos ni persistencia. Solo estructuras en el cliente.

Los mandos emiten `KeyboardEvent` sintéticos en `window`, de modo que `createInput` los lee igual que un teclado real:

```ts
// lib/games/virtual-input.ts
export const START_CODE = "VirtualStart"; // ningún teclado físico lo genera

export function pressKey(code: string): void; // keydown, ignora repetidos
export function releaseKey(code: string): void; // keyup
export function releaseAll(): void; // suelta todo lo que siga pulsado

export const PAUSE_EVENT = "av:pause";
export function requestPause(): void; // dispara PAUSE_EVENT en window
```

`lib/games/input.ts` añade a `Input`:

```ts
/** true una sola vez tras recibir PAUSE_EVENT; el motor pausa (no alterna). */
pauseRequested: () => boolean;
```

Contrato de los cuatro motores:

```ts
options?: {
  onGameOver?: (score: number) => void;
  getSkin?: () => SkinId;
  touch?: boolean; // espera a START al cargar y muestra textos táctiles
};
```

Configuración de mandos por juego:

```ts
// components/touch-controls.tsx
type Direction = "up" | "down" | "left" | "right";

type TouchLayout = {
  arrows: Partial<Record<Direction, string>>; // dirección → KeyboardEvent.code
  diagonals?: boolean; // solo Asteroids
  buttons: { label: "A" | "B"; code: string; name: string }[];
};
```

| Mando   | Código que emite                                     |
| ------- | ---------------------------------------------------- |
| Flechas | `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` |
| A       | `Space` (Asteroids, Arkanoid), `ArrowUp` (Tetris)    |
| B       | `Space` (Tetris)                                     |
| START   | `VirtualStart`                                       |
| PAUSA   | `KeyP`                                               |

`VirtualStart` solo actúa en espera o tras GAME OVER/victoria, nunca como disparo o caída durante la partida.

---

## Plan de implementación

Antes del paso 1, leer en `node_modules/next/dist/docs/` las guías de Client Components, `viewport` y `cacheComponents` (`AGENTS.md`). Para flechas, botones y modo consola, usar el skill `/frontend-design`.

1. **Entrada virtual y pausa.** Crear `lib/games/virtual-input.ts` y añadir `pauseRequested` a `lib/games/input.ts`. Verificación: `npx tsc --noEmit` y los cuatro juegos siguen igual con teclado.
2. **Motores.** En los cuatro `engine.ts`: aceptar `VirtualStart` donde hoy se usa Espacio para empezar o reiniciar, atender `pauseRequested`, añadir la opción `touch` (estado de espera y textos) y añadir la pausa a Asteroids (`P`, overlay "PAUSA" con los colores de cada skin). Actualizar la leyenda de controles de `app/juegos/asteroids/page.tsx`. Verificación: en escritorio Tetris y Asteroids arrancan solos como antes y `P` pausa Asteroids.
3. **Mandos.** Crear `components/touch-controls.tsx` (flechas y botones con Pointer Events, `setPointerCapture`, multitáctil y `touch-action: none`) y sus estilos en `app/globals.css`. Suelta todas las teclas en `pointercancel`, `blur` y al desmontarse. Verificación: aún no visible para el usuario; sin errores de lint ni de tipos.
4. **Modo consola en Snake.** Crear `components/game-console.tsx`, que envuelve el monitor, los mandos y el formulario: detecta `(pointer: coarse)`, gestiona SALIR/JUGAR, la pausa automática y el panel superpuesto. El modo consola se activa solo con clases CSS sobre el mismo árbol, para no remontar el canvas. Integrarlo en `components/snake-game.tsx`. Verificación: Snake se juega entero con emulación táctil en vertical y horizontal.
5. **Resto de juegos.** Integrar `game-console` en `tetris-game.tsx` (monitor 3:4), `arkanoid-game.tsx` y `asteroids-game.tsx` con su `TouchLayout`. Verificación: los tres se juegan enteros con emulación táctil.
6. **Puntuación en táctil.** Añadir el botón CERRAR y el texto táctil a `components/score-submit.tsx`. Verificación: enviar y omitir funcionan desde el panel y el Top 10 se actualiza al salir.
7. **Cierre.** `npm run lint`, `npx tsc --noEmit`, `npx prettier --check .`, `npm run build`, pruebas con Playwright en 390×844 y 844×390 y prueba en un móvil real por la red local (`allowedDevOrigins` en `next.config.ts`).

---

## Criterios de aceptación

- [ ] `npm run lint`, `npx tsc --noEmit`, `npx prettier --check .` y `npm run build` terminan sin errores.
- [ ] En escritorio con ratón no aparece ningún mando ni botón JUGAR, y el teclado funciona como antes en los cuatro juegos.
- [ ] En táctil, las cuatro páginas de juego se abren en modo consola con el juego parado.
- [ ] A 390×844 y 844×390 se ven a la vez el juego completo y todos sus mandos, sin scroll y sin deformar el canvas.
- [ ] START inicia la partida y, tras GAME OVER o victoria y cerrar el formulario, inicia otra. Durante la partida, START no dispara ni hace caída directa.
- [ ] Cada juego muestra solo los botones de la tabla y cada mando hace la acción indicada.
- [ ] En Asteroids se puede girar, propulsar y disparar a la vez (esquina entre ↑ y ← o → más A, con dos dedos).
- [ ] En Tetris y Arkanoid, mantener una flecha repite o mantiene el movimiento; al soltarla se detiene.
- [ ] En Snake, mantener una flecha o deslizar el pulgar registra cada cambio de dirección una vez.
- [ ] PAUSA pausa y reanuda en los cuatro juegos; `P` pausa Asteroids en escritorio.
- [ ] Cambiar de app, bloquear, girar el móvil o pulsar SALIR deja el juego en pausa, sin teclas atascadas.
- [ ] SALIR muestra título, skins y Top 10; JUGAR vuelve a la misma partida, con la misma puntuación.
- [ ] Al terminar, el formulario aparece sobre el juego; escribir el alias no mueve el juego, ENVIAR inserta una sola fila y OMITIR no inserta nada.
- [ ] Ningún texto del canvas menciona teclas en táctil.
- [ ] Tocar o arrastrar los mandos no hace scroll, zoom, selección de texto ni abre el menú contextual.
- [ ] Navegar a otra página y volver no duplica listeners, bucles ni pulsaciones.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación.

---

## Decisiones

- **Sí:** mandos en pantalla estilo recreativa. Decisión del usuario.
- **No:** gestos sobre el canvas ni esquema híbrido.
- **Sí:** botones de flecha en cruz. Decisión del usuario tras probar en el móvil.
- **No:** joystick de palanca, fijo o flotante. Se implementaron los dos y en móvil real resultaron incómodos.
- **Sí:** diagonales solo en Asteroids. Con 4 direcciones no se podría girar y propulsar a la vez; en Snake y Tetris las diagonales causarían giros o caídas accidentales.
- **Sí:** solo los botones necesarios, no un panel fijo A B C.
- **Sí:** modo consola a pantalla de ventana, no mandos fijos bajo la página actual: en horizontal no caben.
- **Sí:** esperar START en táctil. Escritorio sin cambios.
- **Sí:** pausa en Asteroids también con teclado.
- **Sí:** formulario de puntuación superpuesto, sin salir del modo consola.
- **Sí:** detectar con `(pointer: coarse)`, no por ancho de ventana.
- **Sí:** eventos de teclado sintéticos. Reutilizan `createInput` y los listeners de los componentes sin una segunda vía de entrada en cada motor.
- **Sí:** `VirtualStart` en vez de reutilizar Espacio, que durante la partida dispara o deja caer la pieza.
- **Sí:** evento de pausa aparte de `KeyP`, porque `P` alterna y podría reanudar un juego ya pausado.
- **No:** vibración ni Fullscreen API (sin soporte en iPhone).
- La SPEC 09 daba el móvil por no jugable; esta spec levanta esa limitación.

---

## Riesgos

| Riesgo                                                                                                      | Mitigación                                                                                            |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Un `transform` en un ancestro (p. ej. la animación `.fade-in`) rompe el `position: fixed` del modo consola. | Comprobarlo en el paso 4; quitar el `transform` del ancestro o usar un portal sin remontar el canvas. |
| La barra del navegador móvil o el notch recortan los mandos.                                                | `100dvh`, `env(safe-area-inset-*)` y `viewportFit: "cover"`.                                          |
| Un toque perdido deja una dirección pulsada.                                                                | `releaseAll` en `pointercancel`, `blur`, pausa y desmontaje.                                          |
| El teclado virtual tapa el formulario al escribir el alias.                                                 | Panel con scroll propio y probado en móvil real.                                                      |
| El texto del canvas (800×600) se ve muy pequeño en vertical.                                                | Revisar en el paso 5 y agrandar las fuentes de avisos cuando `touch` sea true.                        |
| Los sonidos de Arkanoid no suenan en iOS sin un gesto directo, porque se reproducen desde el bucle.         | Se acepta; no bloquea la partida.                                                                     |
| La emulación no reproduce el multitáctil ni las barras de iOS.                                              | Prueba obligatoria en móvil real en el paso 7.                                                        |
