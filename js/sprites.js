// Sprites pixel-art dibujados programáticamente en canvas off-screen y cacheados.
// Cada sprite es una imagen renderizada una sola vez para mantener el rendimiento.

const Sprites = (() => {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Pinta una matriz de pixels (strings de colores o '.') escalada por `scale`.
  function paint(ctx, matrix, scale, ox = 0, oy = 0, palette = null) {
    for (let y = 0; y < matrix.length; y++) {
      const row = matrix[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = palette ? palette[ch] : ch;
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
  }

  // --- MORPH BALL (pelota) ---
  // Esfera amarilla/naranja brillante con reflejo
  function buildMorphBall(size = 16) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 1;

    // Sombra exterior
    const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r);
    glow.addColorStop(0, 'rgba(255, 200, 0, 0)');
    glow.addColorStop(1, 'rgba(255, 100, 0, 0.4)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Cuerpo principal
    const body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    body.addColorStop(0, '#ffee88');
    body.addColorStop(0.4, '#ffaa22');
    body.addColorStop(0.85, '#cc5500');
    body.addColorStop(1, '#661100');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Highlight superior
    ctx.fillStyle = 'rgba(255, 255, 200, 0.85)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.35, cy - r * 0.35, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Línea ecuatorial (detalle Morph Ball)
    ctx.strokeStyle = 'rgba(80, 20, 0, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.85, cy);
    ctx.lineTo(cx + r * 0.85, cy);
    ctx.stroke();

    return c;
  }

  // --- PADDLE (nave/cañón de Samus) ---
  // Estilo Power Suit cañón, naranja con detalles rojos y un núcleo verde de plasma
  function buildPaddle(width = 100, height = 16) {
    const c = makeCanvas(width, height);
    const ctx = c.getContext('2d');

    // Base metálica
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#ffaa44');
    grad.addColorStop(0.4, '#ff7700');
    grad.addColorStop(0.7, '#cc4400');
    grad.addColorStop(1, '#661100');
    ctx.fillStyle = grad;
    // Forma trapezoidal/redondeada
    const r = height / 2;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(width - r, 0);
    ctx.arc(width - r, r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(r, height);
    ctx.arc(r, r, r, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
    ctx.fill();

    // Detalle central (cañón de plasma)
    const cx = width / 2;
    const cannonW = 18;
    const cannonH = height - 4;
    ctx.fillStyle = '#330011';
    ctx.fillRect(cx - cannonW / 2, 2, cannonW, cannonH);

    // Núcleo verde brillante
    const core = ctx.createRadialGradient(cx, height / 2, 1, cx, height / 2, 6);
    core.addColorStop(0, '#ccffcc');
    core.addColorStop(0.4, '#44ff44');
    core.addColorStop(1, '#117711');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, height / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    // Highlights laterales (reflejos del visor)
    ctx.fillStyle = 'rgba(255, 255, 200, 0.35)';
    ctx.fillRect(8, 2, width - 16, 2);

    // Líneas verticales decorativas tipo armadura
    ctx.strokeStyle = 'rgba(40, 0, 0, 0.7)';
    ctx.lineWidth = 1;
    for (const x of [width * 0.25, width * 0.75]) {
      ctx.beginPath();
      ctx.moveTo(x, 3);
      ctx.lineTo(x, height - 3);
      ctx.stroke();
    }

    return c;
  }

  // --- METROID (bricks) ---
  // Cúpula semi-transparente con núcleo, 4 colmillos. Variantes por tipo.
  function buildMetroid(type, w = 64, h = 32) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    const palettes = {
      green:  { dome: 'rgba(120, 255, 120, 0.55)', rim: '#44ff44', nucleus: '#ff3344', fang: '#ffaa44' },
      red:    { dome: 'rgba(255, 100, 100, 0.55)', rim: '#ff4444', nucleus: '#ffee44', fang: '#ff8844' },
      gold:   { dome: 'rgba(255, 220, 100, 0.55)', rim: '#ffd700', nucleus: '#ff2266', fang: '#ffffff' },
      omega:  { dome: 'rgba(180, 60, 200, 0.55)', rim: '#cc44ff', nucleus: '#ffffff', fang: '#66ffff' }
    };
    const p = palettes[type] || palettes.green;

    const cx = w / 2;
    const cy = h * 0.55;

    // Cúpula
    ctx.fillStyle = p.dome;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Borde
    ctx.strokeStyle = p.rim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx - w * 0.12, cy - h * 0.18, w * 0.1, h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    // Núcleos internos (3-4 esferas)
    const nucleusCount = type === 'omega' ? 4 : 3;
    for (let i = 0; i < nucleusCount; i++) {
      const ang = (i / nucleusCount) * Math.PI * 2;
      const nx = cx + Math.cos(ang) * w * 0.13;
      const ny = cy + Math.sin(ang) * h * 0.12;
      const ng = ctx.createRadialGradient(nx, ny, 1, nx, ny, 4);
      ng.addColorStop(0, '#ffffff');
      ng.addColorStop(0.5, p.nucleus);
      ng.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Colmillos (4 abajo)
    ctx.fillStyle = p.fang;
    ctx.strokeStyle = '#220011';
    ctx.lineWidth = 1;
    const fangBaseY = cy + h * 0.32;
    const fangW = w * 0.08;
    const fangH = h * 0.28;
    for (let i = 0; i < 4; i++) {
      const fx = cx + (i - 1.5) * w * 0.16;
      ctx.beginPath();
      ctx.moveTo(fx - fangW / 2, fangBaseY);
      ctx.lineTo(fx + fangW / 2, fangBaseY);
      ctx.lineTo(fx, fangBaseY + fangH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    return c;
  }

  // --- BLOQUE DE ROCA INDESTRUCTIBLE ---
  function buildRock(w = 64, h = 32) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    // Base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#555566');
    grad.addColorStop(0.5, '#333344');
    grad.addColorStop(1, '#111122');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Patrón de grietas/textura
    ctx.fillStyle = 'rgba(20, 20, 30, 0.6)';
    for (let i = 0; i < 12; i++) {
      const x = Math.floor((i * 37) % w);
      const y = Math.floor((i * 53) % h);
      ctx.fillRect(x, y, 2, 2);
    }

    // Highlight superior
    ctx.fillStyle = 'rgba(180, 180, 200, 0.4)';
    ctx.fillRect(0, 0, w, 2);

    // Sombra inferior
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, h - 2, w, 2);

    // Borde
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    return c;
  }

  // --- POWER-UPS ---
  function buildPowerUp(type, size = 24) {
    const c = makeCanvas(size, size + 4);
    const ctx = c.getContext('2d');

    const styles = {
      E: { bg: '#22ff44', glow: '#88ff88', label: 'E' },  // Energy Tank
      W: { bg: '#ff8844', glow: '#ffcc88', label: 'W' },  // Wide paddle
      M: { bg: '#ff2244', glow: '#ff8888', label: 'M' },  // Missile (multi-ball)
      S: { bg: '#66ffff', glow: '#aaffff', label: 'S' },  // Slow ball
      I: { bg: '#ffff44', glow: '#ffff88', label: 'I' }   // Ice beam (sticky)
    };
    const s = styles[type] || styles.E;

    // Glow
    const glow = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size);
    glow.addColorStop(0, s.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Cuerpo octogonal
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.35;
    ctx.fillStyle = s.bg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Letra
    ctx.fillStyle = '#000';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.label, cx, cy + 1);

    return c;
  }

  // --- ESTRELLAS DE FONDO ---
  // Genera campos de estrellas para parallax
  function buildStarfield(w, h, density = 80, color = '#ffffff') {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    // Semilla determinista para que se vea consistente
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let i = 0; i < density; i++) {
      const x = Math.floor(rnd() * w);
      const y = Math.floor(rnd() * h);
      const brightness = rnd();
      const size = brightness > 0.85 ? 2 : 1;
      ctx.fillStyle = brightness > 0.6 ? color : `rgba(255,255,255,${0.3 + brightness * 0.5})`;
      ctx.fillRect(x, y, size, size);
    }
    return c;
  }

  // --- INIT: precachear todos los sprites ---
  function init() {
    cache.ball = buildMorphBall(18);
    cache.paddle = buildPaddle(100, 16);
    cache.paddleWide = buildPaddle(160, 16);
    cache.metroidGreen = buildMetroid('green');
    cache.metroidRed = buildMetroid('red');
    cache.metroidGold = buildMetroid('gold');
    cache.metroidOmega = buildMetroid('omega');
    cache.rock = buildRock();
    cache.powerE = buildPowerUp('E');
    cache.powerW = buildPowerUp('W');
    cache.powerM = buildPowerUp('M');
    cache.powerS = buildPowerUp('S');
    cache.powerI = buildPowerUp('I');
    cache.starsFar = buildStarfield(800, 600, 50);
    cache.starsNear = buildStarfield(800, 600, 30);
  }

  function get(key) {
    return cache[key];
  }

  return { init, get, buildMetroid, buildPaddle, buildMorphBall };
})();
