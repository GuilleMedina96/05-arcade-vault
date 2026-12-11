# SPEC GJ neon-marsh 01 — Juego Pantano Neón en `/juegos/neon-marsh` con leaderboard

> **Estado:** Draft
> **Depende de:** SPEC 05 (patrón de motor + canvas y marco `.crt`), SPEC 06 (tablas `games`/`scores`, `ScoreSubmit`, `LeaderboardPanel`, `/ranking`), SPEC 07 (entrada compartida `lib/games/input.ts` y `submitScore` en `app/juegos/actions.ts`), SPEC 08 (patrón de espera con Espacio, pausa y enlaces del Inicio y la Biblioteca), SPEC 09 (juego creado desde cero: modelo de esta spec)
> **Fecha:** 2026-12-01
> **Objetivo:** Crear Pantano Neón, un juego de cruzar una carretera con tráfico y un río con troncos y tortugas hasta llenar cinco nidos, jugarlo en `/juegos/neon-marsh` dentro de un marco CRT y conectarlo al ranking existente (envío de puntuación con alias, Top 10 y `/ranking?juego=neon-marsh`).

---

## Por qué existe esta spec

Tema de la jam: "Frogger: cruza la carretera y el río sin convertirte en papilla" (decisión del agente game-jam por el tema, a petición expresa del usuario). El juego es **original**: una rana de neón en un pantano de synthwave, con nombre, rejilla, nidos, nivel y arte propios y dibujado solo con formas vectoriales en el canvas. No se usa ningún nombre, personaje, sprite ni nivel de juegos comerciales (riesgo legal bajo: solo se toma la idea genérica de cruzar tráfico y plataformas móviles).

Esta fase fija el **núcleo jugable mínimo** y toda la plataforma: un único mapa fijo de 11 filas (nidos, 4 carriles de río, franja segura, 4 carriles de carretera, salida), 3 vidas, tiempo por rana, 5 nidos que llenar y puntuación entera natural. Las mecánicas propias (niveles, tortugas que se sumergen, cocodrilos, mosca bonus, Pulso) van en la 02 y el pulido visual y sonoro en la 03.

El `game-planner` descartó antes un "Crossing Road" por score poco granular y esfuerzo alto de niveles. Aquí se resuelve con puntos por fila avanzada, por nido y por tiempo restante (muy granular), y un solo mapa en esta fase.

La plataforma de puntuaciones ya es genérica por `gameSlug`: esta spec solo añade el juego, su fila en `games`, la página y los enlaces.

---

## Alcance

**Dentro:**

- Migración `supabase/migrations/20261201000000_seed_neon_marsh.sql` que siembra la fila `neon-marsh` en `games`.
- Motor en `lib/games/neon-marsh/` (`constants.ts`, `entities.ts` con carriles, plataformas, colisiones y puntuación, y `engine.ts`) con el contrato `startNeonMarsh(canvas, { onGameOver })`.
- Reglas del núcleo:
  - Canvas 800×600 (4:3). Rejilla de 16 columnas × 11 filas de 50 px más una franja de HUD de 50 px arriba.
  - La rana salta **una casilla** (50 px) por pulsación en las cuatro direcciones, de forma instantánea en la lógica. Empieza en la fila de salida, centrada.
  - Fila 0: cinco nidos. Filas 1-4: río (troncos y tortugas que se mueven). Fila 5: franja segura. Filas 6-9: carretera con vehículos. Fila 10: salida segura.
  - **Carretera:** tocar un vehículo mata a la rana.
  - **Río:** hay que estar sobre un tronco o una tortuga; si no, se ahoga. La plataforma arrastra a la rana. Si la arrastra fuera del canvas, muere.
  - **Nidos:** saltar a la fila 0 dentro de un nido libre lo llena y reaparece otra rana. Saltar fuera de un nido o a uno ya lleno mata.
  - **Tiempo:** 30 s por rana; al agotarse muere.
  - **Vidas:** 3. Con 0 vidas, GAME OVER. Con los 5 nidos llenos, victoria ("¡PANTANO CRUZADO!").
