# SPEC 11 — Gamepad MK-II en los mandos táctiles

> **Estado:** Implementada
> **Depende de:** SPEC 10 (modo consola y mandos táctiles)
> **Fecha:** 2026-12-14
> **Objetivo:** Que los mandos táctiles de los cuatro juegos adopten el diseño "Gamepad MK-II" de `references/resources/gamepad-assets/`, sin cambiar cómo funcionan.

---

## Por qué existe esta spec

La SPEC 10 dejó los mandos funcionando, con flechas y botones sueltos sobre el fondo. Ahora hay un diseño de referencia (`gamepad.html` y `gamepad-neon.png`): una carcasa oscura con cruceta, gema central y botones A/B neón. Es un cambio de aspecto y disposición, no de entrada.

---

## Alcance

**Dentro:**

- **Carcasa** como la del modelo: degradado oscuro, borde cian, marco interior, trama de puntos y resplandor.
- **Cruceta** con las cuatro flechas y la gema central (`dp-hub`). La flecha pulsada se hunde y brilla en cian.
- **Botones A y B** redondos como en el modelo: B cian a la izquierda, A magenta a la derecha, a la misma altura, con letra en `--pixel` y anillo discontinuo al pulsar.
- **Mando completo en los cuatro juegos.** Lo que un juego no usa se ve atenuado y no responde:

| Juego     | Flechas atenuadas | Botones atenuados |
| --------- | ----------------- | ----------------- |
| Asteroids | ninguna           | B                 |
| Tetris    | ↑                 | ninguno           |
| Arkanoid  | ↑ ↓               | B                 |
| Snake     | ninguna           | A, B              |

- **START y PAUSA en el centro de la carcasa**, con el estilo de las teclas de la cruceta (el modelo no los tiene).
- **Vertical:** una sola carcasa bajo el juego. Cruceta a la izquierda, A/B a la derecha y, dentro de la misma carcasa, PAUSA y START centrados en una franja inferior.
- **Horizontal:** la carcasa se parte en dos mitades a los lados del juego. Izquierda: cruceta y PAUSA. Derecha: A/B y START.
- **Colores fijos**, los del modelo, con cualquier skin.
- Con `prefers-reduced-motion`, la gema no parpadea.

**Fuera de alcance (para otras specs):**

- Cambios de comportamiento: multitáctil, deslizar el pulgar, zona muerta, diagonales, códigos emitidos y pausa automática.
- El soporte de teclado del modelo (WASD, Z/J, X/K).
- Mandos físicos (Gamepad API), vibración y sonido.
- Colores del mando por skin.
- Cambios en los motores y en `TouchLayout` (salvo el freno de Asteroids), en la barra superior (SALIR y skins) y en el formulario de puntuación.
- El escritorio.

---

## Modelo de datos

No hay datos nuevos. Se reutilizan `Direction` y `TouchLayout` de la SPEC 10. Las flechas y los botones atenuados se deducen de lo que no aparece en `layout.arrows` y `layout.buttons`.

---

## Plan de implementación

El diseño se toma de `gamepad.html`. Sus estilos se trasladan a `app/globals.css` con las clases `touch-*` existentes y las variables del proyecto; no se copian su `:root`, sus fuentes ni su `<script>`. Para el trabajo visual, usar el skill `/frontend-design`.

