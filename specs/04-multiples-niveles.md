# SPEC 04 — Múltiples niveles

> **Status:** Implementado
> **Depends on:** [[01-mvp-jugable]], [[02-explosion-bloques]] (requiere el sistema de bloques, colisión, puntaje y explosiones ya implementados)
> **Date:** 2026-07-14
> **Objective:** Agregar 3 niveles jugables en secuencia (10×6, 10×7, 10×8 bloques, con velocidad de bola creciente), mostrando un overlay de "Nivel X completado" entre niveles y manteniendo vidas y puntaje acumulados, hasta la victoria final tras el tercer nivel.

## Scope

**In:**

- 3 niveles jugables en secuencia, definidos como datos: nivel 1 (10 columnas × 6 filas, `BALL_SPEED = 2`), nivel 2 (10×7, `BALL_SPEED = 5`), nivel 3 (10×8, `BALL_SPEED = 6`).
- El patrón de colores de cada nivel reutiliza el mismo array cíclico `BLOCK_ROW_COLORS` ya existente (`color = BLOCK_ROW_COLORS[row % BLOCK_ROW_COLORS.length]`), aplicado sobre el número de filas de cada nivel.
- Al destruir todos los bloques de un nivel que **no** es el último, se espera a que terminen las explosiones activas (igual que en [[02-explosion-bloques]]) y luego se muestra el overlay reutilizado con el mensaje "Nivel X completado" y el puntaje acumulado (`overlayScore`), ocultando el botón de reinicio. Un click en cualquier lugar del overlay lo oculta y carga el siguiente nivel (nuevo grid de bloques, bola reubicada en su posición de espera, mismo delay de 1s antes de caer).
- Vidas y puntaje se mantienen (no se reinician) al pasar de un nivel a otro.
- Al destruir todos los bloques del último nivel (nivel 3), se dispara la victoria final existente (`endGame(true)`, overlay "¡Ganaste!" con puntaje final y botón de reinicio), sin cambios respecto al comportamiento actual salvo que ahora ocurre solo tras el tercer nivel.
- HUD: nuevo texto "Nivel: X/3" debajo del Score, en la esquina superior izquierda.
- El botón de reinicio (tanto en Game Over como en la victoria final) siempre reinicia la partida desde el nivel 1, con vidas y puntaje en cero.

**Out of scope (queda para specs futuras):**

- Más de 3 niveles, generación procedural de niveles, o un editor de niveles.
- Patrones de colores distintos por nivel más allá del array cíclico existente (huecos, formas, colores elegidos a mano por nivel).
- Selección manual de nivel (menú de niveles) o guardar el nivel alcanzado entre sesiones (solo el high score persiste, como ya ocurre hoy).
- Sonido (`ball-bounce.mp3`, `break-sound.mp3`, botón de mute) — cubierto por [[03-sonido]], spec independiente.
- Cualquier cambio a la física de rebote, colisión bola-bloque, o al sistema de explosiones más allá de lo necesario para regenerar el grid entre niveles.

## Data model

```js
// Definición de niveles (game.js)
const LEVELS = [
  { rows: 6, ballSpeed: 2 },
  { rows: 7, ballSpeed: 5 },
  { rows: 8, ballSpeed: 6 },
];

// Nueva propiedad en el estado global
state.level = 1; // 1-indexado, nivel actual (1 a LEVELS.length)
```

Convenciones:

- `state.level` es 1-indexado; `LEVELS[state.level - 1]` da la config del nivel actual (`rows`, `ballSpeed`).
- `generateBlocks()` pasa a recibir `rows` como parámetro (`generateBlocks(LEVELS[state.level - 1].rows)`) en vez del `BLOCK_ROWS` fijo actual; `BLOCK_COLS` se mantiene fijo en 10 para los tres niveles.
- `BALL_SPEED` deja de ser una constante fija; `launchBall()` toma la velocidad de `LEVELS[state.level - 1].ballSpeed` al lanzar la bola (tanto al iniciar un nivel como al relanzar tras perder una vida dentro del mismo nivel).
- `state.pendingVictory` (de [[02-explosion-bloques]]) se reutiliza para ambos casos (fin de nivel intermedio y victoria final); se distingue cuál de los dos ocurrió comparando `state.level === LEVELS.length` en el chequeo del loop.
- `resetGame()` restablece `state.level = 1` junto con `score` y `lives`.

