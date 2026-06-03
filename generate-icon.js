import { Jimp } from 'jimp';
import pngToIco from 'png-to-ico';
import { writeFileSync } from 'fs';

const SIZE = 256;

async function createIcon() {
  // Create transparent canvas
  const image = new Jimp({ width: SIZE, height: SIZE, color: 0x00000000 });

  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const padR = SIZE * 0.16;
  const toeR = SIZE * 0.095;
  const toeDist = SIZE * 0.2;

  const orange = 0xFF8C42FF;
  const bg = 0xFFFBF7FF;

  // Draw a filled circle helper
  function drawCircle(img, centerX, centerY, radius, color) {
    for (let y = Math.max(0, Math.floor(centerY - radius)); y < Math.min(SIZE, Math.ceil(centerY + radius)); y++) {
      for (let x = Math.max(0, Math.floor(centerX - radius)); x < Math.min(SIZE, Math.ceil(centerX + radius)); x++) {
        const dx = x - centerX, dy = y - centerY;
        if (dx * dx + dy * dy <= radius * radius) {
          img.setPixelColor(color, x, y);
        }
      }
    }
  }

  // Background rounded square
  drawCircle(image, cx, cy, SIZE * 0.47, bg);

  // Main paw pad (center-bottom)
  drawCircle(image, cx, cy + toeDist * 0.5, padR, orange);

  // Three toes on each side
  const toePositions = [
    // Left column
    [cx - toeDist * 0.7, cy - toeDist * 0.5],
    [cx - toeDist * 0.5, cy - toeDist * 0.9],
    // Right column
    [cx + toeDist * 0.7, cy - toeDist * 0.5],
    [cx + toeDist * 0.5, cy - toeDist * 0.9],
    // Center top
    [cx, cy - toeDist * 0.85],
  ];

  for (const [tx, ty] of toePositions) {
    drawCircle(image, tx, ty, toeR, orange);
  }

  // Save PNG
  const pngBuffer = await image.getBuffer('image/png');
  writeFileSync('app-icon.png', pngBuffer);
  console.log('PNG saved (256x256)');

  // Convert PNG to ICO
  const icoBuffer = await pngToIco([pngBuffer]);
  writeFileSync('public/app-icon.ico', icoBuffer);
  console.log('ICO saved to public/app-icon.ico');
}

createIcon().catch(err => { console.error(err); process.exit(1); });
