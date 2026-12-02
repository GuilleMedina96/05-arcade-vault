# Game jams

| Fecha      | Tema                                                            | Slug         | Nombre       | Carpeta                      | Estado        |
| ---------- | --------------------------------------------------------------- | ------------ | ------------ | ---------------------------- | ------------- |
| 2026-12-01 | Frogger: cruza la carretera y el río sin convertirte en papilla | `neon-marsh` | Pantano Neón | `specs/game-jam/neon-marsh/` | specs-creadas |

## Notas

- Jam neon-marsh (2026-12-01): el usuario pidió expresamente un juego tipo Frogger (el game-planner lo había descartado como `crossing`; aquí se resolvió con puntos por fila, nido y tiempo). Candidatos descartados: `lane-hopper` (cruce por casillas al ritmo de un metrónomo, esfuerzo alto) y `river-raft` (balsa con corriente lateral, solapa con Neon Runner).
- Diseño clave de neon-marsh: canvas 800×600, rejilla 16×11 de 50 px + HUD 50 px; score máx. 3 000 (01) y 40 200 (02/03); tecla extra `X` (Pulso) y `M` (sonido); reutiliza `.cover-rana` ya existente en `globals.css`; sonido sintetizado con Web Audio porque no hay assets.
- Migración prevista: `20261201000000_seed_neon_marsh.sql`. Si el juego aparece en `implemented-games.md`, pasar a `implementado`.
- Preferencias del usuario: respuestas en español; permite pedir un tema concreto aunque el game-planner lo hubiera descartado.
