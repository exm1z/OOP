const { clipboard } = require('electron');
const { worker } = require('../common');
const determinant = require('./determinant');
const path = require('node:path');

async function calculate({ n }) {
  const text = await clipboard.readText();
  const rows = text.trim().split(/\r?\n/);
  const matrix = rows.map(row => row.split('\t').map(Number));

  if (!Number.isInteger(n) || n < 1 || n > 15 || !text.trim() ||
      matrix.length !== n || matrix.some(row =>
        row.length !== n || row.some(value => !Number.isSafeInteger(value)))) {
    throw new Error('Некоректна матриця в буфері обміну');
  }
  return 'det = ' + determinant(matrix).toString();
}

worker('Object3', 32163, 2, path.join(__dirname, 'index.html'), calculate);