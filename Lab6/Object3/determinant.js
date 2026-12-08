function determinant(matrix) {
  const a = matrix.map(row => row.map(value => BigInt(value)));
  const n = a.length;
  let sign = 1n;
  let previous = 1n;

  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0n) {
      let row = k + 1;
      while (row < n && a[row][k] === 0n) {
        row++;
      }
      if (row === n) return 0n;

      const temp = a[k];
      a[k] = a[row];
      a[row] = temp;
      sign = -sign;
    }

    const pivot = a[k][k];

    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) {
        a[i][j] = (a[i][j] * pivot - a[i][k] * a[k][j]) / previous;
      }
      a[i][k] = 0n;
    }
    previous = pivot;
  }

  return sign * a[n - 1][n - 1];
}

module.exports = determinant;