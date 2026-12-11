# SPEC GJ neon-marsh 02 — Mecánicas de Pantano Neón

> **Estado:** Draft
> **Depende de:** SPEC 05, 06, 07, 08, 09 y SPEC GJ neon-marsh 01 (motor, página, migración y enlaces ya creados)
> **Fecha:** 2026-12-01
> **Objetivo:** Convertir el mapa único de Pantano Neón en una campaña de 10 niveles con dificultad progresiva, tortugas que se sumergen, cocodrilos, mosca bonus y la habilidad Pulso que congela el tráfico, y recalcular el máximo de puntuación.

---

## Por qué existe esta spec

Con la SPEC 01 el juego tiene un solo mapa fijo: se aprende en dos partidas y se acaba al llenar cinco nidos. Esta spec añade lo que lo hace propio ("Frogger" con una vuelta original, decisión del agente game-jam por el tema): una progresión de 10 niveles, peligros nuevos en el río que obligan a decidir rápido, un bonus de riesgo (la mosca) y una habilidad corta, **Pulso**, que congela el tráfico de la carretera y da al jugador una herramienta propia, sin parecerse a ningún juego concreto.

Se mantiene la plataforma intacta: misma fila en `games`, mismo `submitScore`, mismo ranking. El máximo de puntuación crece, así que se recalcula y se comprueba contra el tope de 1 000 000.

---

## Alcance

**Dentro:**

- **Niveles 1 a 10.** Al llenar los 5 nidos de un nivel se suma el bonus de 500, se muestra "NIVEL n" durante 1,5 s, se reinician nidos, carriles y rana, y se sube un nivel. Completar el nivel 10 da el bonus de victoria y termina la partida con "¡PANTANO DOMINADO!".
- **Velocidad progresiva.** Los vehículos multiplican su velocidad por `min(2.0, 1 + 0.12 × (nivel − 1))` y troncos y tortugas por `min(1.5, 1 + 0.06 × (nivel − 1))`.
- **Menos tiempo por rana.** `TIME_LIMIT(nivel) = 30 − (nivel − 1)` s (30 s en el nivel 1, 21 s en el 10).
- **Tortugas que se sumergen** a partir del nivel 3: ciclo de 6 s (4,0 s en superficie, 0,8 s de aviso parpadeante, 1,2 s sumergida). Una rana sobre una tortuga sumergida se ahoga.
- **Cocodrilos** a partir del nivel 5: en el carril de la fila 3, los troncos de índice par llevan una cabeza de cocodrilo de 60 px en el extremo delantero; tocarla mata. A partir del nivel 8 también en la fila 1.
- **Mosca bonus** (todos los niveles): cada 8 s aparece una mosca en un nido libre al azar durante 5 s. Llenar ese nido mientras está la mosca suma 200 extra. Solo puede haber una.
- **Pulso** (tecla `X`): congela todos los vehículos de la carretera 2,0 s. Se tiene 1 carga al empezar la partida, al empezar cada nivel y al llenar un nido; no se acumulan más de 1. El río no se detiene.
- **Vida extra** al completar cada nivel (máximo 5 vidas).
- Estado `levelclear` y overlays "NIVEL n" y "¡PANTANO DOMINADO!"; HUD ampliado con nivel, vidas (hasta 5), carga de Pulso e indicador de la mosca.
- En la leyenda de controles de la página, añadir una entrada `X` → "Pulso".
- Recalcular el máximo de puntuación (ver Convenciones).

**Fuera de alcance (para otras specs):**

