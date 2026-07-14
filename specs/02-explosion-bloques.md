# SPEC 02 — Animación de explosión al destruir bloques

> **Status:** Implementado
> **Depends on:** [[01-mvp-jugable]] (requiere el sistema de bloques, colisión y puntaje ya implementado)
> **Date:** 2026-07-14
> **Objective:** Reemplazar la destrucción instantánea de bloques por una animación de explosión de 4 frames (150ms, usando `EXPLOSION_FRAMES` de `assets/spritesheet.js`) que se reproduce en el lugar del bloque golpeado antes de que desaparezca por completo, soportando múltiples explosiones simultáneas y retrasando el overlay de victoria hasta que la última explosión termine.

## Scope

**In:**

- Al golpear un bloque vivo, este deja de colisionar y de dibujarse con su sprite normal en el mismo frame del golpe (comportamiento actual sin cambios: `alive = false`, se suma el puntaje inmediatamente).
- En lugar de desaparecer sin más, se registra una explosión activa para ese bloque (posición, tamaño, color, tiempo de inicio).
- Cada explosión activa se dibuja usando `drawFrame` con los 4 frames de `EXPLOSION_FRAMES[color]`, en la misma posición y tamaño (`x`, `y`, `width`, `height`) que tenía el bloque.
- El frame mostrado se calcula según el tiempo transcurrido desde el inicio de la explosión: `frameIndex = floor((ahora - startTime) / (EXPLOSION_DURATION / 4))`, cubriendo los 4 frames en los 150ms totales.
- Al superar `EXPLOSION_DURATION` (150ms), la explosión se elimina de la lista de explosiones activas y deja de dibujarse nada en ese lugar.
- Soporte para múltiples explosiones simultáneas (lista/array de explosiones activas, cada una con su propio `startTime`).
- Condición de victoria (todos los bloques destruidos): se detecta cuando se rompe el último bloque, pero `endGame(true)` se invoca recién cuando la lista de explosiones activas queda vacía (es decir, se espera a que termine la animación del último bloque en explotar).
- Mientras se espera esa animación final, el juego sigue corriendo con normalidad (pala y bola se siguen moviendo, sin nuevo estado de pausa).
- Se reutilizan exclusivamente las animaciones ya definidas en `EXPLOSION_FRAMES` / `drawFrame` de `assets/spritesheet.js`; no se crean sprites ni frames nuevos.

**Out of scope (queda para specs futuras):**

- Sonido de rotura (`break-sound.mp3`).
- Cualquier cambio a la física de rebote, puntaje, vidas o al resto de la lógica de `game.js` no relacionada con la destrucción visual de bloques.
- Animaciones o efectos visuales adicionales (partículas, screen shake, etc.) más allá de los 4 frames provistos por `EXPLOSION_FRAMES`.

## Data model

```js
// Nuevo array en el estado global (game.js)
state.explosions = [
  // { x, y, width, height, color, startTime }
];

// Nuevo flag para diferir la condición de victoria
state.pendingVictory = false; // true cuando el último bloque fue destruido
                               // pero aún quedan explosiones activas por terminar
```

Convenciones:

- Cada explosión en `state.explosions` es independiente: se agrega una entrada cuando un bloque se destruye en `updateBlocks()`, y se remueve cuando `Date.now() - startTime >= EXPLOSION_DURATION`.
- `x`, `y`, `width`, `height` de la explosión se copian del bloque destruido en el momento del golpe (el bloque ya no existe como tal después, así que la explosión guarda su propia copia de estos datos).
- `color` determina qué array de `EXPLOSION_FRAMES` usar (`EXPLOSION_FRAMES[color]`).
- `state.pendingVictory` se activa en `updateBlocks()` cuando `state.blocks.every(b => !b.alive)` es verdadero, en lugar de llamar `endGame(true)` directamente. Un nuevo chequeo en el loop principal llama `endGame(true)` cuando `state.pendingVictory && state.explosions.length === 0`.
- `resetGame()` debe vaciar `state.explosions` y resetear `state.pendingVictory = false`.

## Implementation plan

