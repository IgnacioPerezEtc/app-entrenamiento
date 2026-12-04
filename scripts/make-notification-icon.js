const sharp = require('sharp');
const path = require('path');

const SIZE = 192;
const R = SIZE / 2;

const circleMask = Buffer.from(
  `<svg width="${SIZE}" height="${SIZE}"><circle cx="${R}" cy="${R}" r="${R}" fill="white"/></svg>`
);

async function main() {
  const ZOOM = 1.35;
  const SCALED = Math.round(SIZE * ZOOM);
  const OFFSET = Math.round((SCALED - SIZE) / 2);

  const withBlackCircle = await sharp(path.join(__dirname, '../assets/icon.png'))
    .resize(SCALED, SCALED, { fit: 'cover' })
    .extract({ left: OFFSET, top: OFFSET, width: SIZE, height: SIZE })
    .png()
    .toBuffer();

  await sharp(withBlackCircle)
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toFile(path.join(__dirname, '../assets/notification-icon.png'));

  console.log('Listo: assets/notification-icon.png actualizado.');
}

main().catch(console.error);