- Puntuación: 10 por cada fila nueva alcanzada hacia arriba en la vida de la rana, 50 por nido, 10 por segundo entero restante al llenar el nido y 500 de bonus por completar los cinco nidos.
- Control con **flechas y WASD** (un salto por pulsación, sin repetir al mantener). **Inicio con Espacio** ("ESPACIO PARA EMPEZAR"); tras GAME OVER o victoria, Espacio reinicia y arranca directamente. Pausa con `P` o `Escape`, con overlay "PAUSA".
- HUD en el mismo canvas (puntuación, vidas, barra de tiempo) y overlays "GAME OVER" y "¡PANTANO CRUZADO!" con la puntuación.
- Aspecto en canvas con formas vectoriales planas y la paleta de la plataforma, sin imágenes ni sonido.
- `onGameOver(score)` llamado una sola vez por partida: al quedarse sin vidas y al ganar.
- Componente cliente `components/neon-marsh-game.tsx` con `<ScoreSubmit gameSlug="neon-marsh">` bajo el canvas.
- Página `app/juegos/neon-marsh/page.tsx` con título, marco `.crt`, `<LeaderboardPanel gameSlug="neon-marsh" limit={10} title="Top 10" />` en `<Suspense>` y leyenda de controles. `metadata`: "Pantano Neón · Arcade Vault". Clase `.marsh-canvas` en `app/globals.css`.
- Tarjeta "PANTANO NEÓN" (categoría "ARCADE") en `app/page.tsx` y `app/biblioteca/page.tsx`, reutilizando la clase `.cover-rana` que **ya existe** en `app/globals.css`.
- Fila 5 en `references/resources/implemented-games.md`.

**Fuera de alcance (para otras specs):**

- Niveles y velocidad progresiva, tortugas que se sumergen, cocodrilos, mosca bonus, el Pulso (congelar el tráfico), vida extra y cualquier otra mecánica propia: **SPEC GJ neon-marsh 02**.
- Sprites elaborados, animación del salto, partículas, sacudida de pantalla, sonido, silenciar y diseño final de la página: **SPEC GJ neon-marsh 03**.
- Pausa automática al perder el foco, controles táctiles y mando.
- Cambios en `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, `nav`, `submitScore` y el esquema de la base.
- Autenticación, mejor puntuación por alias, anti-trampas y paginación (fuera de alcance desde la SPEC 06).
- Tests automatizados.

---

## Modelo de datos

Fila a sembrar en `games` (el esquema ya existe, no se toca):

```sql
insert into public.games (slug, name, description)
values (
  'neon-marsh',
  'Pantano Neón',
  'Cruza la carretera y el río saltando entre troncos y tortugas hasta llegar a casa.'
);
```

Contrato público del módulo del juego:

```ts
// lib/games/neon-marsh/engine.ts
export const WIDTH = 800;
export const HEIGHT = 600;

export function startNeonMarsh(
  canvas: HTMLCanvasElement,
  options?: { onGameOver?: (score: number) => void },
): () => void; // cancelAnimationFrame + retirada de listeners
```

Estructura interna (estado local a `startNeonMarsh`, sin globales de módulo):

```ts
type GameState = "ready" | "playing" | "paused" | "gameover" | "win";
type DeathCause = "car" | "water" | "time" | "edge" | "nest";
type LaneKind = "road" | "log" | "turtle";

// lib/games/neon-marsh/entities.ts
interface LaneDef {
  row: number; // 1..4 río, 6..9 carretera
  kind: LaneKind;
  dir: 1 | -1; // 1 = hacia la derecha
  speed: number; // px/s
  objW: number; // ancho de cada objeto en px
  spacing: number; // distancia entre el inicio de dos objetos consecutivos
  offset: number; // x inicial del primer objeto
}
interface Mover {
  x: number; // borde izquierdo en px, puede estar fuera del canvas
}
interface Lane {
  def: LaneDef;
  period: number; // spacing * ceil((WIDTH + objW) / spacing)
  movers: Mover[]; // period / spacing objetos
}

interface Frog {
  x: number; // centro en px (float, la plataforma lo arrastra)
  row: number; // 0..10
  bestRow: number; // fila más alta (número menor) alcanzada en esta vida
}

