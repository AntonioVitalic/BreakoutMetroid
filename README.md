# Breakout Metroid

Un Breakout clásico con temática Metroid, jugable en cualquier navegador moderno.

**Jugar ahora**: [breakout-metroid.vercel.app](https://breakout-metroid.vercel.app/)

## Cómo jugar

Abre `index.html` directamente en el navegador, o sirve la carpeta con un servidor estático:

```bash
# con python
python -m http.server 8000
# o con node
npx serve .
```

Luego visita `http://localhost:8000`.

## Controles

| Tecla | Acción |
|---|---|
| `←` / `→` (o `A` / `D`) | Mover paddle |
| Mouse | Mover paddle (alternativa) |
| `Espacio` | Iniciar / lanzar Morph Ball |
| `P` | Pausa |
| `M` | Mute |

## Mecánicas

- **5 sectores temáticos**: Brinstar, Kraid's Lair, Norfair, Ridley's Den, Tourian.
- **4 tipos de Metroid** como bricks: verde (1 hp), rojo (2 hp), dorado (3 hp) y omega/queen (4 hp).
- **Bloques de roca** indestructibles que rebotan la Morph Ball.
- **Power-ups** que sueltan los Metroids al ser destruidos:
  - `E` Energy Tank — vida extra
  - `W` Wide — paddle ancho temporal
  - `M` Missile — multi-ball (×3)
  - `S` Slow — ralentiza la bola
  - `I` Ice Beam — la bola se pega al paddle

## Tecnología

- HTML5 Canvas para renderizado
- Sprites pixel-art generados programáticamente
- Música chiptune original (NES-style) sintetizada con Web Audio API
- Sin dependencias externas (salvo la fuente *Press Start 2P* vía Google Fonts)

## Estructura

```
.
├── index.html
├── css/style.css
└── js/
    ├── sprites.js   # dibujo de sprites pixel-art
    ├── audio.js     # motor de audio chiptune
    ├── levels.js    # definición de niveles
    └── game.js      # loop principal y lógica
```
