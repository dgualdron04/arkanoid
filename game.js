const canvas = document.getElementById( 'game' );
const ctx = canvas.getContext( '2d' );

const overlay = document.getElementById( 'overlay' );
const overlayMessage = document.getElementById( 'overlay-message' );
const overlayScore = document.getElementById( 'overlay-score' );
const restartButton = document.getElementById( 'restart-button' );

const state = {
  paddle: { x: 350, y: 570, width: 100, height: 20 },
  ball: { x: 400, y: 540, dx: 4, dy: -4, radius: 8, launched: false },
  blocks: [],
  explosions: [],
  lives: 3,
  score: 0,
  highScore: 0,
  gameEnded: false,
  won: false,
  pendingVictory: false,
  muted: false,
  started: false,
  level: 1,
  awaitingNextLevel: false,
};

const LEVELS = [
  { rows: 6, ballSpeed: 4 },
  { rows: 7, ballSpeed: 5 },
  { rows: 8, ballSpeed: 6 },
];

const MUTE_BUTTON = { x: 10, y: 30, width: 110, height: 20 };

const BLOCK_COLS = 10;
const BLOCK_CELL_WIDTH = canvas.width / BLOCK_COLS;
const BLOCK_CELL_HEIGHT = 28;
const BLOCK_WIDTH = 72;
const BLOCK_HEIGHT = 24;
const BLOCK_TOP_OFFSET = 50;
const BLOCK_ROW_COLORS = [ 'red', 'yellow', 'green', 'cyan', 'magenta', 'hotpink' ];

function generateBlocks( rows ) {
  const blocks = [];
  for ( let row = 0; row < rows; row++ ) {
    for ( let col = 0; col < BLOCK_COLS; col++ ) {
      blocks.push( {
        x: col * BLOCK_CELL_WIDTH + ( BLOCK_CELL_WIDTH - BLOCK_WIDTH ) / 2,
        y: BLOCK_TOP_OFFSET + row * BLOCK_CELL_HEIGHT,
        width: BLOCK_WIDTH,
        height: BLOCK_HEIGHT,
        color: BLOCK_ROW_COLORS[ row % BLOCK_ROW_COLORS.length ],
        alive: true,
      } );
    }
  }
  return blocks;
}

state.blocks = generateBlocks( LEVELS[ state.level - 1 ].rows );

const HIGH_SCORE_KEY = 'arkanoid:highScore:v1';

function loadHighScore() {
  try {
    const stored = localStorage.getItem( HIGH_SCORE_KEY );
    return stored ? Number( stored ) : 0;
  } catch ( e ) {
    return 0;
  }
}

function saveHighScore( value ) {
  try {
    localStorage.setItem( HIGH_SCORE_KEY, String( value ) );
  } catch ( e ) {
    // localStorage no disponible; el high score no persiste esta sesión
  }
}

state.highScore = loadHighScore();

const MUTED_KEY = 'arkanoid:muted:v1';

function loadMutedPreference() {
  try {
    return localStorage.getItem( MUTED_KEY ) === 'true';
  } catch ( e ) {
    return false;
  }
}

function saveMutedPreference( value ) {
  try {
    localStorage.setItem( MUTED_KEY, String( value ) );
  } catch ( e ) {
    // localStorage no disponible; la preferencia de mute no persiste esta sesión
  }
}

state.muted = loadMutedPreference();

function playSound( src ) {
  if ( state.muted ) return;

  const audio = new Audio( src );
  audio.volume = 1.0;
  audio.play().catch( () => {} );
}

const PADDLE_SPEED = 6;

const keys = { ArrowLeft: false, ArrowRight: false };

window.addEventListener( 'keydown', ( e ) => {
  if ( e.key in keys ) keys[ e.key ] = true;
} );

window.addEventListener( 'keyup', ( e ) => {
  if ( e.key in keys ) keys[ e.key ] = false;
} );

canvas.addEventListener( 'mousemove', ( e ) => {
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  state.paddle.x = mouseX - state.paddle.width / 2;
  clampPaddle();
} );

canvas.addEventListener( 'click', ( e ) => {
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;

  if (
    clickX >= MUTE_BUTTON.x &&
    clickX <= MUTE_BUTTON.x + MUTE_BUTTON.width &&
    clickY >= MUTE_BUTTON.y &&
    clickY <= MUTE_BUTTON.y + MUTE_BUTTON.height
  ) {
    state.muted = !state.muted;
    saveMutedPreference( state.muted );
  }
} );