1. Agregar `explosions: []` y `pendingVictory: false` al objeto `state` inicial y a `resetGame()`. Test manual: recargar la página, el juego arranca igual que antes (sin cambios visibles todavía).
2. En `updateBlocks()`, al destruir un bloque (`block.alive = false`), agregar una entrada a `state.explosions` con `{ x: block.x, y: block.y, width: block.width, height: block.height, color: block.color, startTime: Date.now() }`. Test manual: revisar en consola (`console.log(state.explosions)`) que se agrega una entrada al romper un bloque.
3. Cambiar la condición de victoria dentro de `updateBlocks()`: en vez de llamar `endGame(true)` directamente cuando `state.blocks.every(b => !b.alive)`, setear `state.pendingVictory = true`. Test manual: romper todos los bloques y confirmar que el overlay de victoria **no** aparece todavía (se validará en el paso 5).
4. Crear `updateExplosions()`, que recorre `state.explosions` y elimina las que superaron `EXPLOSION_DURATION` desde su `startTime`. Llamarla en `loop()` junto a `updatePaddle()`, `updateBall()`, `updateBlocks()`. Test manual: sin errores en consola, el loop sigue corriendo con normalidad.
5. En `loop()`, después de `updateExplosions()`, agregar el chequeo: si `state.pendingVictory && state.explosions.length === 0`, llamar `endGame(true)`. Este chequeo debe quedar dentro del bloque `if (!state.gameEnded)` del loop (ver Risks). Test manual: romper todos los bloques y confirmar que el overlay de "¡Ganaste!" aparece recién ~150ms después de que el último bloque fue golpeado.
6. Crear `drawExplosions()`, que recorre `state.explosions` y dibuja el frame correspondiente con `drawFrame(ctx, EXPLOSION_FRAMES[color][frameIndex], x, y, width, height)`, calculando `frameIndex` según el tiempo transcurrido (acotado a un máximo de índice 3). Llamarla en `draw()`, después de `drawBlocks()`. Test manual: romper un bloque y ver la animación de explosión de 4 frames en su lugar antes de que desaparezca.
7. Confirmar que `resetGame()` vacía `state.explosions` y resetea `state.pendingVictory = false`. Test manual: ganar o perder una partida con explosiones activas, reiniciar, y confirmar que no quedan animaciones fantasma de la partida anterior.

## Acceptance criteria

- [x] Al golpear un bloque vivo, este deja de colisionar y de sumar puntaje solo una vez (comportamiento idéntico al actual, sin duplicados).
- [x] En el lugar del bloque destruido se reproduce una animación de 4 frames (`EXPLOSION_FRAMES[color]`) durante 150ms, en la misma posición y tamaño que tenía el bloque.
- [x] Al finalizar los 150ms, la explosión desaparece por completo (no queda sprite ni frame dibujado en ese lugar).
- [x] Es posible romper varios bloques en sucesión rápida y ver múltiples animaciones de explosión superpuestas/simultáneas sin que se interrumpan entre sí.
- [x] Durante la animación de explosión, la pala y la bola se siguen moviendo con normalidad (no hay pausa del juego).
- [] Al destruir el último bloque, el overlay de "¡Ganaste!" aparece recién cuando termina la animación de explosión de ese último bloque (~150ms después del golpe), no en el mismo frame del golpe.
- [x] El botón de reinicio, tras ganar o perder con explosiones activas o pendientes, deja el estado limpio: no aparecen animaciones de explosión residuales de la partida anterior en la nueva partida.
- [x] No se reproduce ningún sonido como parte de esta funcionalidad.
- [x] No hay errores en la consola del navegador durante toda la secuencia (romper bloques, ganar, reiniciar).

## Decisions

- **Sí:** colisión y puntaje se resuelven en el mismo frame del golpe; la animación es puramente visual y no bloquea la física. Razón: mantiene el código de colisión actual sin cambios, evita bugs de "hitbox fantasma" si la bola vuelve a tocar un bloque en explosión.
- **Sí:** timing basado en tiempo transcurrido (`Date.now()`), no en conteo de frames del loop. Razón: independiente del framerate, más robusto y consistente con `EXPLOSION_DURATION` expresado en milisegundos.
- **Sí:** soporte para múltiples explosiones simultáneas mediante un array `state.explosions`. Razón: la bola puede romper varios bloques en sucesión rápida y cada animación dura 150ms, por lo que es esperable que se solapen.
- **Sí:** el overlay de victoria espera a que termine la última explosión activa (`state.pendingVictory`). Razón: pedido explícito del usuario, mejora la experiencia visual del cierre de partida.
- **Sí:** el juego no se pausa mientras se espera la animación final de victoria. Razón: pedido explícito del usuario, evita introducir un nuevo estado de pausa solo para este caso.
- **No:** sonido de rotura (`break-sound.mp3`). Razón: pedido explícito del usuario de mantener esta spec enfocada solo en la animación visual; el spec 01 ya lo listaba como un ítem separado de la animación de explosión.
- **No:** frames o efectos visuales nuevos más allá de `EXPLOSION_FRAMES` ya provisto en `assets/spritesheet.js`. Razón: pedido explícito del usuario de reusar las animaciones ya existentes en los assets.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Si el chequeo de `pendingVictory && explosions.length === 0` se ubica fuera del bloque `if (!state.gameEnded)` del loop, `endGame(true)` podría llamarse repetidamente en cada frame tras el primer disparo. | Ubicar el chequeo **dentro** del bloque `if (!state.gameEnded)` del loop, junto al resto de los `update*()`. Como `endGame()` setea `state.gameEnded = true`, el chequeo deja de evaluarse automáticamente en el frame siguiente. |
| Con múltiples explosiones simultáneas, si `updateExplosions()` no se llama antes de evaluar `pendingVictory`, el array podría no reflejar aún la última explosión expirada, retrasando la victoria un frame extra. | No es un problema funcional grave (el retraso es de a lo sumo 1 frame, ~16ms), pero se resuelve llamando `updateExplosions()` antes del chequeo de `pendingVictory` en el mismo tick del loop, tal como está en el plan de implementación (paso 4 antes que paso 5). |