interface Game {
  lanes: Lane[];
  frog: Frog;
  nests: boolean[]; // 5, true = lleno
  lives: number;
  timeLeft: number; // s
  dying: number; // s restantes de la pausa de muerte (0 = viva)
  deathCause: DeathCause | null;
  score: number;
  state: GameState;
}
```

Convenciones:

- Unidades: píxeles del canvas y segundos. Constantes (`constants.ts`): `WIDTH = 800`, `HEIGHT = 600`, `CELL = 50`, `COLS = 16`, `ROWS = 11`, `HUD_H = 50`, `ROW_NEST = 0`, `ROW_RIVER_FIRST = 1`, `ROW_RIVER_LAST = 4`, `ROW_MEDIAN = 5`, `ROW_ROAD_FIRST = 6`, `ROW_ROAD_LAST = 9`, `ROW_START = 10`, `START_X = 400`, `FROG_DRAW = 34`, `FROG_HALF = 15` (semianchura de la hitbox), `LIVES = 3`, `TIME_LIMIT = 30`, `DEATH_PAUSE = 0.8`, `NESTS = 5`, `NEST_CENTERS = [80, 240, 400, 560, 720]`, `NEST_HALF = 35`, `POINTS_PER_ROW = 10`, `POINTS_PER_NEST = 50`, `POINTS_PER_SECOND = 10`, `CLEAR_BONUS = 500`, `MAX_DT = 0.05`.
- `y` de una fila: `HUD_H + row * CELL`. Los vehículos y plataformas se centran verticalmente en la fila (alto 34 los vehículos y 38 troncos y tortugas).
- Carriles (valores fijos, sin aleatoriedad en esta fase):

| Fila | Tipo   | Dir | Velocidad (px/s) | Ancho (px) | Separación (px) | Offset (px) |
| ---- | ------ | --- | ---------------- | ---------- | --------------- | ----------- |
| 1    | log    | +1  | 70               | 200        | 360             | 60          |
| 2    | turtle | -1  | 60               | 150        | 300             | 140         |
| 3    | log    | +1  | 100              | 300        | 500             | 0           |
| 4    | turtle | -1  | 80               | 100        | 260             | 100         |
| 6    | road   | -1  | 80               | 80         | 280             | 40          |
| 7    | road   | +1  | 120              | 80         | 320             | 160         |
| 8    | road   | -1  | 70               | 150        | 400             | 20          |
| 9    | road   | +1  | 160              | 70         | 360             | 220         |

El hueco libre mínimo de cada carril (`spacing - objW`) es 130 px o más, así que siempre hay paso.

- Movimiento de los carriles: `x += dir * speed * dt`. Con `dir = +1`, si `x > WIDTH` entonces `x -= period`; con `dir = -1`, si `x + objW < 0` entonces `x += period`. `period = spacing * ceil((WIDTH + objW) / spacing)` es múltiplo de `spacing`, así la separación nunca cambia. En la creación, `movers[i].x = offset + i * spacing` y se normaliza con la misma regla de envoltura.
- Salto: arriba/abajo cambia `row` en ±1 (acotado a `0..ROW_START`), izquierda/derecha cambia `x` en ±`CELL` acotado a `[FROG_HALF + 10, WIDTH - FROG_HALF - 10]`. La rana en una fila de río conserva el `x` decimal que tenga (no se ajusta a la rejilla).
- Puntos por fila: al subir a una fila con número menor que `bestRow`, `score += POINTS_PER_ROW * (bestRow - nuevaFila)` y `bestRow = nuevaFila`. Bajar o volver a una fila ya alcanzada no puntúa. `bestRow` vuelve a `ROW_START` al reaparecer.
- Hazards tras mover los carriles, cada fotograma:
  - Carretera (`row` 6..9): muerte `car` si algún vehículo de ese carril cumple `|frog.x - (m.x + objW/2)| < objW/2 + FROG_HALF`.
  - Río (`row` 1..4): se busca una plataforma con `m.x <= frog.x <= m.x + objW`. Si existe, `frog.x += dir * speed * dt` (la lleva). Si no, muerte `water`. Tras arrastrarla, si `frog.x < 0` o `frog.x > WIDTH`, muerte `edge`.
  - Fila 0 al saltar a ella: si `|frog.x - NEST_CENTERS[i]| <= NEST_HALF` para algún `i` con `nests[i] == false`, se llena el nido; en cualquier otro caso, muerte `nest`.
- Llenar un nido: `score += POINTS_PER_NEST + POINTS_PER_SECOND * floor(timeLeft)`, `nests[i] = true`; si los 5 están llenos, `score += CLEAR_BONUS` y estado `win` (se llama a `onGameOver` una vez); si no, la rana reaparece en `START_X`, fila 10, `bestRow = ROW_START`, `timeLeft = TIME_LIMIT`.
- Muerte: `dying = DEATH_PAUSE`, la rana se queda marcada, los carriles siguen moviéndose y no se aceptan saltos (se vacían las pulsaciones). Al acabar la pausa, `lives -= 1`; si `lives == 0` pasa a `gameover` (una sola llamada a `onGameOver`); si no, reaparece como arriba.
- Orden por fotograma en `playing`: (1) si `dying > 0`, avanzar carriles y la cuenta; (2) si no, restar `timeLeft` (muerte `time` si llega a 0); (3) procesar **un** salto (arriba, abajo, izquierda, derecha por ese orden; las demás pulsaciones quedan en `createInput` y se atienden en fotogramas siguientes); (4) avanzar carriles y arrastrar; (5) comprobar hazards. En `ready`, `paused`, `gameover` y `win` se consumen con `pressed()` todas las teclas de salto cada fotograma para que no queden saltos pendientes.
- `dt` se limita a 0,05 s (`Math.min(dt, MAX_DT)`). A 160 px/s eso son 8 px por fotograma, sin atravesar objetos de 70 px.
- **Máximo de `score`:** cada rana suma como mucho 10 filas × 10 = 100 por avance; llenar un nido añade 50 + 10 × 29 (con 10 saltos mínimos queda menos de 30 s) ≤ 340; cinco nidos ≤ 5 × (100 + 340) = 2 200 más el bonus de 500. Las ranas muertas (como máximo 3 vidas) aportan ≤ 100 cada una. Total ≤ 2 200 + 500 + 300 = **3 000 puntos**, muy por debajo del tope de 1 000 000. No hace falta migrar el `check`.
- `Math.random` y `performance.now` solo se usan dentro del motor, que arranca en `useEffect` (esta fase no usa aleatoriedad).
- Teclas verificadas contra `lib/games/input.ts`: `createInput` ya hace `preventDefault()` en `Space` y en las cuatro flechas, ignora `keydown` de `input`/`textarea` y vacía las teclas en `blur`. WASD (`KeyW/A/S/D`), `KeyP` y `Escape` no desplazan la página, así que **no hace falta modificar `lib/games/input.ts`**. El paso 2 lo comprueba.

---

## Plan de implementación

Antes del paso 1, leer en `node_modules/next/dist/docs/` las guías de Client Components y `cacheComponents`, según indica `AGENTS.md`. Para la página y los estilos (paso 3), usar el skill `/frontend-design`, como exige `CLAUDE.md`. Se trabaja en la rama `spec-gj-neon-marsh-01-base` con un commit por paso y pausa para confirmar tras cada uno. Cada paso deja la app ejecutable.

1. **Sembrar el juego.** Crear `supabase/migrations/20261201000000_seed_neon_marsh.sql` con el `insert` anterior, mostrarlo, esperar el visto bueno y aplicarlo con `apply_migration` desde el archivo. Verificación: `execute_sql` devuelve la fila `neon-marsh` y `games` tiene 5 filas.
2. **Motor.** Crear `lib/games/neon-marsh/constants.ts`, `entities.ts` (creación de carriles, avance y envoltura, arrastre, colisiones, salto y puntuación, sin tocar el canvas) y `engine.ts` con `startNeonMarsh`: bucle `requestAnimationFrame`, estados `ready`/`playing`/`paused`/`gameover`/`win`, entrada con `createInput` (`pressed` para saltos, Espacio, `KeyP` y `Escape`), render en canvas (HUD, nidos, río, franja, carretera, rana, overlays) y reinicio con Espacio. Verificación: `npx tsc --noEmit` y `npx eslint lib` sin errores, y Asteroids, Tetris, Arkanoid y Snake siguen funcionando.
3. **Componente y página.** Crear `components/neon-marsh-game.tsx` (`"use client"`, `useRef`, `useEffect` que arranca el motor y devuelve la limpieza; estado `finished {id, score}`; `<ScoreSubmit gameSlug="neon-marsh">`; ocultar el formulario al reiniciar con Espacio, como en `components/snake-game.tsx`; `crt-bottom` con `<span className="led">PANTANO</span>` y `<span>1 JUGADOR</span>`) y `app/juegos/neon-marsh/page.tsx` con `metadata`, marco `.crt`, panel Top 10 en `<Suspense fallback={<LeaderboardSkeleton title="Top 10" />}>` y leyenda de controles (flechas o WASD saltar, P o Esc pausa, Espacio empezar y reiniciar). Añadir en `app/globals.css` solo `.marsh-canvas` (mismo bloque que `.snake-canvas`: `position: absolute; inset: 0; display: block; width: 100%; height: 100%`), sin tocar las reglas de los otros juegos. Verificación: `/juegos/neon-marsh` muestra el juego y responde al teclado.
4. **Envío de puntuación.** `submitScore` y su `revalidatePath` por `gameSlug` ya son compartidos: no se cambia código. Verificación: `ScoreSubmit` con `gameSlug="neon-marsh"` inserta una fila y una entrada inválida devuelve `{ ok: false, error: "invalid" }`.
5. **Enlaces y registro.** Añadir la tarjeta "PANTANO NEÓN" (`cover-rana`, categoría "ARCADE") a `app/page.tsx` y a `app/biblioteca/page.tsx`, enlazada a `/juegos/neon-marsh`, y la fila 5 a `references/resources/implemented-games.md` (slug `neon-marsh`, nombre "Pantano Neón", la descripción de arriba y la migración). Verificación: ambas pulsaciones abren el juego. Nav y `/ranking` no cambian: el juego aparece en el selector al estar sembrado.
6. **Cierre.** Ejecutar `npx tsc --noEmit`, `npx eslint app components lib`, `npx prettier --check .` y `npm run build`. Luego verificar en el navegador una partida completa: llegar a GAME OVER, ver el formulario, enviar un alias, ver la fila en el Top 10 y en `/ranking?juego=neon-marsh`, y repetirlo tras reiniciar. Revisar la consola en busca de errores de hidratación.

---

## Criterios de aceptación

- [ ] `npx eslint app components lib`, `npx tsc --noEmit`, `npx prettier --check .` y `npm run build` terminan sin errores.
- [ ] El build lista `/juegos/neon-marsh` como ruta y los otros cuatro juegos siguen funcionando igual.
- [ ] `games` contiene una fila con `slug = 'neon-marsh'` y existe su migración en `supabase/migrations/`.
- [ ] `/juegos/neon-marsh` muestra el juego en un marco `.crt` con el título de pestaña "Pantano Neón · Arcade Vault".
- [ ] Al cargar la página la rana, el tráfico, los troncos y las tortugas están visibles y quietos, y se ve "ESPACIO PARA EMPEZAR". No se puede morir antes de pulsar Espacio.
- [ ] Cada pulsación de flecha o WASD mueve la rana exactamente una casilla; mantener la tecla no repite el salto.
- [ ] Tocar un vehículo mata a la rana; pasar por el hueco entre vehículos no.
- [ ] En el río, saltar al agua sin plataforma ahoga a la rana, y subirse a un tronco o tortuga la arrastra a su velocidad; si la saca del canvas muere.
- [ ] Saltar a un nido libre lo marca como lleno, suma 50 más 10 por segundo entero restante y reaparece otra rana; saltar fuera de un nido o a uno lleno mata.
- [ ] Subir a una fila nueva suma 10 una sola vez por vida; bajar y volver a subir no suma.
- [ ] A los 30 s sin llegar a un nido la rana muere; al reaparecer el tiempo vuelve a 30 s.
- [ ] Hay 3 vidas; tras la tercera muerte aparece "GAME OVER" con la puntuación.
- [ ] Llenar los 5 nidos suma el bonus de 500 y muestra "¡PANTANO CRUZADO!".
- [ ] La puntuación nunca supera 3 000.
- [ ] `P` y `Escape` pausan y reanudan mostrando "PAUSA"; en pausa no se mueven los carriles ni corre el tiempo, y las pulsaciones hechas en pausa no producen saltos al reanudar.
- [ ] Una partida produce como máximo una fila: `onGameOver` se llama una sola vez, tanto en derrota como en victoria, y no se puede enviar dos veces la misma puntuación; "Omitir" no inserta nada.
- [ ] Escribir el alias (incluida la barra espaciadora, las flechas y WASD) no mueve la rana ni reinicia el juego.
- [ ] Reiniciar con Espacio oculta el formulario y empieza con 3 vidas, 0 puntos, 0 nidos llenos y 30 s.
- [ ] Espacio y las flechas no desplazan la página mientras el juego está en pantalla.
- [ ] Navegar fuera de `/juegos/neon-marsh` y volver no duplica la velocidad del tráfico ni `onGameOver`.
- [ ] Mantener una tecla pulsada y cambiar de ventana no deja saltos pendientes al volver.
- [ ] Tras enviar, el Top 10 refleja la puntuación sin recarga manual, y `/ranking?juego=neon-marsh` lista el juego respetando el orden (puntuación descendente, más antigua primero).
- [ ] Con Supabase inalcanzable la página no falla y muestra "Sin puntuaciones todavía".
- [ ] A 375 px de ancho no hay scroll horizontal y el canvas conserva la proporción 4:3.
- [ ] Pulsar la tarjeta "PANTANO NEÓN" en `/` y la de `/biblioteca` lleva a `/juegos/neon-marsh`.
- [ ] Sin errores ni warnings de hidratación en la consola y ninguna clave `service_role` en el repositorio.

---

## Decisiones

- **Sí:** juego tipo "cruzar tráfico y plataformas móviles" con nombre, rejilla y arte propios (decisión del agente game-jam por el tema "Frogger"). Es el núcleo que pidió el usuario y evita copiar marca o arte de terceros.
- **Sí:** slug `neon-marsh` y nombre "Pantano Neón". Encaja con la estética neón de la plataforma y no recuerda a ninguna marca.
- **Sí:** puntuación por fila, por nido y por tiempo restante. Da un ranking natural y granular, que era el problema del candidato "Crossing Road" del game-planner.
- **Sí:** salto instantáneo en la lógica, una pulsación = una casilla, sin repetición al mantener. Evita saltos accidentales y hace el control determinista; la animación visual del salto queda para la 03 sin cambiar la lógica.
- **Sí:** la hitbox de la rana es una banda horizontal (`FROG_HALF = 15`) y en el río basta con que el **centro** esté sobre la plataforma. Es tolerante y legible.
- **Sí:** mapa fijo y determinista, sin `Math.random` en esta fase. Permite aprender el patrón y simplifica la verificación.
- **Sí:** 3 vidas, 30 s por rana y 5 nidos. Partidas de 1 a 4 minutos.
- **Sí:** HUD y overlays dibujados en el canvas, estado de espera con Espacio y reinicio con Espacio. Es el patrón de Arkanoid y Snake.
- **Sí:** reutilizar `.cover-rana`, que ya está definida en `app/globals.css`.
- **No:** niveles, tortugas que se sumergen, cocodrilos, mosca, Pulso y vida extra. Son la SPEC 02.
- **No:** arte elaborado, partículas y sonido. Son la SPEC 03.
- **No:** saltar al mantener la tecla. Es más fácil morir por error y complica la pausa.
- **No:** tocar `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, el nav ni `submitScore`, ni migrar el `check` de `score` (máximo 3 000).

