// Loop principal, física, estado y renderizado.

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // --- Estado global ---
  const STATE = {
    MENU: 'menu',
    READY: 'ready',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_TRANSITION: 'level_transition',
    GAME_OVER: 'gameover',
    VICTORY: 'victory'
  };

  const game = {
    state: STATE.MENU,
    level: 0,        // índice 0-based
    lives: 3,
    score: 0,
    bricks: [],
    balls: [],
    powerups: [],
    particles: [],
    paddle: null,
    bg: { offset1: 0, offset2: 0 },
    stickyBall: true,    // ball pegada al paddle al inicio
    powerTimers: {       // tiempo restante de power-ups activos
      wide: 0,
      slow: 0,
      sticky: 0
    },
    banner: { active: false, until: 0 }
  };

  // --- Input ---
  const keys = {};
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
    handleKey(e);
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  // Mouse opcional
  let mouseX = null;
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * W;
  });
  canvas.addEventListener('mouseleave', () => { mouseX = null; });
  canvas.addEventListener('click', () => {
    if (game.state === STATE.READY) launchBall();
  });

  function handleKey(e) {
    const k = e.key.toLowerCase();

    if (k === 'm') {
      const m = Audio.toggleMute();
      console.log('Audio', m ? 'muted' : 'unmuted');
      return;
    }

    if (game.state === STATE.MENU) {
      if (e.key === ' ') startNewGame();
    } else if (game.state === STATE.READY) {
      if (e.key === ' ') launchBall();
      if (k === 'p') pause();
    } else if (game.state === STATE.PLAYING) {
      if (k === 'p') pause();
    } else if (game.state === STATE.PAUSED) {
      if (k === 'p') resume();
    } else if (game.state === STATE.GAME_OVER || game.state === STATE.VICTORY) {
      if (e.key === ' ') startNewGame();
    }
  }

  // --- Setup ---
  function startNewGame() {
    Audio.ensureRunning();
    game.level = 0;
    game.lives = 3;
    game.score = 0;
    game.powerups = [];
    game.particles = [];
    resetPowerTimers();
    loadLevel(0);
    setState(STATE.LEVEL_TRANSITION);
    hideAllOverlays();
    showHUD();
    showBanner();
  }

  function loadLevel(idx) {
    game.level = idx;
    game.bricks = Levels.build(idx);
    game.paddle = makePaddle();
    game.balls = [makeBall(game.paddle)];
    game.stickyBall = true;
    game.powerups = [];
    resetPowerTimers();
    updateHUD();
  }

  function resetPowerTimers() {
    game.powerTimers.wide = 0;
    game.powerTimers.slow = 0;
    game.powerTimers.sticky = 0;
  }

  function makePaddle() {
    return {
      w: 100,
      h: 16,
      x: W / 2 - 50,
      y: H - 50,
      vx: 0,
      speed: 8
    };
  }

  function makeBall(paddle) {
    return {
      x: paddle ? paddle.x + paddle.w / 2 : W / 2,
      y: paddle ? paddle.y - 12 : H / 2,
      vx: 0,
      vy: 0,
      r: 9,
      baseSpeed: 6
    };
  }

  function launchBall() {
    Audio.sfxLaunch();
    game.stickyBall = false;
    for (const ball of game.balls) {
      if (ball.vx === 0 && ball.vy === 0) {
        const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 0.6;
        ball.vx = Math.cos(angle) * ball.baseSpeed;
        ball.vy = Math.sin(angle) * ball.baseSpeed;
      }
    }
    setState(STATE.PLAYING);
  }

  function pause() {
    if (game.state !== STATE.PLAYING && game.state !== STATE.READY) return;
    setState(STATE.PAUSED);
    document.getElementById('pause').classList.remove('hidden');
  }

  function resume() {
    if (game.state !== STATE.PAUSED) return;
    document.getElementById('pause').classList.add('hidden');
    setState(game.balls.length && game.balls.some(b => b.vx !== 0 || b.vy !== 0) ? STATE.PLAYING : STATE.READY);
  }

  function setState(s) {
    game.state = s;
  }

  // --- HUD / Overlays ---
  function hideAllOverlays() {
    ['menu', 'pause', 'gameover', 'victory', 'level-banner'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }
  function showHUD() {
    document.getElementById('hud').classList.remove('hidden');
  }
  function hideHUD() {
    document.getElementById('hud').classList.add('hidden');
  }
  function updateHUD() {
    document.getElementById('score').textContent = String(game.score).padStart(6, '0');
    document.getElementById('level').textContent = String(game.level + 1).padStart(2, '0');
    const lives = document.getElementById('lives');
    lives.innerHTML = '';
    for (let i = 0; i < game.lives; i++) {
      const bar = document.createElement('div');
      bar.className = 'life-bar';
      lives.appendChild(bar);
    }
  }
  function showBanner() {
    const banner = document.getElementById('level-banner');
    const names = Levels.names[game.level + 1] || { title: `SECTOR ${game.level + 1}`, subtitle: '' };
    document.getElementById('banner-title').textContent = names.title;
    document.getElementById('banner-subtitle').textContent = names.subtitle;
    banner.classList.remove('hidden');
    // Reinicia animación CSS
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';
    game.banner.active = true;
    game.banner.until = performance.now() + 2500;
    // Música de nivel
    const mus = Levels.music[game.level + 1] || 'brinstar';
    Audio.playMusic(mus);
  }

  // --- Power-ups ---
  const POWERUP_TYPES = ['E', 'W', 'M', 'S', 'I'];
  function spawnPowerUp(x, y) {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    game.powerups.push({
      x, y, w: 24, h: 24,
      vy: 2,
      type
    });
  }

  function applyPowerUp(type) {
    Audio.sfxPowerUp();
    switch (type) {
      case 'E':
        game.lives = Math.min(game.lives + 1, 6);
        updateHUD();
        break;
      case 'W':
        game.paddle.w = 160;
        game.powerTimers.wide = 600; // ~10s a 60fps
        break;
      case 'M': {
        // Multi-ball: añade dos bolas más, respetando la velocidad actual
        // (clave para que el power-up Slow afecte también a las bolas nuevas).
        const existing = game.balls.find(b => b.vx !== 0 || b.vy !== 0) || game.balls[0];
        const currentSpeed = Math.hypot(existing.vx, existing.vy) || existing.baseSpeed;
        for (let i = 0; i < 2; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
          game.balls.push({
            x: existing.x,
            y: existing.y,
            vx: Math.cos(angle) * currentSpeed,
            vy: Math.sin(angle) * currentSpeed,
            r: existing.r,
            baseSpeed: existing.baseSpeed
          });
        }
        break;
      }
      case 'S':
        game.powerTimers.slow = 480;
        for (const b of game.balls) {
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > 0) {
            const ns = sp * 0.6;
            b.vx = (b.vx / sp) * ns;
            b.vy = (b.vy / sp) * ns;
          }
        }
        break;
      case 'I':
        game.powerTimers.sticky = 480;
        break;
    }
  }

  function decayPowerTimers() {
    if (game.powerTimers.wide > 0) {
      game.powerTimers.wide--;
      if (game.powerTimers.wide === 0) {
        game.paddle.w = 100;
      }
    }
    if (game.powerTimers.slow > 0) {
      game.powerTimers.slow--;
      if (game.powerTimers.slow === 0) {
        for (const b of game.balls) {
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > 0) {
            const ns = b.baseSpeed;
            b.vx = (b.vx / sp) * ns;
            b.vy = (b.vy / sp) * ns;
          }
        }
      }
    }
    if (game.powerTimers.sticky > 0) game.powerTimers.sticky--;
  }

  // --- Partículas ---
  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 4;
      game.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 30 + Math.random() * 20,
        color
      });
    }
  }

  function updateParticles() {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life--;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
  }

  function drawParticles() {
    for (const p of game.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / 40);
      ctx.fillRect(p.x | 0, p.y | 0, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // --- Loop / update ---
  let lastTime = 0;
  function loop(now) {
    const dt = Math.min(now - lastTime, 50);
    lastTime = now;

    update(dt / 16.67); // normalizar a "frames" de 60fps
    render();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    // Fondo siempre se mueve
    game.bg.offset1 = (game.bg.offset1 + 0.15 * dt) % H;
    game.bg.offset2 = (game.bg.offset2 + 0.4 * dt) % H;

    // Banner timing
    if (game.banner.active && performance.now() > game.banner.until) {
      game.banner.active = false;
      document.getElementById('level-banner').classList.add('hidden');
      setState(STATE.READY);
    }

    if (game.state !== STATE.PLAYING && game.state !== STATE.READY) {
      // Aún así actualiza partículas en algunos estados
      updateParticles();
      return;
    }

    updatePaddle(dt);
    updateBalls(dt);
    updatePowerUps(dt);
    updateBricks();
    updateParticles();
    decayPowerTimers();

    // ¿Nivel completo?
    const remaining = game.bricks.filter(b => !b.indestructible).length;
    if (remaining === 0 && game.bricks.length > 0) {
      nextLevel();
    }
  }

  function updatePaddle(dt) {
    const p = game.paddle;
    let dir = 0;
    if (keys['arrowleft'] || keys['a']) dir -= 1;
    if (keys['arrowright'] || keys['d']) dir += 1;

    if (mouseX !== null && dir === 0) {
      const targetX = mouseX - p.w / 2;
      p.x += (targetX - p.x) * 0.35 * dt;
    } else {
      p.x += dir * p.speed * dt;
    }

    p.x = Math.max(0, Math.min(W - p.w, p.x));
  }

  function updateBalls(dt) {
    for (let i = game.balls.length - 1; i >= 0; i--) {
      const b = game.balls[i];

      if (game.stickyBall && b.vx === 0 && b.vy === 0) {
        // Pegada al paddle
        b.x = game.paddle.x + game.paddle.w / 2;
        b.y = game.paddle.y - b.r - 2;
        continue;
      }

      // Subdivisión del movimiento para colisión más estable
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 4));
      const stepDt = dt / steps;
      for (let s = 0; s < steps; s++) {
        b.x += b.vx * stepDt;
        b.y += b.vy * stepDt;

        // Paredes
        if (b.x - b.r < 0) { b.x = b.r; b.vx = -b.vx; Audio.sfxBounce(); }
        if (b.x + b.r > W) { b.x = W - b.r; b.vx = -b.vx; Audio.sfxBounce(); }
        if (b.y - b.r < 0) { b.y = b.r; b.vy = -b.vy; Audio.sfxBounce(); }

        // Paddle
        const p = game.paddle;
        if (b.vy > 0 &&
            b.y + b.r >= p.y && b.y - b.r <= p.y + p.h &&
            b.x + b.r >= p.x && b.x - b.r <= p.x + p.w) {
          // Cálculo del rebote según punto de impacto
          const hit = (b.x - (p.x + p.w / 2)) / (p.w / 2);
          const angle = hit * (Math.PI / 3); // ±60°
          const speed = Math.hypot(b.vx, b.vy) || b.baseSpeed;
          b.vx = Math.sin(angle) * speed;
          b.vy = -Math.abs(Math.cos(angle) * speed);
          b.y = p.y - b.r - 0.1;
          Audio.sfxPaddleHit();

          // Sticky: pegar bola
          if (game.powerTimers.sticky > 0) {
            b.vx = 0; b.vy = 0;
            game.stickyBall = true;
          }
        }

        // Bricks
        for (const brick of game.bricks) {
          if (brick.hp <= 0) continue;
          if (b.x + b.r < brick.x || b.x - b.r > brick.x + brick.w ||
              b.y + b.r < brick.y || b.y - b.r > brick.y + brick.h) continue;

          // Resolver eje de colisión
          const prevX = b.x - b.vx * stepDt;
          const prevY = b.y - b.vy * stepDt;
          const overlapX = (prevX + b.r < brick.x) || (prevX - b.r > brick.x + brick.w);
          const overlapY = (prevY + b.r < brick.y) || (prevY - b.r > brick.y + brick.h);

          if (overlapY && !overlapX) {
            b.vy = -b.vy;
            b.y = b.vy > 0 ? brick.y + brick.h + b.r : brick.y - b.r;
          } else if (overlapX && !overlapY) {
            b.vx = -b.vx;
            b.x = b.vx > 0 ? brick.x + brick.w + b.r : brick.x - b.r;
          } else {
            // Esquina: invierte ambos
            b.vx = -b.vx;
            b.vy = -b.vy;
          }

          hitBrick(brick);
          break; // solo una colisión de brick por sub-step
        }
      }

      // Caída fuera
      if (b.y - b.r > H) {
        game.balls.splice(i, 1);
      }
    }

    // ¿Sin bolas?
    if (game.balls.length === 0) {
      loseLife();
    }
  }

  function hitBrick(brick) {
    if (brick.indestructible) {
      Audio.sfxBounce();
      brick.flashTimer = 8;
      return;
    }
    brick.hp--;
    brick.flashTimer = 8;
    if (brick.hp <= 0) {
      Audio.sfxBrickBreak();
      game.score += brick.points;
      spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, '#ff8844', 14);
      if (Math.random() < brick.dropChance) {
        spawnPowerUp(brick.x + brick.w / 2 - 12, brick.y + brick.h / 2 - 12);
      }
      updateHUD();
    } else {
      Audio.sfxBrickHit();
      spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, '#ffcc44', 5);
    }
  }

  function updatePowerUps(dt) {
    for (let i = game.powerups.length - 1; i >= 0; i--) {
      const pu = game.powerups[i];
      pu.y += pu.vy * dt;
      // Capturado por paddle?
      const p = game.paddle;
      if (pu.y + pu.h >= p.y && pu.y <= p.y + p.h &&
          pu.x + pu.w >= p.x && pu.x <= p.x + p.w) {
        applyPowerUp(pu.type);
        game.powerups.splice(i, 1);
        continue;
      }
      if (pu.y > H) game.powerups.splice(i, 1);
    }
  }

  function updateBricks() {
    for (const b of game.bricks) {
      if (b.flashTimer > 0) b.flashTimer--;
    }
  }

  function loseLife() {
    Audio.sfxLoseLife();
    game.lives--;
    updateHUD();
    if (game.lives <= 0) {
      gameOver();
      return;
    }
    // Reset ball
    game.balls = [makeBall(game.paddle)];
    game.stickyBall = true;
    setState(STATE.READY);
  }

  function gameOver() {
    setState(STATE.GAME_OVER);
    Audio.playMusic('gameover');
    document.getElementById('final-score').textContent = game.score;
    document.getElementById('gameover').classList.remove('hidden');
    hideHUD();
  }

  function nextLevel() {
    const next = game.level + 1;
    if (next >= Levels.count()) {
      victory();
      return;
    }
    // Bonus por nivel completo
    game.score += 500;
    loadLevel(next);
    setState(STATE.LEVEL_TRANSITION);
    showBanner();
  }

  function victory() {
    setState(STATE.VICTORY);
    Audio.playMusic('victory');
    document.getElementById('victory-score').textContent = game.score;
    document.getElementById('victory').classList.remove('hidden');
    hideHUD();
  }

  // --- Render ---
  function render() {
    // Fondo
    drawBackground();

    if (game.state === STATE.MENU) {
      drawMenuBackground();
      return;
    }

    drawBricks();
    drawPaddle();
    drawBalls();
    drawPowerUps();
    drawParticles();
    drawPowerHints();
  }

  function drawBackground() {
    ctx.fillStyle = '#050008';
    ctx.fillRect(0, 0, W, H);

    // Capa lejana (lenta)
    const sFar = Sprites.get('starsFar');
    ctx.drawImage(sFar, 0, game.bg.offset1 - H);
    ctx.drawImage(sFar, 0, game.bg.offset1);

    // Capa cercana (más rápida)
    const sNear = Sprites.get('starsNear');
    ctx.drawImage(sNear, 0, game.bg.offset2 - H);
    ctx.drawImage(sNear, 0, game.bg.offset2);

    // Tinte por sector
    const tints = {
      0: 'rgba(40, 0, 60, 0.25)',
      1: 'rgba(80, 0, 20, 0.25)',
      2: 'rgba(80, 30, 0, 0.30)',
      3: 'rgba(100, 0, 30, 0.35)',
      4: 'rgba(20, 0, 60, 0.40)'
    };
    if (game.state !== STATE.MENU) {
      ctx.fillStyle = tints[game.level] || tints[0];
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawMenuBackground() {
    // Decoración del menú: metroid grande latiendo
    const t = performance.now() / 1000;
    const scale = 4 + Math.sin(t * 2) * 0.3;
    const sprite = Sprites.get('metroidGreen');
    const w = sprite.width * scale;
    const h = sprite.height * scale;
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.drawImage(sprite, (W - w) / 2, (H - h) / 2 - 20, w, h);
    ctx.restore();
  }

  function drawBricks() {
    for (const b of game.bricks) {
      if (b.hp <= 0) continue;
      const sprite = Sprites.get(b.sprite);
      ctx.save();
      if (b.flashTimer > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.4;
        ctx.drawImage(sprite, b.x, b.y, b.w, b.h);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.drawImage(sprite, b.x, b.y, b.w, b.h);

      // Indicador de daño para multi-hit bricks
      if (!b.indestructible && b.maxHp > 1 && b.hp < b.maxHp) {
        const pct = b.hp / b.maxHp;
        ctx.fillStyle = 'rgba(0,0,0,' + (0.5 * (1 - pct)) + ')';
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }
      ctx.restore();
    }
  }

  function drawPaddle() {
    const p = game.paddle;
    if (!p) return;
    const spriteKey = p.w >= 150 ? 'paddleWide' : 'paddle';
    const sprite = Sprites.get(spriteKey);
    ctx.drawImage(sprite, p.x, p.y, p.w, p.h);
  }

  function drawBalls() {
    const sprite = Sprites.get('ball');
    for (const b of game.balls) {
      ctx.drawImage(sprite, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
  }

  function drawPowerUps() {
    for (const pu of game.powerups) {
      const sprite = Sprites.get('power' + pu.type);
      if (sprite) ctx.drawImage(sprite, pu.x, pu.y, pu.w, pu.h + 4);
    }
  }

  function drawPowerHints() {
    // Mostrar timers de power-ups activos en la esquina inferior izquierda
    const active = [];
    if (game.powerTimers.wide > 0)  active.push(['WIDE',   game.powerTimers.wide]);
    if (game.powerTimers.slow > 0)  active.push(['SLOW',   game.powerTimers.slow]);
    if (game.powerTimers.sticky > 0) active.push(['STICKY', game.powerTimers.sticky]);
    if (active.length === 0) return;
    ctx.save();
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#66ffff';
    ctx.textBaseline = 'bottom';
    let y = H - 8;
    for (const [name, t] of active.reverse()) {
      ctx.fillText(`${name} ${Math.ceil(t / 60)}s`, 10, y);
      y -= 14;
    }
    ctx.restore();
  }

  // --- Boot ---
  function boot() {
    Sprites.init();
    // No iniciamos AudioContext aquí; espera a la primera interacción del usuario.
    document.getElementById('menu').classList.remove('hidden');
    setState(STATE.MENU);
    requestAnimationFrame(loop);

    // Música del menú tras primera tecla. Si el usuario ya pulsó Space y arrancó
    // partida, NO sobrescribir con la música del menú (evita race entre handlers).
    const firstInteraction = () => {
      Audio.init();
      if (game.state === STATE.MENU) Audio.playMusic('menu');
      window.removeEventListener('keydown', firstInteraction);
      window.removeEventListener('click', firstInteraction);
    };
    window.addEventListener('keydown', firstInteraction);
    window.addEventListener('click', firstInteraction);
  }

  // Esperar a que el DOM y todos los scripts estén listos
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