- Sprites elaborados, animación del salto, partículas, sacudida, sonido, silenciar y el diseño final de la página: **SPEC GJ neon-marsh 03**. Las mecánicas nuevas se dibujan en esta fase con formas planas simples (cabeza de cocodrilo roja, mosca amarilla, tortuga que parpadea).
- Más de una carga de Pulso, mejoras o tienda, modos de juego alternativos y mapas distintos por nivel.
- Pausa automática al perder el foco, controles táctiles y mando.
- Cambios en `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, `nav`, `submitScore` y el esquema de la base (sin migración).
- Autenticación, mejor puntuación por alias, anti-trampas y paginación.
- Tests automatizados.

---

## Modelo de datos

No cambia el esquema ni la fila de `games`. El contrato público de `startNeonMarsh(canvas, { onGameOver })` es el de la SPEC 01.

Cambios de tipos (estado local a `startNeonMarsh`):

```ts
type GameState =
  "ready" | "playing" | "paused" | "levelclear" | "gameover" | "win";
type DeathCause = "car" | "water" | "time" | "edge" | "nest" | "croc";

interface Fly {
  nest: number; // índice 0..4 del nido donde está
  left: number; // s que le quedan
}

// campos nuevos de Game (los de la SPEC 01 se mantienen)
interface Game {
  level: number; // 1..10
  timeLimit: number; // TIME_LIMIT(level)
  diveClock: number; // s acumulados, avanza con el tiempo de juego
  pulseCharge: 0 | 1;
  pulseLeft: number; // s de congelación que quedan (0 = inactivo)
  fly: Fly | null;
  flyTimer: number; // s hasta la próxima mosca
  levelTimer: number; // s restantes del overlay "NIVEL n"
}
```

Convenciones (constantes nuevas en `constants.ts`, además de las de la SPEC 01):

- `MAX_LEVEL = 10`, `MAX_LIVES = 5`, `ROAD_SPEED_STEP = 0.12`, `ROAD_SPEED_MAX = 2.0`, `RIVER_SPEED_STEP = 0.06`, `RIVER_SPEED_MAX = 1.5`, `TIME_LIMIT_START = 30`, `TIME_LIMIT_STEP = 1`.
- Inmersión: `DIVE_FROM_LEVEL = 3`, `DIVE_PERIOD = 6`, `DIVE_SURFACE = 4.0`, `DIVE_WARN = 0.8`, `DIVE_UNDER = 1.2` (suman 6). Fase de cada tortuga: `phase = (diveClock + i * 1.7) mod 6`, con `i` el índice del `Mover` en su carril. `phase < 4.0` superficie; `4.0 <= phase < 4.8` aviso (sigue sosteniendo, se dibuja parpadeando); `phase >= 4.8` sumergida (no sostiene: la rana se ahoga con muerte `water`). Solo afecta a carriles `turtle` (filas 2 y 4).
- Cocodrilo: `CROC_FROM_LEVEL_ROW3 = 5` (fila 3), `CROC_FROM_LEVEL_ROW1 = 8` (fila 1), `CROC_HEAD = 60`. Un `Mover` de carril `log` con `i` par lleva cabeza en `[x + objW − 60, x + objW]` si `dir = +1` o en `[x, x + 60]` si `dir = −1`. Si `frog.x` cae dentro de esa franja estando sobre ese tronco, muerte `croc`. La comprobación es la misma al aterrizar y en cada fotograma. Sobre el resto del tronco la rana va segura.
- Mosca: `FLY_INTERVAL = 8`, `FLY_LIFETIME = 5`, `FLY_POINTS = 200`. `flyTimer` solo cuenta en `playing` (y baja a 0 desde `FLY_INTERVAL`); cuando llega a 0 y hay algún nido libre y `fly == null`, se elige uno al azar con `Math.random` (dentro del motor), se crea la mosca y `flyTimer = FLY_INTERVAL`. La mosca desaparece al cumplirse `FLY_LIFETIME` o al llenarse su nido. Llenar un nido con mosca suma `FLY_POINTS` además de lo habitual.
- Pulso: `PULSE_KEY = "KeyX"`, `PULSE_DURATION = 2.0`. Se activa con `pressed("KeyX")` solo en `playing`, con `pulseCharge == 1` y `pulseLeft == 0` y sin rana muriendo: `pulseCharge = 0`, `pulseLeft = 2.0`. Mientras `pulseLeft > 0` el multiplicador de los carriles `road` es 0 (se congelan, siguen siendo peligrosos si la rana los toca) y el de río no cambia. `pulseLeft` baja con `dt` y también se detiene en pausa. Se recarga (`pulseCharge = 1`) al llenar un nido y al empezar un nivel.
- Velocidad efectiva por fotograma: `x += dir * speed * mult * dt`, con `mult` el multiplicador de nivel (carretera o río) y 0 si el Pulso congela una carretera. El arrastre de la rana en el río usa el mismo `speed * mult`. El máximo es 160 × 2,0 = 320 px/s, es decir 16 px por fotograma con `dt` = 0,05: sigue sin saltarse una hitbox de 30 px más un vehículo de 70 px.
- Nivel completo: al llenar el quinto nido, `score += CLEAR_BONUS` (500). Si `level < 10`: `lives = min(MAX_LIVES, lives + 1)`, `state = "levelclear"`, `levelTimer = 1.5`; al agotarse, `level += 1`, se vacían los nidos, se recrean los carriles en sus posiciones iniciales, `diveClock = 0`, `fly = null`, `flyTimer = FLY_INTERVAL`, `pulseCharge = 1`, `pulseLeft = 0`, `timeLimit = TIME_LIMIT(level)`, `timeLeft = timeLimit` y la rana reaparece. Si `level == 10`: `score += WIN_BONUS` (2 000), `state = "win"` y una sola llamada a `onGameOver`. En `levelclear` no hay muerte posible y se consumen las pulsaciones.
- `WIN_BONUS = 2000`, `FLY_POINTS = 200`. La puntuación por filas (10 × fila), por nido (50) y por tiempo (10 × `floor(timeLeft)`) no cambia.
- **Máximo de `score`** (nuevo): cada rana que llena un nido suma como mucho 100 (filas) + 50 (nido) + 290 (tiempo: `floor(timeLeft) ≤ 29`) + 200 (mosca) = 640; 5 nidos = 3 200; más 500 de nivel completo = 3 700 por nivel, y 10 niveles = 37 000. Se añaden los 2 000 de victoria. Las ranas muertas aportan ≤ 100 cada una y, como las muertes posibles son las 3 vidas iniciales más 9 vidas extra (una por nivel completado salvo el último), son ≤ 12 × 100 = 1 200. Total ≤ 37 000 + 2 000 + 1 200 = **40 200 puntos**, muy por debajo del tope de 1 000 000. No hace falta migrar el `check`.
- `Math.random` solo se usa dentro del motor (elección del nido de la mosca). `dt` sigue limitado a 0,05 s.
- Teclas: `KeyX` no está en `GAME_KEYS` de `lib/games/input.ts` y no desplaza la página, así que **no hace falta modificarlo**. Se consume con `pressed("KeyX")` también en `ready`, `paused` y `levelclear` para no guardar pulsaciones.

---

## Plan de implementación

Antes del paso 1, leer en `node_modules/next/dist/docs/` las guías de Client Components y `cacheComponents`, según indica `AGENTS.md`. Para la leyenda de la página y el HUD (paso 2), usar el skill `/frontend-design`, como exige `CLAUDE.md`. Se trabaja en la rama `spec-gj-neon-marsh-02-mecanicas` con un commit por paso y pausa para confirmar tras cada uno. No hay migración. Cada paso deja la app ejecutable.

1. **Motor.** Ampliar `lib/games/neon-marsh/constants.ts` con las constantes nuevas. En `entities.ts` añadir `speedMult(level)`, `timeLimit(level)`, `turtlePhase`, `isSupported` (tortugas sumergidas), `crocHead` y `pickFlyNest`, además del reinicio de carriles por nivel. En `engine.ts` añadir el estado `levelclear`, el avance de nivel con vida extra, la mosca, el Pulso con `KeyX`, la muerte `croc` y la nueva victoria. Verificación: `npx tsc --noEmit` y `npx eslint lib` sin errores; una partida corta muestra que al llenar 5 nidos se pasa al nivel 2 con tráfico más rápido.
2. **HUD y overlays.** Dibujar en el canvas, con formas planas: nivel, hasta 5 vidas, indicador de carga de Pulso (lleno/vacío y barra mientras está activo), mosca amarilla en su nido con su cuenta atrás, tortuga parpadeando en el aviso y desapareciendo sumergida, cabeza roja de cocodrilo, y los overlays "NIVEL n" y "¡PANTANO DOMINADO!" con la puntuación. Añadir `X` → "Pulso" a la leyenda de `app/juegos/neon-marsh/page.tsx` y ampliar el texto descriptivo del juego. Verificación: una partida muestra cada elemento nuevo y la leyenda lista la tecla `X`.
3. **Cierre.** Ejecutar `npx tsc --noEmit`, `npx eslint app components lib`, `npx prettier --check .` y `npm run build`. Verificar en el navegador una partida que alcance al menos el nivel 3 (tortugas que se sumergen), enviar la puntuación y comprobar el Top 10 y `/ranking?juego=neon-marsh`. Para ver el nivel 5 y los cocodrilos, comprobar al menos de forma temporal con la constante de nivel inicial (sin dejar el cambio comprometido). Revisar la consola.

---

## Criterios de aceptación

- [ ] `npx eslint app components lib`, `npx tsc --noEmit`, `npx prettier --check .` y `npm run build` terminan sin errores.
- [ ] Todos los criterios de la SPEC 01 siguen cumpliéndose, salvo "Llenar los 5 nidos muestra ¡PANTANO CRUZADO!", que pasa a ser "Llenar los 5 nidos del nivel 10 muestra ¡PANTANO DOMINADO!" y "La puntuación nunca supera 3 000", que pasa a "nunca supera 40 200".
- [ ] Llenar los 5 nidos de un nivel < 10 suma 500, muestra "NIVEL n" 1,5 s, suma una vida (máximo 5), vacía los nidos y reinicia carriles y rana.
- [ ] Cada nivel aumenta la velocidad de vehículos (×1,12 por nivel hasta ×2,0) y de río (×1,06 hasta ×1,5), y reduce 1 s el tiempo por rana (30 s a 21 s).
- [ ] Desde el nivel 3 las tortugas parpadean 0,8 s, se sumergen 1,2 s y ahogan a la rana que siga sobre ellas; en niveles 1 y 2 nunca se sumergen.
- [ ] Desde el nivel 5 los troncos de índice par de la fila 3 llevan cabeza de cocodrilo que mata al tocarla, y desde el nivel 8 también los de la fila 1; el resto del tronco es seguro.
- [ ] Cada 8 s aparece una mosca en un nido libre al azar durante 5 s; llenar ese nido suma 200 extra y la mosca desaparece; nunca hay más de una ni en un nido lleno.
- [ ] `X` congela los vehículos durante 2,0 s si hay carga; sin carga o ya activo no hace nada; la carga se recupera al llenar un nido y al empezar un nivel; el río no se detiene.
- [ ] Pausar con `P` o `Escape` detiene también el Pulso, la mosca, el ciclo de las tortugas y el tiempo de la rana.
- [ ] Completar el nivel 10 suma 500 + 2 000, muestra "¡PANTANO DOMINADO!" y llama a `onGameOver` una sola vez.
- [ ] Las pulsaciones de `X` en espera, pausa o entre niveles no se aplican después.
- [ ] La leyenda de controles de la página incluye `X` → "Pulso".
- [ ] La puntuación nunca supera 40 200.
- [ ] No hay cambios en `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, el nav, `submitScore` ni migraciones nuevas.