function clampPaddle() {
  const paddle = state.paddle;
  if ( paddle.x < 0 ) paddle.x = 0;
  if ( paddle.x + paddle.width > canvas.width ) paddle.x = canvas.width - paddle.width;
}

function updatePaddle() {
  if ( keys.ArrowLeft ) state.paddle.x -= PADDLE_SPEED;
  if ( keys.ArrowRight ) state.paddle.x += PADDLE_SPEED;
  clampPaddle();
}

const BALL_GAP_ABOVE_PADDLE = 30;
const LAUNCH_DELAY = 1000;

function attachBallToPaddle() {
  const ball = state.ball;
  const paddle = state.paddle;
  ball.x = paddle.x + paddle.width / 2;
  ball.y = paddle.y - BALL_GAP_ABOVE_PADDLE - ball.radius;
  ball.dx = 0;
  ball.dy = 0;
}

function launchBall() {
  const ball = state.ball;
  const ballSpeed = LEVELS[ state.level - 1 ].ballSpeed;
  ball.launched = true;
  ball.dx = ballSpeed;
  ball.dy = ballSpeed;
}

function updateBall() {
  const ball = state.ball;

  if ( !ball.launched ) {
    attachBallToPaddle();
    return;
  }

  ball.x += ball.dx;
  ball.y += ball.dy;

  if ( ball.x - ball.radius < 0 ) {
    ball.x = ball.radius;
    ball.dx = -ball.dx;
    playSound( 'assets/sounds/ball-bounce.mp3' );
  } else if ( ball.x + ball.radius > canvas.width ) {
    ball.x = canvas.width - ball.radius;
    ball.dx = -ball.dx;
    playSound( 'assets/sounds/ball-bounce.mp3' );
  }

  if ( ball.y - ball.radius < 0 ) {
    ball.y = ball.radius;
    ball.dy = -ball.dy;
    playSound( 'assets/sounds/ball-bounce.mp3' );
  }

  const paddle = state.paddle;
  if (
    ball.dy > 0 &&
    ball.y + ball.radius >= paddle.y &&
    ball.y + ball.radius <= paddle.y + paddle.height &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.width
  ) {
    ball.y = paddle.y - ball.radius;
    ball.dy = -ball.dy;
    playSound( 'assets/sounds/ball-bounce.mp3' );
  }

  if ( ball.y - ball.radius > canvas.height ) {
    loseLife();
  }
}

function loseLife() {
  state.lives -= 1;
  state.ball.launched = false;
  attachBallToPaddle();

  if ( state.lives <= 0 ) {
    endGame( false );
    return;
  }

  setTimeout( launchBall, LAUNCH_DELAY );
}

function endGame( won ) {
  state.gameEnded = true;
  state.won = won;

  if ( state.score > state.highScore ) {
    state.highScore = state.score;
    saveHighScore( state.highScore );
  }

  showOverlay();
}

function showOverlay() {
  overlayMessage.textContent = state.won ? '¡Ganaste!' : 'Game Over';
  overlayScore.textContent = `Puntaje final: ${ state.score }`;
  overlay.hidden = false;
}

function showLevelCompleteOverlay() {
  state.pendingVictory = false;
  state.awaitingNextLevel = true;

  overlayMessage.textContent = `Nivel ${ state.level } completado`;
  overlayScore.textContent = `Puntaje: ${ state.score }`;
  restartButton.hidden = true;
  overlay.hidden = false;
}

function resetGame() {
  state.score = 0;
  state.lives = 3;
  state.level = 1;
  state.blocks = generateBlocks( LEVELS[ state.level - 1 ].rows );
  state.explosions = [];
  state.gameEnded = false;
  state.won = false;
  state.pendingVictory = false;

  state.ball.launched = false;
  attachBallToPaddle();
  setTimeout( launchBall, LAUNCH_DELAY );

  overlay.hidden = true;
}

restartButton.addEventListener( 'click', resetGame );

overlay.addEventListener( 'click', () => {
  if ( state.awaitingNextLevel ) {
    state.awaitingNextLevel = false;
    overlay.hidden = true;
    restartButton.hidden = false;

    state.level += 1;
    state.blocks = generateBlocks( LEVELS[ state.level - 1 ].rows );

    attachBallToPaddle();
    setTimeout( launchBall, LAUNCH_DELAY );
    return;
  }

  if ( state.started ) return;

  overlay.hidden = true;
  overlayScore.hidden = false;
  restartButton.hidden = false;
  state.started = true;

  attachBallToPaddle();
  setTimeout( launchBall, LAUNCH_DELAY );
} );

const BLOCK_SCORE = 10;

