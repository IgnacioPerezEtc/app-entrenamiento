const https = require('https');
const fs = require('fs');
const path = require('path');

const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

const EXERCISES = [
  // --- Existentes (se saltean si el archivo ya existe) ---
  { id: 'd1_e1', search: 'chest fly' },
  { id: 'd1_e2', search: 'barbell bench press' },
  { id: 'd1_e3', search: 'dumbbell fly' },
  { id: 'd1_e4', search: 'arnold press' },
  { id: 'd1_e5', search: 'dumbbell lateral raise' },
  { id: 'd1_e6', search: 'reverse fly' },
  { id: 'd2_e1', search: 'leg press' },
  { id: 'd2_e2', search: 'leg curl' },
  { id: 'd2_e3', search: 'leg extension' },
  { id: 'd2_e4', search: 'hip abductor' },
  { id: 'd2_e5', search: 'barbell squat' },
  { id: 'd2_e6', search: 'deadlift' },
  { id: 'd2_e7', search: 'hip thrust' },
  { id: 'd3_e1', search: 'seated cable row' },
  { id: 'd3_e2', search: 'lat pulldown' },
  { id: 'd3_e3', search: 'barbell shrug' },
  { id: 'd3_e4', search: 'bicep curl' },
  { id: 'd3_e5', search: 'ez curl' },
  { id: 'd3_e6', search: 'barbell curl' },
  { id: 'd3_e7', search: 'cable pushdown' },
  { id: 'd3_e8', search: 'concentration curl' },
  { id: 'd4_e3', search: 'pullover' },
  { id: 'd4_e5', search: 'hammer curl' },
  { id: 'd5_e2', search: 'incline bench press' },
  { id: 'd5_e6', search: 'overhead tricep extension' },
  { id: 'd6_e5', search: 'seated leg curl' },
  { id: 'd6_e6', search: 'calf raise' },

  // --- Pecho ---
  { id: 'decline_bench',   search: 'decline bench press' },
  { id: 'cable_crossover', search: 'cable crossover' },
  { id: 'chest_dip',       search: 'chest dip' },

  // --- Hombros ---
  { id: 'military_press',  search: 'overhead press barbell' },
  { id: 'front_raise',     search: 'dumbbell front raise' },
  { id: 'face_pull',       search: 'face pull' },
  { id: 'upright_row',     search: 'upright row' },

  // --- Espalda ---
  { id: 'barbell_row',     search: 'bent over barbell row' },
  { id: 'dumbbell_row',    search: 'dumbbell row' },
  { id: 'pull_up',         search: 'pull up' },
  { id: 't_bar_row',       search: 't bar row' },
  { id: 'neutral_lat',     search: 'lat pulldown neutral grip' },

  // --- Bíceps ---
  { id: 'cable_curl',      search: 'cable bicep curl' },
  { id: 'preacher_curl',   search: 'preacher curl' },
  { id: 'reverse_curl',    search: 'reverse curl barbell' },

  // --- Tríceps ---
  { id: 'skull_crusher',   search: 'skull crusher' },
  { id: 'close_grip',      search: 'close grip bench press' },
  { id: 'tricep_dip',      search: 'tricep dip' },
  { id: 'tricep_kickback', search: 'tricep kickback' },

  // --- Piernas ---
  { id: 'romanian_dl',     search: 'romanian deadlift' },
  { id: 'bulgarian_squat', search: 'bulgarian split squat' },
  { id: 'lunge',           search: 'dumbbell lunge' },
  { id: 'hack_squat',      search: 'hack squat' },
  { id: 'step_up',         search: 'step up' },
  { id: 'adductor',        search: 'hip adductor machine' },
  { id: 'seated_calf',     search: 'seated calf raise' },
  { id: 'sumo_deadlift',   search: 'sumo deadlift' },

  // --- Glúteos ---
  { id: 'cable_kickback',  search: 'cable glute kickback' },
  { id: 'glute_bridge',    search: 'glute bridge' },

  // --- Abdomen ---
  { id: 'crunch',          search: 'crunch' },
  { id: 'plank',           search: 'plank' },
  { id: 'cable_crunch',    search: 'cable crunch' },
  { id: 'leg_raise',       search: 'hanging leg raise' },
];

const outputDir = path.join(__dirname, '..', 'assets', 'exercises');
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'node' } }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, data: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Parsea dimensiones de JPEG sin dependencias externas
function jpegDimensions(buf) {
  let i = 2; // salteamos FFD8
  while (i < buf.length - 8) {
    if (buf[i] !== 0xFF) break;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    // SOF markers: C0-C3, C5-C7, C9-CB, CD-CF
    if ((marker >= 0xC0 && marker <= 0xCF) && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

function bestMatch(db, search) {
  const words = search.toLowerCase().split(' ');
  let best = null, bestScore = 0;
  for (const ex of db) {
    const name = ex.name.toLowerCase();
    const score = words.filter(w => name.includes(w)).length;
    if (score > bestScore) { bestScore = score; best = ex; }
  }
  return bestScore > 0 ? best : null;
}

// Descarga todas las imágenes del ejercicio y devuelve la más landscape
async function bestLandscapeImage(images) {
  let best = null, bestRatio = 0;
  for (const imgPath of images) {
    const { status, data } = await get(`${BASE}/${imgPath}`);
    if (status !== 200) continue;
    const dims = jpegDimensions(data);
    const ratio = dims ? dims.w / dims.h : 0;
    if (ratio > bestRatio) { bestRatio = ratio; best = data; }
    await sleep(80);
  }
  return best;
}

async function main() {
  process.stdout.write('Descargando exercises.json... ');
  const { status, data } = await get(
    'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
  );
  if (status !== 200) { console.log('ERROR'); return; }
  const db = JSON.parse(data.toString());
  console.log(`${db.length} ejercicios cargados\n`);

  let ok = 0, skipped = 0;
  for (const ex of EXERCISES) {
    const dest = path.join(outputDir, `${ex.id}.jpg`);
    process.stdout.write(`[${ex.id}] ${ex.search}... `);
    if (fs.existsSync(dest)) { console.log('ya existe'); skipped++; ok++; continue; }

    const match = bestMatch(db, ex.search);
    if (!match || !match.images?.length) { console.log('✗ no encontrado'); continue; }

    const img = await bestLandscapeImage(match.images);
    if (!img) { console.log(`✗ sin imagen (${match.name})`); continue; }

    fs.writeFileSync(dest, img);
    console.log(`✓ (${match.name})`);
    ok++;
  }

  console.log(`\nListo: ${ok}/${EXERCISES.length} (${skipped} ya existían)`);
}

main().catch(console.error);
