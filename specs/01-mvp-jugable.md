# SPEC 01 — MVP jugable de Arkanoid

> **Status:** Implementado
> **Depends on:** Ninguno (primer spec del proyecto)
> **Date:** 2026-07-14
> **Objective:** Construir una versión jugable de Arkanoid en una sola pantalla (800×600), con paddle controlado por teclado y mouse simultáneamente, un nivel fijo de bloques (10×6), física de rebote simple, 3 vidas, puntaje básico (10 pts/bloque), high score persistido en localStorage, y un overlay de fin de partida con botón de reinicio.

## Scope

**In:**

- Canvas fijo de 800×600 píxeles, una sola pantalla (sin menú, sin selección de nivel).
- Paddle controlado simultáneamente por teclado (flechas ← →, movimiento incremental a velocidad fija) y mouse (la pala sigue la posición X del cursor). Ambos métodos funcionan en cualquier momento sin conflicto.
- Un único nivel fijo con grid de bloques de 10 columnas × 6 filas, usando los sprites de `assets/spritesheet.js` (`drawSprite`). Patrón de colores libre, propuesto por Claude entre los 7 colores disponibles (gray, red, yellow, cyan, magenta, hotpink, green).
- Bola con física de rebote simple y predecible (reflexión especular, sin ángulo variable según punto de golpe en la pala).
- Al cargar la página, la bola aparece separada un poco por encima de la pala; tras 1 segundo cae por gravedad hasta golpear la pala y rebotar, iniciando el juego automáticamente (sin necesidad de click o tecla para lanzarla).
- Sistema de 3 vidas. Perder una vida ocurre cuando la bola cae por debajo de la pala.
- Puntaje básico: 10 puntos por cada bloque destruido, sin bonificaciones ni multiplicadores.
- High score persistido en `localStorage`, visible en pantalla junto al puntaje actual.
- Overlay único al terminar la partida (victoria o game over), con mensaje distinto según el resultado ("¡Ganaste!" o "Game Over") y el puntaje final. Incluye un botón de reinicio que reinicia la partida sin recargar la página.
- Estructura de archivos: `index.html`, `style.css`, `game.js` en la raíz del proyecto, usando `assets/spritesheet.js` y `assets/spritesheet-breakout.png`.

**Out of scope (for future specs):**

- Power-ups.
- Múltiples niveles o progresión de nivel.
- Sonidos (`ball-bounce.mp3`, `break-sound.mp3`).
- Animación de explosión al romper bloques (`EXPLOSION_FRAMES`).
- Física de rebote avanzada (ángulo según punto de golpe en la pala).
- Pantallas de menú, pausa, o selección de nivel.
- Soporte táctil (touch) para dispositivos móviles.

## Data model

```js
// Estado del juego (en memoria, game.js)
const state = {
  paddle: { x: 350, y: 570, width: 100, height: 20 },
  ball: { x: 400, y: 540, dx: 4, dy: -4, radius: 8, launched: false },
  blocks: [/* { x, y, width, height, color, alive: true } */],
  lives: 3,
  score: 0,
  highScore: 0,
  gameEnded: false,
  won: false,
};

// Bloques: grid de 10 columnas x 6 filas generado al iniciar
// cada bloque: { x, y, width, height, color, alive }

// Persistencia (localStorage)
// key: "arkanoid:highScore:v1"
// value: number (score más alto alcanzado)
```

Convenciones:

- Coordenadas: origen en la esquina superior izquierda del canvas (0,0).
- Velocidades de la bola en píxeles/frame (`dx`, `dy`).
- `blocks[i].alive = false` marca un bloque destruido (no se elimina del array, se deja de dibujar y de colisionar).
- `ball.launched` controla el estado de "bola pegada esperando 1 segundo" (`false`) vs "bola en movimiento normal" (`true`).

## Implementation plan

1. Crear `index.html` con un `<canvas id="game" width="800" height="600">`, cargando `assets/spritesheet.js` y `game.js`. Test manual: abrir la página, ver el canvas vacío sin errores en consola.
2. En `game.js`, llamar a `loadSpritesheet()` y, cuando cargue, dibujar la pala y la bola en su posición inicial (estáticas). Test manual: recargar, ver pala y bola dibujadas en su lugar.
3. Implementar movimiento de la pala con teclado (flechas ← →) y mouse (`mousemove` sobre el canvas), respetando los límites del canvas. Test manual: mover el mouse y presionar flechas, la pala se mueve sin salirse del canvas.
4. Generar el grid de bloques (10×6) y dibujarlos con `drawSprite` usando el patrón de colores. Test manual: recargar, ver el grid completo de bloques coloreados sobre el canvas.
5. Implementar el loop de juego (`requestAnimationFrame`) con la bola apareciendo separada de la pala, cayendo tras 1 segundo, y rebotando de forma simple contra paredes y pala. Test manual: la bola espera, cae, y rebota repetidamente contra la pala y los bordes.
6. Implementar colisión bola-bloque: al golpear un bloque vivo, se marca `alive = false`, deja de dibujarse y de colisionar, y se suman 10 puntos al `score` visible en pantalla. Test manual: jugar y ver que el puntaje sube al romper bloques.
7. Implementar pérdida de vida: si la bola cae debajo de la pala, decrementar `lives`, actualizar el contador en pantalla, y reiniciar la bola en su posición de espera (con el mismo delay de 1 segundo). Test manual: dejar caer la bola y ver que las vidas bajan y la bola reaparece.
8. Implementar condiciones de fin de partida (todas las vidas perdidas = derrota, todos los bloques destruidos = victoria) y mostrar el overlay correspondiente con el puntaje final y un botón de reinicio. Test manual: forzar cada condición y ver el overlay correcto.
9. Implementar high score con `localStorage` (`arkanoid:highScore:v1`): leer al iniciar, mostrar junto al puntaje actual, y actualizar solo si el puntaje final supera el guardado. Test manual: jugar, superar el high score, recargar la página y confirmar que persiste.
10. Implementar el botón de reinicio del overlay: resetea `score`, `lives`, `blocks`, posición de la bola y oculta el overlay, sin recargar la página. Test manual: click en reiniciar y confirmar que arranca una partida nueva.
11. Crear `style.css` con estilos básicos: centrado del canvas en la página y estilos del overlay (fondo semi-transparente, texto, botón). Test manual: verificar visualmente el layout y que el overlay se ve correctamente al aparecer.

