# SPEC 03 — Sonido

> **Status:** Implementado
> **Depends on:** [[01-mvp-jugable]], [[02-explosion-bloques]] (requiere el loop de juego, colisiones y explosiones ya implementados)
> **Date:** 2026-07-14
> **Objective:** Agregar sonido de rebote y de rotura de bloques (`ball-bounce.mp3`, `break-sound.mp3`) con un botón de mute persistente, resolviendo la restricción de autoplay del navegador mediante una pantalla de "Click para empezar" antes del primer lanzamiento automático de la bola.

## Scope

**In:**

- Reproducir `assets/sounds/ball-bounce.mp3` en cada rebote de la bola contra paredes, techo y pala.
- Reproducir `assets/sounds/break-sound.mp3` al destruir un bloque (simultáneo a la animación de explosión ya implementada en [[02-explosion-bloques]]).
- Soporte para sonidos superpuestos: cada evento crea su propia instancia de `Audio` y la reproduce, sin cortar sonidos en curso de eventos anteriores.
- Pantalla inicial "Click para empezar": se reutiliza el `div#overlay` existente (mensaje distinto, sin puntaje ni botón de reinicio) y se muestra al cargar la página, antes de que la bola se lance automáticamente. Un click en cualquier lugar del overlay lo oculta e inicia la secuencia normal (bola separada, espera 1s, cae y rebota).
- Botón de mute dibujado en el HUD del canvas (esquina superior izquierda, junto al Score), como texto (`Sonido: ON` / `Sonido: OFF`), clickeable mediante un listener de click en el canvas que verifica si el click cae dentro del área del texto.
- Estado de mute persistido en `localStorage` bajo una clave versionada, leído al cargar la página y aplicado antes de reproducir cualquier sonido (si estaba muteado en la sesión anterior, no suena nada desde el primer rebote).
- Volumen fijo a `1.0` para ambos sonidos, sin control de volumen granular.

**Out of scope (queda para specs futuras):**

- Control de volumen granular (solo mute on/off).
- Múltiples niveles o progresión de nivel (spec separado, a definirse después de este).
- Música de fondo / soundtrack continuo.
- Iconos o sprites nuevos para el botón de mute (se usa texto plano, no se agregan assets).
- Cualquier cambio a la física de rebote, puntaje, vidas, o a la lógica de bloques/explosiones ya implementada.

## Data model

```js
// Nuevas propiedades en el estado global (game.js)
state.muted = false;   // leído de localStorage al cargar la página
state.started = false; // true tras el primer click en el overlay de inicio

// Persistencia (localStorage)
// key: "arkanoid:muted:v1"
// value: "true" | "false"

// Área clickeable del botón de mute en el HUD (para detectar click en canvas)
const MUTE_BUTTON = { x: 10, y: 30, width: 110, height: 20 };
```

Convenciones:

- `state.muted` se lee con `loadMutedPreference()` (análogo a `loadHighScore()`) y se guarda con `saveMutedPreference(value)` (análogo a `saveHighScore()`), ambas envueltas en try/catch.
- `playSound(src)` es una función auxiliar que, si `!state.muted`, crea `new Audio(src)`, fija `volume = 1.0` y llama a `.play()` con un `.catch(() => {})` para ignorar rechazos del navegador (autoplay bloqueado, archivo no soportado, etc.).
- `state.started` no se resetea en `resetGame()`: una vez desbloqueado el audio con el primer click, el navegador permite reproducir sonido en el resto de la sesión (incluyendo reinicios), por lo que el overlay de inicio no vuelve a aparecer tras un reinicio.
- El botón de mute se dibuja siempre (`draw()` → `drawHUD()`), independientemente de `state.gameEnded`, para que el jugador pueda mutear en cualquier momento.

## Implementation plan

1. Agregar `state.muted = false`, `state.started = false` y la constante `MUTE_BUTTON` al estado inicial. Cambiar el arranque: en vez de lanzar la bola automáticamente al cargar, mostrar el overlay reutilizado (`overlayMessage.textContent = 'Click para empezar'`, ocultando `overlayScore` y `restartButton`). Test manual: recargar la página, ver el overlay de inicio en vez del lanzamiento automático anterior.
2. Agregar un listener de click en `overlay` que, si `!state.started`, oculta el overlay, restaura la visibilidad de `overlayScore`/`restartButton` (para su uso normal en fin de partida), setea `state.started = true` y dispara `attachBallToPaddle()` + `setTimeout(launchBall, LAUNCH_DELAY)`. Test manual: click en el overlay, la bola cae y rebota exactamente igual que en el spec 01.
3. Crear `loadMutedPreference()` / `saveMutedPreference()` (localStorage, clave `arkanoid:muted:v1`, try/catch), y asignar `state.muted = loadMutedPreference()` al iniciar. Test manual: sin cambios visibles; verificar en consola que `state.muted` refleja el valor guardado de una sesión previa.
4. Crear la función auxiliar `playSound(src)`: si `!state.muted`, crea `new Audio(src)`, fija `volume = 1.0` y llama `.play().catch(() => {})`. Aún no se invoca desde ningún evento del juego. Test manual: ejecutar `playSound('assets/sounds/ball-bounce.mp3')` en la consola y confirmar que suena.
5. Invocar `playSound('assets/sounds/ball-bounce.mp3')` en los tres puntos de rebote de `updateBall()` (pared izquierda/derecha, techo, pala). Test manual: jugar y confirmar que suena el rebote en los tres casos.
6. Invocar `playSound('assets/sounds/break-sound.mp3')` en `updateBlocks()` al destruir un bloque, junto al push a `state.explosions`. Test manual: romper bloques y confirmar que el sonido de rotura suena junto con la animación de explosión existente.
7. Dibujar el botón de mute en `drawHUD()` con `ctx.fillText`, en la posición de `MUTE_BUTTON`, mostrando `Sonido: ON` o `Sonido: OFF` según `state.muted`. Test manual: ver el texto en la esquina superior izquierda, junto al Score.
8. Agregar un listener de click en `canvas` que, si las coordenadas del click (relativas al canvas, igual que en `mousemove`) caen dentro de `MUTE_BUTTON`, alterna `state.muted` y llama a `saveMutedPreference(state.muted)`. Test manual: click en el botón, el texto cambia entre ON/OFF y los sonidos dejan de reproducirse en modo OFF.
9. Confirmar persistencia end-to-end: mutear, recargar la página, jugar, y verificar que no suena nada desde el primer rebote (el estado muteado persistió y se aplicó antes del primer sonido). Test manual descrito arriba.

