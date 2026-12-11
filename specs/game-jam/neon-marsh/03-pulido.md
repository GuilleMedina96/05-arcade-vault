# SPEC GJ neon-marsh 03 — Pulido visual y sonoro de Pantano Neón

> **Estado:** Draft
> **Depende de:** SPEC 05, 06, 07, 08, 09, SPEC GJ neon-marsh 01 (base) y SPEC GJ neon-marsh 02 (mecánicas)
> **Fecha:** 2026-12-01
> **Objetivo:** Dar a Pantano Neón su identidad final: sprites vectoriales con paleta neón, salto animado, partículas, sacudida de pantalla, sonido sintetizado con mute y una página de juego cuidada, sin cambiar reglas, puntuación ni esquema.

---

## Por qué existe esta spec

Tras las SPEC 01 y 02 el juego es completo pero se dibuja con rectángulos planos y es mudo. Esta fase es puramente de presentación (decisión del agente game-jam por el tema "Frogger"): hace que se lea mejor el peligro (vehículos con faros, tortugas que avisan, cocodrilos con dientes), que cada muerte y cada nido tenga respuesta visual y sonora, y que la página del juego esté a la altura del resto de la plataforma.

No hay assets externos disponibles para este tema (`references/resources/source-assets/` solo trae frutas de Snake), así que todo el arte es **vectorial dibujado en el canvas** y el sonido se **sintetiza con Web Audio** dentro del motor, sin archivos y sin riesgo de licencias. La lógica de las SPEC 01 y 02 no se toca: el salto sigue siendo instantáneo y la hitbox no cambia; la animación es solo visual.

---

## Alcance

**Dentro:**

- **Paleta** en `lib/games/neon-marsh/palette.ts` con los colores de la plataforma (`#0a0a0f` fondo, `#00f5ff` cian, `#ff006e` magenta, `#f5ff00` amarillo, `#00ff88` verde, `#e6e9ff` tinta) y derivados oscuros para agua, asfalto y orilla.
- **Sprites vectoriales** en `lib/games/neon-marsh/draw.ts` (funciones puras que reciben el `ctx` y no tocan el estado): rana con ojos y patas según la dirección, coche, moto, camión, tronco con vetas, tortuga (un caparazón por cada 50 px), cabeza de cocodrilo con dientes, mosca con alas, nidos como hojas de nenúfar y vidas como mini ranas.
- **Fondo prerenderizado** en un canvas fuera de pantalla creado dentro del motor (`document.createElement("canvas")` en el arranque): orilla de nidos, bandas de agua con degradado, franja segura con hierba, asfalto con líneas discontinuas, salida y cuadrícula tenue. El agua añade ondas animadas con `Math.sin` por encima del fondo.
- **Animación del salto** solo visual: `HOP_ANIM = 0.1` s de interpolación entre la casilla anterior y la nueva con un pequeño arco (`sin(π t) × 8` px) y estiramiento; la lógica no espera a la animación y un salto nuevo cancela el anterior.
- **Partículas** (máximo `PARTICLE_MAX = 200`, vida 0,6 s, gravedad 400 px/s²): salpicadura cian al ahogarse, mancha magenta y verde al atropellar, destellos amarillos al llenar un nido, confeti al completar el nivel y chispas al usar el Pulso.
- **Sacudida de pantalla**: 0,25 s con amplitud inicial de 6 px que decae linealmente, solo en muertes `car` y `croc`. Se desactiva y se reducen las partículas a la mitad si `matchMedia("(prefers-reduced-motion: reduce)")` es verdadero (se lee al arrancar el motor).
- **Efecto visual del Pulso**: los vehículos congelados se tiñen de cian con un anillo que se contrae según `pulseLeft`.
- **HUD final**: puntuación con 6 dígitos, nivel, vidas como mini ranas, barra de tiempo que pasa de verde a amarillo (< 10 s) y magenta parpadeante (< 5 s), icono de carga de Pulso, y el estado del sonido ("SONIDO ON/OFF").
- **Pantallas** pulidas: "ESPACIO PARA EMPEZAR" con parpadeo y la rana oscilando, "PAUSA", "NIVEL n", "GAME OVER" y "¡PANTANO DOMINADO!" con título en neón y la puntuación grande.
- **Sonido sintetizado** con `AudioContext` creado de forma perezosa en la primera pulsación de Espacio (gesto del usuario), dentro del motor: salto, atropello, chapuzón, nido, mosca, Pulso, nivel completo, game over y victoria. Tecla `M` para silenciar (por sesión, sin persistir). Volumen general bajo (ganancia máxima 0,15).
- **Página** `app/juegos/neon-marsh/page.tsx` rediseñada con `/frontend-design` y la leyenda de controles final: flechas o WASD saltar, `X` Pulso, `P` o `Esc` pausa, `M` sonido, Espacio empezar y reiniciar. Un bloque breve "Cómo se puntúa" en el panel lateral (texto estático).
- **Tarjetas**: retocar solo la regla `.cover-rana` de `app/globals.css` para que la portada de Inicio y Biblioteca muestre carretera, río y rana en neón (sigue siendo la misma clase). Añadir a `app/globals.css` únicamente los estilos nuevos de la página, con prefijo `marsh-`.