---

## Decisiones

- **Sí:** 10 niveles con tope duro. Acota el máximo de puntuación (40 200) y la duración: la mayoría de partidas dura de 2 a 5 minutos (se acaban las vidas hacia los niveles 3-5); completar los 10 niveles es el reto máximo.
- **Sí:** el multiplicador de velocidad de la carretera sube más que el del río (hasta ×2,0 frente a ×1,5). Los vehículos se pueden esquivar con reflejos; un río demasiado rápido solo expulsa por el borde.
- **Sí:** el tiempo por rana baja 1 s por nivel. Añade presión sin tocar la rejilla.
- **Sí:** tortugas que se sumergen con aviso de 0,8 s. Es riesgo legible y justo.
- **Sí:** cocodrilo como cabeza de 60 px en troncos alternos. Mantiene el tronco utilizable y es fácil de dibujar y comprobar.
- **Sí:** mosca bonus aleatoria con `Math.random` dentro del motor. Es el único elemento aleatorio y añade decisiones de riesgo.
- **Sí:** Pulso con una sola carga, que se recupera al llenar un nido. Es la vuelta original del juego: una herramienta táctica sin romper la dificultad. Tecla `X` para no chocar con Espacio, WASD ni `P`/`Escape` (decisión del agente game-jam por el tema).
- **Sí:** vida extra por nivel completado con máximo 5, para que las muertes posibles y el máximo de puntos sigan acotados.
- **Sí:** estado `levelclear` de 1,5 s para dar respiro y mostrar el nivel.
- **No:** más cargas de Pulso ni congelar el río. Haría trivial la carretera y el río.
- **No:** mapas distintos por nivel. Se aplazan; la dificultad se logra con parámetros.
- **No:** arte, partículas y sonido: SPEC 03.
- **No:** cambiar el esquema ni el `check` de `score` (máximo 40 200).