---

## Riesgos

| Riesgo                                                                            | Mitigación                                                                                                       |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Con Strict Mode el `useEffect` corre dos veces y el juego se duplica.             | `startNeonMarsh` devuelve la limpieza y el `useEffect` la retorna; hay un criterio de aceptación.                |
| `cacheComponents` rompe el prerender si se usa `Math.random` o `performance.now`. | Todo vive dentro del motor, que arranca en `useEffect`; esta fase ni siquiera usa aleatoriedad.                  |
| Una `dt` grande hace atravesar vehículos o saltarse la envoltura de un carril.    | `dt` limitado a 0,05 s (8 px a 160 px/s) y envoltura con `period` múltiplo de `spacing`.                         |
| La rana sobre una plataforma se desincroniza al envolverse el objeto.             | El arrastre se calcula con la posición tras mover, y la envoltura solo ocurre fuera del canvas, no bajo la rana. |
| Pulsaciones guardadas durante muerte, pausa o espera provocan saltos fantasma.    | Se consumen con `pressed()` en todos los estados que no son `playing` y durante `dying`.                         |
| WASD o `P` escritos en el campo del alias mueven o pausan el juego.               | `createInput` ya ignora `keydown` de `input`/`textarea`; hay un criterio de aceptación.                          |
| En móvil no hay teclado, así que no es jugable.                                   | Aceptado, igual que en las SPEC 05, 07, 08 y 09; los controles táctiles quedan fuera de alcance.                 |
| Alguien envía una puntuación falsa.                                               | Aceptado desde la SPEC 06; los `check` de la tabla acotan alias y puntuación.                                    |
| El juego resulta demasiado fácil o difícil con un mapa fijo.                      | Los valores son constantes en `constants.ts`; la dificultad progresiva llega en la SPEC 02.                      |

---

## Qué **no** está en esta spec

- Niveles, velocidad progresiva, tortugas que se sumergen, cocodrilos, mosca bonus, Pulso y vidas extra (SPEC 02).
- Sprites elaborados, animación del salto, partículas, sonido y diseño final de la página (SPEC 03).
- Pausa automática, controles táctiles y mando.
- Autenticación, mejor puntuación por alias, anti-trampas y paginación.
- Cambios en el esquema, `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, el nav y `submitScore`.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propia spec.