## Implementation plan

1. Agregar el array `LEVELS` y `state.level = 1` al estado inicial. Test manual: recargar la página, sin cambios visibles todavía (nivel 1 se comporta igual que hoy).
2. Parametrizar `generateBlocks(rows)` para recibir `rows` en vez de usar `BLOCK_ROWS` fijo, y llamarla como `generateBlocks(LEVELS[state.level - 1].rows)` tanto en la inicialización como en `resetGame()`. Test manual: recargar, el nivel 1 sigue mostrando 10×6 bloques exactamente igual que antes.
3. Reemplazar la constante fija `BALL_SPEED` por `LEVELS[state.level - 1].ballSpeed` dentro de `launchBall()`. Test manual: jugar el nivel 1, la velocidad de la bola se siente igual que antes del cambio.
4. En el chequeo de `loop()` (`state.pendingVictory && state.explosions.length === 0`), separar en dos casos: si `state.level === LEVELS.length`, llamar `endGame(true)` como hasta ahora; si no, llamar a una nueva función `showLevelCompleteOverlay()` que muestra el overlay reutilizado con `overlayMessage.textContent = 'Nivel ' + state.level + ' completado'`, `overlayScore.textContent` con el puntaje acumulado, oculta `restartButton`, y resetea `state.pendingVictory = false`. Test manual: completar el nivel 1, ver el overlay de "Nivel 1 completado" con el puntaje, sin botón de reinicio.
5. Agregar un listener de click en `overlay`, activo solo cuando el overlay está en modo "nivel completado" (por ejemplo un flag `state.awaitingNextLevel`), que oculta el overlay, restaura la visibilidad de `restartButton`, incrementa `state.level`, regenera `state.blocks` con `generateBlocks(LEVELS[state.level - 1].rows)`, reubica la bola en espera (`attachBallToPaddle()`) y programa `setTimeout(launchBall, LAUNCH_DELAY)`. Test manual: click en el overlay de nivel completado, ver el nuevo grid (10×7) y la bola cayendo a la nueva velocidad tras 1s.
6. Dibujar "Nivel: X/3" en `drawHUD()`, debajo del texto de Score. Test manual: ver el indicador de nivel actualizarse correctamente al pasar de nivel.
7. Confirmar que `resetGame()` restablece `state.level = 1` y regenera los bloques del nivel 1 (10×6). Test manual: perder todas las vidas en el nivel 2 o 3, click en reiniciar, y confirmar que la nueva partida arranca en el nivel 1 con 6 filas y `BALL_SPEED = 2`.
8. Partida completa de punta a punta: superar los 3 niveles en sucesión y confirmar que el overlay "¡Ganaste!" aparece únicamente después de destruir todos los bloques del nivel 3, no antes. Test manual descrito arriba.

## Acceptance criteria

- [x] El nivel 1 muestra 10×6 bloques con `BALL_SPEED = 2`.
- [x] Al destruir todos los bloques del nivel 1, tras esperar la última animación de explosión, aparece el overlay "Nivel 1 completado" con el puntaje acumulado, sin botón de reinicio.
- [x] Un click en el overlay de nivel completado oculta el overlay y carga el nivel 2 (10×7 bloques), con la bola reapareciendo en su posición de espera y cayendo tras 1s a la nueva velocidad (`BALL_SPEED = 5`).
- [x] Las vidas y el puntaje del nivel anterior se mantienen intactos al pasar al nivel 2 (no se reinician).
- [x] El mismo flujo se repite al completar el nivel 2 hacia el nivel 3 (10×8 bloques, `BALL_SPEED = 6`).
- [x] Al destruir todos los bloques del nivel 3, aparece el overlay final "¡Ganaste!" con el puntaje final y el botón de reinicio (comportamiento ya existente, sin overlay de "nivel completado" intermedio).
- [x] Perder todas las vidas en cualquier nivel (1, 2 o 3) muestra el overlay de "Game Over" con el puntaje final, igual que hoy.
- [x] El HUD muestra "Nivel: X/3" debajo del Score, actualizado correctamente en cada nivel.
- [x] El botón de reinicio, tanto desde "Game Over" como desde "¡Ganaste!", siempre arranca una nueva partida desde el nivel 1, con vidas y puntaje en cero.
- [x] No hay errores en la consola del navegador durante una partida completa (los 3 niveles, victoria final, y también un intento de Game Over a mitad de un nivel).