1. **Cruceta.** En `components/touch-controls.tsx`, pintar siempre las cuatro flechas (las no usadas con `data-disabled`), añadir la gema central y sustituir los triángulos por los del modelo. Actualizar los estilos en `app/globals.css`. Verificación: los cuatro juegos responden igual que antes y las flechas atenuadas no hacen nada.
2. **Botones A y B.** Pintar siempre los dos (el no usado con `disabled`), con el estilo del modelo. Quitar `data-buttons` y el centrado especial de Snake. Verificación: cada botón activo hace su acción y los atenuados no emiten teclas.
3. **Carcasa en vertical.** Añadir la carcasa con PAUSA y START dentro, centrados en la franja inferior. Verificación: a 360×740 y 390×844 se ven el juego y el mando completos, sin scroll.
4. **Carcasa partida en horizontal.** Dos mitades a los lados, con PAUSA a la izquierda y START a la derecha, sin duplicar botones en el DOM. Verificación: a 844×390 y 740×360 se ven el juego y las dos mitades sin solaparse.
5. **Cierre.** `npm run lint`, `npx tsc --noEmit`, `npx prettier --check .`, `npm run build`, pruebas con Playwright en los cuatro juegos y prueba en un móvil real.

---

## Criterios de aceptación

- [ ] `npm run lint`, `npx tsc --noEmit`, `npx prettier --check .` y `npm run build` terminan sin errores.
- [ ] En escritorio con ratón no aparece ningún mando y las páginas de juego se ven igual que antes.
- [ ] La carcasa, la cruceta, la gema y los botones A/B se corresponden con `gamepad-neon.png`.
- [ ] Los cuatro juegos muestran cuatro flechas, A, B, PAUSA y START.
- [ ] Cada juego atenúa exactamente los mandos de la tabla, y tocarlos no tiene ningún efecto.
- [ ] En Asteroids se puede girar, propulsar y disparar a la vez.
- [ ] Deslizar el pulgar de una flecha activa a otra cambia la dirección, sin teclas atascadas.
- [ ] START y PAUSA funcionan en los cuatro juegos, en ambas orientaciones.
- [ ] En vertical (360×740 y 390×844) hay una sola carcasa bajo el juego.
- [ ] En horizontal (844×390 y 740×360) hay media carcasa a cada lado, y el monitor no pierde más de un 10 % de ancho respecto al actual.
- [ ] Las zonas táctiles activas miden al menos 44×44px.
- [ ] Cambiar de skin no cambia los colores del mando.
- [ ] Girar el móvil deja la partida en pausa y no la reinicia.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación.

---

## Decisiones

- **Sí:** el modelo de `gamepad-assets` como referencia visual. Decisión del usuario.
- **Sí:** mando completo con lo no usado atenuado. Sustituye a la decisión de la SPEC 10 de mostrar solo los botones necesarios.
- **Sí:** START y PAUSA en el centro de la carcasa. En vertical van en una franja inferior porque entre la cruceta y A/B no hay ancho suficiente en un móvil.
- **No:** START y PAUSA fuera del mando o en la barra superior.
- **Sí:** en horizontal, carcasa partida en dos. Entera o superpuesta, el juego se vería pequeño o tapado.
- **Sí:** colores fijos. No hay que mantener tres variantes del mando.
- **Sí:** conservar los tamaños táctiles actuales (`--pad-size`, `--button-size`) y aplicarles las proporciones del modelo, cuyos tamaños fijos son menores.
- **Sí:** en horizontal, A y B se reducen (entre 56 y 66px) para no perder más de un 10 % de monitor. Decisión del usuario durante la implementación.
- **Sí:** ↓ frena la nave en Asteroids, en móvil y con teclado. Decisión del usuario tras probarlo.
- **No:** copiar el JavaScript del modelo. No tiene multitáctil ni permite deslizar entre flechas.

---

## Riesgos

| Riesgo                                                                | Mitigación                                                                  |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| El relleno de la carcasa reduce el monitor, sobre todo en horizontal. | Relleno mínimo en horizontal y medir el monitor antes de empezar el paso 1. |
| A 360px de ancho, cruceta y A/B no caben con el relleno del modelo.   | Reducir relleno y separación antes que el tamaño de las zonas táctiles.     |
| Las sombras y resplandores bajan los fotogramas en móviles modestos.  | Animar solo la gema y el hundimiento; comprobarlo en móvil real.            |
| Un mando atenuado parece un fallo.                                    | Atenuado claro, sin resplandor ni respuesta al toque.                       |
