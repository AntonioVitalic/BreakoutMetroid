// Definición de niveles. Cada nivel es una grilla de strings.
// Caracteres:
//   .  vacío
//   G  metroid verde   (1 hp, 10 pts)
//   R  metroid rojo    (2 hp, 25 pts)
//   Y  metroid dorado  (3 hp, 50 pts)
//   O  omega/queen     (4 hp, 100 pts)
//   #  bloque de roca indestructible (decoración / obstáculo)

const Levels = {
  brickWidth: 64,
  brickHeight: 28,
  brickPaddingX: 4,
  brickPaddingY: 6,
  marginX: 24,
  marginY: 70,
  music: {
    1: 'brinstar',
    2: 'brinstar',
    3: 'norfair',
    4: 'norfair',
    5: 'norfair'
  },
  names: {
    1: { title: 'SECTOR 1', subtitle: 'BRINSTAR' },
    2: { title: 'SECTOR 2', subtitle: 'KRAID\'S LAIR' },
    3: { title: 'SECTOR 3', subtitle: 'NORFAIR' },
    4: { title: 'SECTOR 4', subtitle: 'RIDLEY\'S DEN' },
    5: { title: 'SECTOR 5', subtitle: 'TOURIAN' }
  },
  layouts: [
    // Nivel 1 — Brinstar: introducción con metroids verdes en formación clásica
    [
      '............',
      '..GGGGGGGG..',
      '..GGGGGGGG..',
      '..GGGGGGGG..',
      '............',
      '............',
    ],
    // Nivel 2 — Kraid's Lair: añade rojos y bloques de roca
    [
      '............',
      '..RRRRRRRR..',
      '.GGGGGGGGGG.',
      '.G##GGGG##G.',
      '..GGGGGGGG..',
      '............',
    ],
    // Nivel 3 — Norfair: pirámide invertida con dorados
    [
      '.YYYYYYYYYY.',
      '..RRRRRRRR..',
      '...GGGGGG...',
      '....GGGG....',
      '.....GG.....',
      '............',
    ],
    // Nivel 4 — Ridley's Den: fortaleza con omegas y rocas
    [
      '.##YYYYYY##.',
      '.YRRRRRRRRY.',
      '.YR##GG##RY.',
      '.YRGGGGGGRY.',
      '.YRRRRRRRRY.',
      '.##YYYYYY##.',
    ],
    // Nivel 5 — Tourian: tablero final lleno de omegas
    [
      '.OOOOOOOOOO.',
      '.OYYYYYYYYO.',
      '.OY##RR##YO.',
      '.OYR####RYO.',
      '.OYRRRRRRYO.',
      '.OYYYYYYYYO.',
    ]
  ],

  brickProps: {
    G: { hp: 1, points: 10, sprite: 'metroidGreen', dropChance: 0.10 },
    R: { hp: 2, points: 25, sprite: 'metroidRed',   dropChance: 0.18 },
    Y: { hp: 3, points: 50, sprite: 'metroidGold',  dropChance: 0.28 },
    O: { hp: 4, points: 100,sprite: 'metroidOmega', dropChance: 0.40 },
    '#': { hp: Infinity, points: 0, sprite: 'rock', dropChance: 0, indestructible: true }
  },

  // Construye bricks a partir del layout. Devuelve array de objetos brick.
  build(levelIndex) {
    const layout = this.layouts[levelIndex] || this.layouts[this.layouts.length - 1];
    const bricks = [];
    const cellW = this.brickWidth + this.brickPaddingX;
    const cellH = this.brickHeight + this.brickPaddingY;

    for (let row = 0; row < layout.length; row++) {
      const line = layout[row];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        if (ch === '.' || ch === ' ') continue;
        const props = this.brickProps[ch];
        if (!props) continue;
        bricks.push({
          x: this.marginX + col * cellW,
          y: this.marginY + row * cellH,
          w: this.brickWidth,
          h: this.brickHeight,
          hp: props.hp,
          maxHp: props.hp,
          points: props.points,
          sprite: props.sprite,
          dropChance: props.dropChance,
          indestructible: !!props.indestructible,
          flashTimer: 0
        });
      }
    }
    return bricks;
  },

  count() {
    return this.layouts.length;
  }
};