---

## Riesgos

| Riesgo                                                                             | Mitigación                                                                                                   |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Con Strict Mode el `useEffect` corre dos veces y el juego se duplica.              | Contrato de limpieza de la SPEC 01 sin cambios; criterio heredado.                                           |
| `cacheComponents` rompe el prerender si se usa `Math.random` o `performance.now`.  | La mosca elige nido solo dentro del motor, que arranca en `useEffect`.                                       |
| Una `dt` grande atraviesa vehículos a ×2,0 de velocidad.                           | `dt` ≤ 0,05 s: 16 px por fotograma como máximo frente a 70 px de ancho mínimo y 30 px de hitbox.             |
| La tortuga se sumerge justo bajo la rana de forma injusta.                         | Aviso parpadeante de 0,8 s y desfase de 1,7 s por tortuga para que no se hundan todas a la vez.              |
| Una rana sobre un tronco con cocodrilo se salva por estar a un píxel de la cabeza. | Franja de 60 px comprobada con el mismo `frog.x` que usa el arrastre; criterio de aceptación específico.     |
| El Pulso con la rana en carretera deja vehículos a punto de tocarla.               | Los vehículos congelados siguen siendo peligrosos; la rana decide cuándo usarlo.                             |
| Teclas escritas en el campo del alias activan el Pulso.                            | `createInput` ya ignora `keydown` de `input`/`textarea`; criterio heredado.                                  |
| Móvil sin teclado: no es jugable.                                                  | Aceptado, igual que en las SPEC anteriores; los controles táctiles quedan fuera de alcance.                  |
| Puntuaciones falsas.                                                               | Aceptado desde la SPEC 06; los `check` de la tabla acotan alias y puntuación.                                |
| La mosca aparece en un nido que se llena justo antes y deja estado incoherente.    | Al llenar un nido se anula `fly` si apuntaba a él; `pickFlyNest` solo elige nidos libres.                    |
| Los niveles 8-10 son demasiado difíciles o el 1-2 demasiado fáciles.               | Los multiplicadores y límites son constantes ajustables; no afectan al esquema ni al máximo si se mantienen. |

---

## Qué **no** está en esta spec

- Sprites elaborados, animación del salto, partículas, sacudida de pantalla, sonido y diseño final de la página (SPEC 03).
- Más cargas de Pulso, mejoras, mapas por nivel y modos alternativos.
- Pausa automática, controles táctiles y mando.
- Autenticación, mejor puntuación por alias, anti-trampas y paginación.
- Cambios en el esquema, `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, el nav y `submitScore`.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propia spec.