## Decisions

- **Sí:** 3 niveles fijos, definidos como datos (`LEVELS`), no generados proceduralmente. Razón: pedido explícito del usuario, alcance acotado y simple de mantener.
- **Sí:** cada nivel agrega una fila extra (10×6, 10×7, 10×8) en vez de mantener el mismo grid. Razón: elegido explícitamente por el usuario para dar progresión de dificultad además de la velocidad.
- **Sí:** el patrón de colores reutiliza el array cíclico `BLOCK_ROW_COLORS` existente para las filas de cada nivel, sin definir paletas nuevas por nivel. Razón: pedido explícito del usuario, evita trabajo de diseño adicional y mantiene consistencia visual.
- **Sí:** velocidades de bola por nivel: 2, 5, 6. Razón: pedido explícito del usuario durante la implementación (nivel 1 debía sentirse más lento que el `BALL_SPEED = 4` original); no sigue una progresión lineal estricta, pero mantiene nivel 2 y 3 sin cambios respecto a la propuesta inicial.
- **Sí:** vidas y puntaje se mantienen entre niveles (no se reinician). Razón: pedido explícito del usuario; una partida se siente continua en vez de "3 partidas separadas".
- **Sí:** overlay de "Nivel X completado" reutiliza el mismo `div#overlay` que el overlay de fin de partida, ocultando el botón de reinicio. Razón: mantiene un único patrón de overlay en el proyecto, igual criterio que [[03-sonido]] para el overlay de inicio.
- **Sí:** overlay de nivel completado muestra el puntaje acumulado (`overlayScore`). Razón: pedido explícito del usuario, da continuidad visual respecto al overlay de fin de partida.
- **Sí:** reinicio (`resetGame()`) siempre vuelve al nivel 1. Razón: pedido explícito del usuario, comportamiento simple y predecible, evita guardar progreso de nivel entre partidas.
- **No:** persistir el nivel alcanzado en `localStorage` o permitir seleccionar nivel manualmente. Razón: fuera del alcance pedido por el usuario; el único dato persistido sigue siendo el high score de [[01-mvp-jugable]].
- **No:** sonido en las transiciones de nivel. Razón: cubierto por el spec independiente [[03-sonido]]; este spec se mantiene enfocado solo en la progresión de niveles.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| El overlay (`div#overlay`) pasa a tener tres estados posibles si se implementa junto con [[03-sonido]] (inicio, nivel completado, fin de partida): sin un flag claro por estado, un click podría disparar la acción equivocada (ej. reiniciar en vez de continuar de nivel). | Usar un flag explícito por estado (`state.awaitingNextLevel` para este spec) y verificar cuál está activo antes de ejecutar la acción del click; solo un flag puede estar activo a la vez porque los estados son mutuamente excluyentes en el flujo del juego. |
| Con 8 filas en el nivel 3, el grid de bloques podría acercarse demasiado a la pala si `BLOCK_TOP_OFFSET`/`BLOCK_CELL_HEIGHT` no se revisan. | Verificado con los valores actuales: la última fila del nivel 3 termina en `y = 270`, muy por encima de la pala (`y = 570`); no se requiere ajustar constantes existentes. |
| Si `state.pendingVictory` no se resetea a `false` al mostrar el overlay de nivel completado, el chequeo del loop podría volver a dispararse en el frame siguiente (por ejemplo, si el usuario tarda en hacer click y el loop sigue evaluando la condición). | `showLevelCompleteOverlay()` resetea `state.pendingVictory = false` en el mismo paso en que muestra el overlay (ver paso 4 del plan de implementación), igual patrón que `endGame()` ya usa con `state.gameEnded`. |

## What is **not** in this spec

- Más de 3 niveles, generación procedural, o editor de niveles.
- Patrones de colores distintos por nivel más allá del array cíclico existente.
- Selección manual de nivel o persistencia del nivel alcanzado entre sesiones.
- Sonido y botón de mute (cubierto por [[03-sonido]]).
- Cambios a la física de rebote, colisión bola-bloque o al sistema de explosiones más allá de lo necesario para regenerar el grid entre niveles.

Cada uno de estos, si se implementa, va en su propio spec.