function circleRectIntersects( circle, rect ) {
  const closestX = Math.max( rect.x, Math.min( circle.x, rect.x + rect.width ) );
  const closestY = Math.max( rect.y, Math.min( circle.y, rect.y + rect.height ) );
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return ( dx * dx + dy * dy ) < ( circle.radius * circle.radius );
}

function updateBlocks() {
  const ball = state.ball;

  for ( const block of state.blocks ) {
    if ( !block.alive ) continue;
    if ( !circleRectIntersects( ball, block ) ) continue;

    block.alive = false;
    state.score += BLOCK_SCORE;

    state.explosions.push( {
      x: block.x,
      y: block.y,
      width: block.width,
      height: block.height,
      color: block.color,
      startTime: Date.now(),
    } );
    playSound( 'assets/sounds/break-sound.mp3' );

    const overlapLeft = ( ball.x + ball.radius ) - block.x;
    const overlapRight = ( block.x + block.width ) - ( ball.x - ball.radius );
    const overlapTop = ( ball.y + ball.radius ) - block.y;
    const overlapBottom = ( block.y + block.height ) - ( ball.y - ball.radius );

    const minOverlapX = Math.min( overlapLeft, overlapRight );
    const minOverlapY = Math.min( overlapTop, overlapBottom );

    if ( minOverlapX < minOverlapY ) {
      ball.dx = -ball.dx;
    } else {
      ball.dy = -ball.dy;
    }

    if ( state.blocks.every( ( b ) => !b.alive ) ) {
      state.pendingVictory = true;
    }

    break;
  }
}

function updateExplosions() {
  state.explosions = state.explosions.filter(
    ( explosion ) => Date.now() - explosion.startTime < EXPLOSION_DURATION
  );
}

function drawBlocks() {
  for ( const block of state.blocks ) {
    if ( !block.alive ) continue;
    drawSprite( ctx, `block_${ block.color }`, block.x, block.y, block.width, block.height );
  }
}

function drawExplosions() {
  for ( const explosion of state.explosions ) {
    const elapsed = Date.now() - explosion.startTime;
    const frameIndex = Math.min(
      3,
      Math.floor( elapsed / ( EXPLOSION_DURATION / 4 ) )
    );
    const frame = EXPLOSION_FRAMES[ explosion.color ][ frameIndex ];
    drawFrame( ctx, frame, explosion.x, explosion.y, explosion.width, explosion.height );
  }
}

function drawHUD() {
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText( `Score: ${ state.score }`, 10, 10 );
  ctx.fillText( `Sonido: ${ state.muted ? 'OFF' : 'ON' }`, MUTE_BUTTON.x, MUTE_BUTTON.y );

  ctx.textAlign = 'center';
  ctx.fillText( `High Score: ${ state.highScore }`, canvas.width / 2, 10 );

  ctx.textAlign = 'right';
  ctx.fillText( `Nivel: ${ state.level }/${ LEVELS.length }`, canvas.width - 10, MUTE_BUTTON.y );

  drawLivesIcons();
}

const LIVES_ICON_SIZE = 16;
const LIVES_ICON_GAP = 6;

function drawLivesIcons() {
  const size = LIVES_ICON_SIZE;
  let x = canvas.width - 10 - size;
  const y = 8;

  for ( let i = 0; i < state.lives; i++ ) {
    drawSprite( ctx, 'ball', x, y, size, size );
    x -= size + LIVES_ICON_GAP;
  }
}

function draw() {
  ctx.clearRect( 0, 0, canvas.width, canvas.height );

  drawBlocks();
  drawExplosions();

  drawSprite( ctx, 'paddle', state.paddle.x, state.paddle.y, state.paddle.width, state.paddle.height );

  const ball = state.ball;
  drawSprite( ctx, 'ball', ball.x - ball.radius, ball.y - ball.radius, ball.radius * 2, ball.radius * 2 );

  drawHUD();
}

function loop() {
  if ( !state.gameEnded ) {
    updatePaddle();
    updateBall();
    updateBlocks();
    updateExplosions();

    if ( state.pendingVictory && state.explosions.length === 0 ) {
      if ( state.level === LEVELS.length ) {
        endGame( true );
      } else {
        showLevelCompleteOverlay();
      }
    }
  }
  draw();
  requestAnimationFrame( loop );
}

loadSpritesheet( () => {
  attachBallToPaddle();

  overlayMessage.textContent = 'Click para empezar';
  overlayScore.hidden = true;
  restartButton.hidden = true;
  overlay.hidden = false;

  loop();
} );
