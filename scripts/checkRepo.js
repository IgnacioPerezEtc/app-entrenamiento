const https = require('https');
const fs = require('fs');

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'node' } }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: d.slice(0, 100) }));
    }).on('error', reject);
  });
}

async function main() {
  // El ID que nos devuelve la API para "barbell bench front squat" es 0024
  const id = '0024';
  const urls = [
    `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${id}/images/0.gif`,
    `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${id}/images/0.jpg`,
    `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${id}/images/0.png`,
  ];

  for (const url of urls) {
    const { status, headers, body } = await get(url);
    console.log(`${status} | ${headers['content-type']} | ${url.split('/').pop()} → ${body.slice(0, 40)}`);
  }
}

main().catch(console.error);
