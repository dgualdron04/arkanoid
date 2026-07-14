# Juego de Arkanoid

Un juego de Arkanoid hecho con HTML, CSS y JavaScript, cero dependencias (sin frameworks, sin bundlers, sin npm packages). Se juega abriendo la página directamente o sirviéndola de forma estática.

## Cómo jugar

No hay build ni instalación. Basta con servir la carpeta del proyecto con cualquier servidor estático y abrir `index.html` en el navegador:

```bash
python -m http.server
```

Luego abrí `http://localhost:8000` en el navegador.

- **Pala:** se mueve con las flechas `←` `→` del teclado o siguiendo el mouse, simultáneamente.
- **Inicio:** click en cualquier lugar de la pantalla de inicio para arrancar (desbloquea el audio del navegador).
- **Sonido:** botón "Sonido: ON/OFF" en la esquina superior izquierda del HUD.

## Funcionalidades implementadas

- Canvas de 800×600, control de pala por teclado y mouse.
- 3 niveles jugables en secuencia (10×6, 10×7, 10×8 bloques), con velocidad de bola creciente y overlay de "Nivel X completado" entre ellos.
- Física de rebote simple (reflexión especular) contra paredes, techo, pala y bloques.
- Animación de explosión (4 frames) al destruir un bloque.
- Sonido de rebote y de rotura de bloques, con botón de mute persistente.
- Sistema de 3 vidas, puntaje (10 pts/bloque) y high score persistido en `localStorage`.
- Overlays de inicio, fin de nivel, victoria final y game over, todos reutilizando el mismo elemento de overlay.

## Estructura del proyecto

- `index.html`, `style.css`, `game.js` — la aplicación (sin frameworks ni build step).
- `assets/spritesheet-breakout.png` + `assets/spritesheet.js` — sprites de pala, bola, bloques y animaciones de explosión.
- `assets/sounds/` — `ball-bounce.mp3` y `break-sound.mp3`.
- `specs/` — historial de especificaciones (spec-driven development); cada `NN-nombre.md` documenta el alcance, plan de implementación, criterios de aceptación y decisiones de una funcionalidad. Ver `CLAUDE.md` para el formato exacto.

## Desarrollo

No hay build, package manager, linter ni tests automatizados — el proyecto se mantiene deliberadamente sin dependencias. La verificación es manual y queda registrada paso a paso dentro de cada spec en `specs/`.
