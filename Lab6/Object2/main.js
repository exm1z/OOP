const { clipboard } = require('electron');
const { worker } = require('../common');
const path = require('node:path');

async function generateMatrix({ n, min, max }) {
  if (!Number.isInteger(n) || n < 1 || n > 15 ||
      !Number.isSafeInteger(min) || !Number.isSafeInteger(max) ||
      min < -1000000 || max > 1000000 || min > max) {
    throw new Error('Некоректні параметри');
  }

  const matrix = [];

  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      const value = min + Math.floor(Math.random() * (max - min + 1));
      row.push(value);
    }
    matrix.push(row);
  }

  const text = matrix.map(row => row.join('\t')).join('\n');
  await clipboard.writeText(text);
  return text;
}

worker('Object2', 32162, 1, path.join(__dirname, 'index.html'), generateMatrix);