**Fuera de alcance (para otras specs):**

- Cambios de reglas, velocidades, puntos, niveles o mecánicas (ya cerradas en las SPEC 01 y 02) y cambios del máximo de puntuación (40 200).
- Música de fondo, voces, sonidos desde archivos y persistencia del mute.
- Pausa automática al perder el foco, controles táctiles y mando.
- Cambios en `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, `nav`, `submitScore` y el esquema de la base.
- Autenticación, mejor puntuación por alias, anti-trampas y paginación.
- Tests automatizados.

---

## Modelo de datos

No cambia el esquema, la fila de `games` ni el contrato público de `startNeonMarsh(canvas, { onGameOver })`.

Estructuras internas nuevas (locales a `startNeonMarsh`, sin globales de módulo):

```ts
interface Particle {
  x: number;
  y: number;
  vx: number; // px/s
  vy: number; // px/s
  life: number; // s restantes
  maxLife: number; // s
  size: number; // px
  color: string; // color de palette.ts
}

interface HopAnim {
  fromX: number;
  fromY: number;
  t: number; // 0..1
}

interface Fx {
  particles: Particle[]; // máximo PARTICLE_MAX
  shake: number; // s restantes de sacudida
  hop: HopAnim | null;
  muted: boolean;
  reducedMotion: boolean;
}

type SoundName =
  | "hop"
  | "splat"
  | "splash"
  | "nest"
  | "fly"
  | "pulse"
  | "levelclear"
  | "gameover"
  | "win";
