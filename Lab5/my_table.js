class MyTable {
  constructor(onSelect, onDelete) {
    this.dialog = document.getElementById('tableDialog');
    this.body = document.getElementById('tableBody');
    this.selected = -1;
    this.onSelect = onSelect;
    document.getElementById('deleteShape').addEventListener('click', () => {
      if (this.selected !== -1) onDelete(this.selected);
    });
    document.getElementById('closeDialog').addEventListener('click', () => this.close());
    this.dialog.addEventListener('close', () => this.select(-1));
  }

  open() {
    if (!this.dialog.open) this.dialog.show();
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }

  select(index) {
    this.selected = index;
    Array.from(this.body.rows).forEach((row, i) =>
      row.classList.toggle('selected', i === index));
    this.onSelect(index);
  }

  update(objects) {
    this.body.replaceChildren();
    objects.forEach((shape, index) => {
      const row = this.body.insertRow();
      [shape.type, shape.x1, shape.y1, shape.x2, shape.y2].forEach(value => {
        row.insertCell().textContent = typeof value === 'number' ? Number(value.toFixed(2)) : value;
      });
      row.addEventListener('click', () => this.select(index));
      row.classList.toggle('selected', index === this.selected);
    });
  }
}