## Acceptance criteria

- [x] La página carga sin errores en la consola y muestra un canvas de 800×600.
- [x] La pala se mueve con las flechas del teclado y con el mouse, sin salirse de los límites del canvas.
- [x] Al cargar, se ven 60 bloques (10×6) dibujados con sprites del spritesheet.
- [x] La bola aparece separada de la pala y, tras 1 segundo, cae y rebota contra ella automáticamente, sin necesidad de click ni tecla.
- [x] La bola rebota de forma simple y predecible contra paredes, techo y pala.
- [x] Golpear un bloque lo destruye (deja de dibujarse y de colisionar) y suma exactamente 10 puntos al puntaje mostrado en pantalla.
- [x] Si la bola cae debajo de la pala, se pierde una vida, el contador de vidas en pantalla baja, y la bola reaparece con el mismo delay de 1 segundo.
- [x] Al llegar a 0 vidas, aparece el overlay de "Game Over" con el puntaje final.
- [x] Al destruir los 60 bloques, aparece el overlay de "¡Ganaste!" con el puntaje final.
- [x] El overlay incluye un botón de reinicio que reinicia la partida (bloques, vidas, puntaje, posición de la bola) sin recargar la página.
- [x] El high score se guarda en `localStorage` bajo la clave `arkanoid:highScore:v1` y se muestra en pantalla junto al puntaje actual.
- [x] Recargar la página después de superar el high score muestra el nuevo valor persistido.
- [x] No se usan sonidos ni animaciones de explosión (`EXPLOSION_FRAMES`) en esta versión.

## Decisions

- **Sí:** rebote simple (reflexión especular), sin ángulo variable según punto de golpe en la pala. Razón: el usuario pidió física predecible, simple y suficiente para el MVP.
- **No:** física de rebote tipo Arkanoid clásico (ángulo según zona de la pala). Queda descartada, no solo pospuesta — el usuario prefiere la física simple de forma explícita.
- **Sí:** control de pala simultáneo con teclado y mouse. Razón: pedido explícito, sin necesidad de que el usuario elija un modo.
- **Sí:** lanzamiento automático de la bola tras 1 segundo de espera. Razón: evita depender de input adicional del usuario para arrancar, manteniendo el MVP simple.
- **Sí:** high score persistido en localStorage bajo clave versionada (`:v1`). Razón: permite migrar el esquema más adelante sin romper datos existentes.
- **No:** sonidos y animación de explosión, aunque los assets ya existen en el proyecto. Razón: pedido explícito del usuario de mantener el MVP mínimo; queda para un spec futuro.
- **No:** power-ups, múltiples niveles, pantallas de menú/pausa, soporte táctil. Razón: fuera del alcance del MVP jugable; cada uno amerita su propio spec si se implementa.
- **Sí:** overlay único que distingue mensaje según resultado (victoria/derrota) en vez de pantallas separadas. Razón: pedido explícito, más simple de implementar que rutas de UI separadas.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| `localStorage` deshabilitado (modo privado o navegador restringido) | Envolver lectura/escritura en try/catch; si falla, el high score simplemente no persiste pero el juego sigue funcionando con `highScore = 0` en memoria. |
| Rebote simple puede producir una trayectoria puramente horizontal o vertical que deje la bola "atascada" rebotando sin avanzar hacia los bloques | Al lanzar la bola tras el delay de 1 segundo, asignar `dx`/`dy` iniciales no nulos en ambos ejes para evitar trayectorias puramente ortogonales. |
| Mouse y teclado moviendo la pala al mismo tiempo pueden generar un salto brusco de posición | El mouse fija la posición X directamente; las flechas la desplazan de forma incremental sobre esa misma posición — no hay estado separado que reconciliar, así que no hay conflicto real, solo se prioriza el último evento recibido. |

## What is **not** in this spec

- Power-ups.
- Múltiples niveles o progresión de nivel.
- Sonidos (`ball-bounce.mp3`, `break-sound.mp3`).
- Animación de explosión al romper bloques (`EXPLOSION_FRAMES`).
- Física de rebote avanzada (ángulo según punto de golpe en la pala).
- Pantallas de menú, pausa, o selección de nivel.
- Soporte táctil (touch) para dispositivos móviles.

Cada uno de estos, si se implementa, va en su propio spec.