```

Convenciones:

- Constantes nuevas en `constants.ts`: `HOP_ANIM = 0.1`, `HOP_ARC = 8`, `PARTICLE_MAX = 200`, `PARTICLE_LIFE = 0.6`, `PARTICLE_GRAVITY = 400`, `SHAKE_TIME = 0.25`, `SHAKE_AMPLITUDE = 6`, `MASTER_GAIN = 0.15`.
- Las partículas y la sacudida avanzan con el mismo `dt` limitado a 0,05 s y también con la rana muriendo y en `levelclear`; en pausa no avanzan. Si ya hay `PARTICLE_MAX`, las nuevas se descartan. `Math.random` solo se usa dentro del motor (vector de velocidades de las partículas).
- La sacudida se aplica con `ctx.translate(dx, dy)` dentro de `ctx.save()`/`ctx.restore()`, con `dx, dy = ±shake/SHAKE_TIME × SHAKE_AMPLITUDE`, y solo al dibujar el mundo, no el HUD.
- Todos los sprites caben en la misma geometría de la lógica: la rana se dibuja en 34×34, los vehículos en 34 de alto, troncos y tortugas en 38 de alto. Dibujar más grande o pequeño no cambia las hitboxes.
- Sonido: no hay archivos. `createAudio()` (en un módulo `lib/games/neon-marsh/sound.ts` sin estado global) devuelve `{ play(name), setMuted(m), close() }`. Cada sonido son 1 a 4 osciladores (`square`, `triangle`, `sawtooth` o `sine`) con una envolvente de 10 ms de ataque y caída exponencial, enviados a un `GainNode` general de `MASTER_GAIN`. El `AudioContext` se crea en el primer `play` o `resume` tras el primer Espacio. Se llama a `ctx.resume()` con `.catch(() => {})` y todo `play` se envuelve en `try/catch` (el navegador puede rechazarlo sin interacción previa y debe ignorarse sin error). Si no existe `window.AudioContext` (ni `webkitAudioContext`), el sonido queda en silencio sin fallar.
- Tabla de sonidos (frecuencias en Hz y duración): `hop` onda cuadrada 440→660, 0,06 s; `splat` diente de sierra 220→50, 0,25 s; `splash` triángulo 900→180, 0,2 s; `nest` arpegio triángulo 523, 659, 784 de 0,08 s cada nota; `fly` seno 1200→1800, 0,1 s; `pulse` seno 200→1200, 0,3 s; `levelclear` arpegio cuadrado 523, 659, 784, 1047 de 0,1 s; `gameover` diente de sierra 392, 330, 262 de 0,18 s; `win` arpegio 523, 659, 784, 1047, 1319 de 0,1 s más acorde final de 0,4 s.
- Bandera `stopped` en el motor: la limpieza la activa, cancela el bucle, retira los listeners y llama a `audio.close()` (con `.catch(() => {})`). Ningún sonido ni partícula se inicia después de `stopped`. No hay carga asíncrona de imágenes ni de audio, así que no hay riesgo de que el bucle arranque tras la limpieza.
- `KeyM` no está en `GAME_KEYS` de `lib/games/input.ts` y no desplaza la página, así que **no hace falta modificar `lib/games/input.ts`**. Se consume con `pressed("KeyM")` en todos los estados.
- El máximo de `score` sigue siendo **40 200** (SPEC 02): esta fase no toca puntos.

---

## Plan de implementación

Antes del paso 1, leer en `node_modules/next/dist/docs/` las guías de Client Components y `cacheComponents`, según indica `AGENTS.md`. Para la página y los estilos (paso 4), usar el skill `/frontend-design`, como exige `CLAUDE.md`. Se trabaja en la rama `spec-gj-neon-marsh-03-pulido` con un commit por paso y pausa para confirmar tras cada uno. No hay migración. Cada paso deja la app ejecutable.

1. **Paleta y sprites.** Crear `palette.ts` y `draw.ts` con los sprites y el fondo prerenderizado, y hacer que el render de `engine.ts` los use. Mantener la geometría de la lógica. Verificación: `npx tsc --noEmit` y `npx eslint lib` sin errores; la partida se ve con sprites y las colisiones se comportan igual que antes (mismo recorrido de prueba que la SPEC 02).
2. **Animación, partículas y sacudida.** Añadir `Fx` al motor: interpolación del salto, partículas por evento, sacudida en muertes `car` y `croc`, efecto del Pulso, HUD final y pantallas pulidas, con respeto a `prefers-reduced-motion`. Verificación: cada muerte, nido, nivel y Pulso tiene su efecto; con "reducir movimiento" activado en el sistema no hay sacudida; el uso de CPU es estable tras 2 minutos de partida.
3. **Sonido.** Crear `lib/games/neon-marsh/sound.ts`, conectar los sonidos a los eventos del motor y la tecla `M`, y cerrar el audio en la limpieza. Verificación: suenan los 9 sonidos, `M` silencia y reactiva, y navegar fuera y volver no deja `AudioContext` abierto ni sonidos duplicados.
4. **Página y estilos.** Con `/frontend-design`, rediseñar `app/juegos/neon-marsh/page.tsx` (cabecera, marco `.crt`, panel lateral con Top 10 en `<Suspense fallback={<LeaderboardSkeleton title="Top 10" />}>` y bloque "Cómo se puntúa", leyenda final de controles) y retocar `.cover-rana` y los estilos `marsh-*` en `app/globals.css`. Verificación: aspecto coherente con el resto de juegos; 375 px sin scroll horizontal y con el canvas en 4:3; las tarjetas del Inicio y la Biblioteca muestran la portada nueva.
5. **Cierre.** Ejecutar `npx tsc --noEmit`, `npx eslint app components lib`, `npx prettier --check .` y `npm run build`. Verificar en el navegador una partida completa con sonido (llegar a GAME OVER, enviar alias, ver la fila en el Top 10 y en `/ranking?juego=neon-marsh`, reiniciar y repetir) y revisar la consola en busca de errores de hidratación o de audio.

---

## Criterios de aceptación

- [ ] `npx eslint app components lib`, `npx tsc --noEmit`, `npx prettier --check .` y `npm run build` terminan sin errores.
- [ ] Todos los criterios de las SPEC 01 y 02 siguen cumpliéndose: reglas, puntuación (máximo 40 200), pausa, una fila por partida y reinicio no cambian.
- [ ] Rana, vehículos, troncos, tortugas, cocodrilos, mosca y nidos se dibujan con sprites vectoriales de la paleta neón; ninguna hitbox cambia respecto a la lógica.
- [ ] El fondo se prerenderiza una sola vez por partida y el agua tiene ondas animadas.
- [ ] El salto se anima en 0,1 s con arco, y pulsar una dirección durante la animación aplica el salto de inmediato sin retrasos de lógica.
- [ ] Ahogarse, ser atropellado, llenar un nido, completar un nivel y usar el Pulso producen cada uno su efecto de partículas; nunca hay más de 200 partículas vivas.
- [ ] La sacudida solo ocurre en muertes por vehículo y cocodrilo, dura 0,25 s y no afecta al HUD.
- [ ] Con "reducir movimiento" activo en el sistema no hay sacudida y las partículas se reducen a la mitad.
- [ ] La barra de tiempo cambia de color (verde, amarillo, magenta parpadeante) y los vehículos congelados por el Pulso se ven teñidos de cian.
- [ ] Los nueve sonidos suenan en su evento; `M` silencia y reactiva y el HUD muestra "SONIDO ON/OFF".
- [ ] Con el navegador rechazando el audio no aparece ningún error en la consola y el juego sigue funcionando.
- [ ] Navegar fuera de `/juegos/neon-marsh` y volver no deja un `AudioContext` abierto, ni bucles ni listeners activos, ni sonidos duplicados.
- [ ] Escribir `M` o cualquier tecla en el campo del alias no cambia el sonido ni mueve el juego.
- [ ] La página muestra la leyenda final (flechas/WASD, `X`, `P`/`Esc`, `M`, Espacio) y el bloque "Cómo se puntúa", y la portada de `.cover-rana` es la nueva en Inicio y Biblioteca.
- [ ] A 375 px de ancho no hay scroll horizontal y el canvas conserva la proporción 4:3.
- [ ] Una partida produce como máximo una fila, el Top 10 refleja el envío sin recarga, y `/ranking?juego=neon-marsh` respeta el orden.
- [ ] Con Supabase inalcanzable la página no falla y muestra "Sin puntuaciones todavía".
- [ ] Sin errores ni warnings de hidratación en la consola, ninguna clave `service_role` en el repositorio y ningún asset cargado desde `references/`.

---

## Decisiones

- **Sí:** arte 100 % vectorial en canvas. No hay assets disponibles para el tema, el estilo neón encaja con la plataforma y evita cualquier riesgo legal con marcas o arte de terceros.
- **Sí:** sonido sintetizado con Web Audio en lugar de archivos `Audio`. No hay sonidos en el repositorio para este tema; los osciladores no necesitan carga asíncrona ni licencias. El `AudioContext` se crea en el primer gesto del usuario y todo error se ignora, siguiendo el criterio de Arkanoid ("ignorar `play()` rechazado").
- **Sí:** tecla `M` para silenciar, sin persistir. Lo mínimo útil; persistir exigiría `localStorage` y una spec propia.
- **Sí:** animación del salto solo visual. Así la lógica y las hitboxes de las SPEC 01 y 02 quedan intactas y las partidas siguen siendo deterministas.
- **Sí:** respetar `prefers-reduced-motion` (sin sacudida y menos partículas). Accesibilidad con coste casi nulo.
- **Sí:** fondo en canvas fuera de pantalla creado en el arranque del motor. Ahorra dibujar cientos de formas por fotograma y no se ejecuta durante el render de React.
- **Sí:** tope de 200 partículas y gravedad fija. Mantiene el rendimiento estable.
- **Sí:** `sound.ts` y `draw.ts` como módulos puros sin estado global, para que Strict Mode no los duplique.
- **Sí:** retocar solo `.cover-rana` y añadir clases `marsh-*`. No se tocan las reglas de los demás juegos.
- **No:** música de fondo ni sonidos desde archivos. Más peso, carga asíncrona y licencias.
- **No:** cambiar reglas, velocidades ni puntos. Es una fase de presentación.
- **No:** persistir el mute ni pausar al perder el foco.
- **No:** tocar `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, el nav ni `submitScore`.