## Acceptance criteria

- [x] Al cargar la página aparece un overlay "Click para empezar" y la bola NO se lanza automáticamente hasta hacer click.
- [x] Tras el click en el overlay, la secuencia de inicio (bola separada, espera 1s, cae y rebota) ocurre exactamente igual que antes de este spec.
- [x] Cada rebote de la bola contra paredes, techo o pala reproduce `assets/sounds/ball-bounce.mp3`.
- [x] Cada bloque destruido reproduce `assets/sounds/break-sound.mp3`, simultáneo a su animación de explosión.
- [x] Romper varios bloques en sucesión rápida reproduce sonidos de rotura superpuestos, sin cortarse entre sí.
- [x] El HUD muestra un texto "Sonido: ON" / "Sonido: OFF" en la esquina superior izquierda, junto al Score.
- [x] Al hacer click sobre ese texto, el estado alterna entre ON y OFF, y los sonidos dejan (o vuelven) a reproducirse en consecuencia.
- [x] El estado de mute persiste en `localStorage` bajo la clave `arkanoid:muted:v1`: recargar la página después de mutear mantiene el juego en silencio desde el primer rebote.
- [x] Perder una vida y que la bola se relance automáticamente (tras el delay de 1s existente) sigue reproduciendo sonido con normalidad, sin requerir un nuevo click.
- [x] Reiniciar la partida (botón de reinicio) no vuelve a mostrar el overlay de "Click para empezar".
- [x] No hay errores en la consola del navegador durante toda la secuencia (inicio, rebotes, roturas, mute/unmute, reinicio).

## Decisions

- **Sí:** overlay "Click para empezar" reutilizando el `div#overlay` existente, en vez de un elemento nuevo. Razón: mantiene un solo patrón de overlay en el proyecto y resuelve la restricción de autoplay del navegador con el mínimo cambio de estructura.
- **No:** requerir un botón explícito ("Jugar") dentro del overlay de inicio. Razón: pedido explícito del usuario de mantenerlo simple (click en cualquier lugar).
- **Sí:** `state.started` no se resetea en `resetGame()`. Razón: el navegador desbloquea el audio de forma permanente en la sesión tras el primer gesto del usuario; volver a pedir click en cada reinicio sería fricción innecesaria.
- **Sí:** instancia nueva de `Audio` por evento (`new Audio(src).play()`), sin pool ni reutilización. Razón: pedido explícito del usuario para soportar sonidos superpuestos sin cortar al anterior; es la opción más simple dado que el proyecto es zero-dependencias.
- **Sí:** botón de mute como texto plano dibujado en el canvas (HUD), no un ícono ni un `<button>` HTML. Razón: pedido explícito del usuario; consistente con el resto del HUD (Score, High Score) que ya usa texto, sin agregar sprites nuevos al spritesheet.
- **No:** control de volumen granular (slider). Razón: pedido explícito del usuario de limitarse a mute on/off para este spec.
- **Sí:** volumen fijo a `1.0`. Razón: pedido explícito del usuario, sin necesidad de atenuación adicional en código.
- **Sí:** persistencia del estado de mute en `localStorage` con clave versionada (`:v1`), siguiendo el mismo patrón que el high score de [[01-mvp-jugable]]. Razón: consistencia con la convención ya establecida en el proyecto.
- **No:** múltiples niveles / progresión de nivel como parte de este spec. Razón: pedido explícito del usuario de separarlo en un spec independiente, sin relación funcional con el sonido.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Algunos navegadores pueden seguir bloqueando `.play()` incluso tras un click, si el archivo de audio no cargó a tiempo o hay políticas más estrictas (ej. iframes, ciertos móviles). | `playSound()` envuelve `.play()` en `.catch(() => {})`; si falla, el juego sigue funcionando con normalidad, solo sin ese sonido puntual. |
| Crear una instancia nueva de `Audio` por cada rebote/rotura podría acumular objetos si el usuario juega una partida muy larga con muchísimos rebotes. | No es un problema práctico para una partida de Arkanoid (duración acotada, el garbage collector libera las instancias una vez terminan de reproducirse); no se implementa pooling para mantener el código simple, según lo decidido. |
| El listener de click en `canvas` para el botón de mute podría confundirse con otros clicks futuros sobre el canvas (si se agregan más elementos clickeables en specs futuros). | El área de `MUTE_BUTTON` está acotada a sus coordenadas exactas (`x`, `y`, `width`, `height`); cualquier futuro elemento clickeable deberá chequear su propio rect sin superponerse, documentado como convención a seguir. |

## What is **not** in this spec

- Control de volumen granular (solo mute on/off).
- Múltiples niveles o progresión de nivel (spec separado).
- Música de fondo / soundtrack continuo.
- Iconos o sprites nuevos para el botón de mute.
- Cambios a la física de rebote, puntaje, vidas, o a la lógica de bloques/explosiones ya implementada.

Cada uno de estos, si se implementa, va en su propio spec.