---

## Riesgos

| Riesgo                                                                               | Mitigación                                                                                                       |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Con Strict Mode el `useEffect` corre dos veces y se abren dos `AudioContext`.        | El contexto se crea de forma perezosa dentro del motor y `audio.close()` va en la limpieza; criterio específico. |
| `cacheComponents` rompe el prerender si se usa `Math.random` o `document` en render. | El canvas del fondo, las partículas y el audio solo se crean dentro del motor, que arranca en `useEffect`.       |
| Una `dt` grande hace saltar partículas o la sacudida.                                | `dt` limitado a 0,05 s también para los efectos.                                                                 |
| El navegador bloquea el audio antes de un gesto del usuario.                         | Se crea en el primer Espacio y `resume()` y `play` se envuelven en `try/catch`; criterio de aceptación.          |
| Las teclas escritas en el campo del alias silencian el juego o lo mueven.            | `createInput` ya ignora `keydown` de `input`/`textarea`; criterio de aceptación específico.                      |
| La sacudida o los destellos molestan a usuarios sensibles al movimiento.             | `prefers-reduced-motion` desactiva la sacudida y reduce las partículas.                                          |
| Sprites más grandes que la hitbox confunden al jugador (muere sin tocar).            | La geometría de los sprites coincide con la de la lógica (34 y 38 px) y las hitboxes no cambian.                 |
| El fondo prerenderizado se desincroniza con la lógica si se cambian las filas.       | Se genera con las mismas constantes de filas (`ROW_*`, `CELL`, `HUD_H`).                                         |
| Móvil sin teclado: no es jugable.                                                    | Aceptado, igual que en las SPEC anteriores; los controles táctiles quedan fuera de alcance.                      |
| Puntuaciones falsas.                                                                 | Aceptado desde la SPEC 06; los `check` de la tabla acotan alias y puntuación.                                    |
| El rendimiento cae en equipos lentos por partículas y sombras de neón.               | Límite de 200 partículas, sin `shadowBlur` en el bucle de vehículos y fondo prerenderizado.                      |

---

## Qué **no** está en esta spec

- Cambios de reglas, velocidades, puntuación, niveles o mecánicas, y cualquier cambio del máximo de 40 200.
- Música de fondo, voces, sonidos desde archivos y persistencia del mute.
- Pausa automática al perder el foco, controles táctiles y mando.
- Autenticación, mejor puntuación por alias, anti-trampas y paginación.
- Cambios en el esquema, `lib/scores.ts`, `LeaderboardPanel`, `/ranking`, el nav y `submitScore`.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propia spec.
