const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const shapes = Array(121).fill(null);
const limit = 121;
let count = 0;
let type = 'Крапка';
let start = null;
let preview = null;
let selected = -1;

const shapeTypes = {
  'Крапка': PointShape,
  'Лінія': LineShape,
  'Прямокутник': RectShape,
  'Еліпс': EllipseShape,
  'Лінія з кружечками': CircleLineShape,
  'Каркас куба': CubeShape
};

function createShape(x1, y1, x2, y2, shapeType = type) {
  const shape = new shapeTypes[shapeType](x1, y1, x2, y2);
  shape.type = shapeType;
  return shape;
}

function drawAll() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'black';
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  for (let i = 0; i < count; i++) shapes[i].Show();
  if (selected >= 0 && selected < count) {
    ctx.save();
    ctx.strokeStyle = 'red';
    ctx.lineWidth = 3;
    shapes[selected].Show(true);
    ctx.restore();
  }
  if (preview) {
    ctx.strokeStyle = 'blue';
    ctx.setLineDash([4, 3]);
    preview.Show(true);
    ctx.setLineDash([]);
  }
  document.getElementById('status').textContent =
    `Обрано: ${type} | Об’єктів: ${count}/${limit}`;
}

function mouse(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * canvas.width / r.width,
    y: (e.clientY - r.top) * canvas.height / r.height
  };
}

class MyEditor {
  static #instance;

  static getInstance() {
    if (!MyEditor.#instance) MyEditor.#instance = new MyEditor();
    return MyEditor.#instance;
  }

  constructor() {
    if (MyEditor.#instance) return MyEditor.#instance;
    this.table = new MyTable(index => {
      selected = index;
      drawAll();
    }, index => this.deleteShape(index));
    document.getElementById('openTable').addEventListener('click', () => this.table.open());
    document.getElementById('closeTable').addEventListener('click', () => this.table.close());
    document.getElementById('saveCSV').addEventListener('click', () => this.saveCSV());
    const input = document.getElementById('fileInput');
    document.getElementById('loadCSV').addEventListener('click', () => input.click());
    input.addEventListener('change', e => this.loadCSV(e));
    window.addEventListener('pagehide', () => this.table.close());
    canvas.addEventListener('pointerdown', this.pointerDown.bind(this));
    canvas.addEventListener('pointermove', this.pointerMove.bind(this));
    canvas.addEventListener('pointerup', this.pointerUp.bind(this));
    canvas.addEventListener('pointercancel', this.pointerCancel.bind(this));
    document.querySelectorAll('[data-shape]').forEach(button =>
      button.addEventListener('click', this.selectShape.bind(this)));
    document.getElementById('clear').addEventListener('click', this.clear.bind(this));
    document.getElementById('save').addEventListener('click', this.save.bind(this));
    document.getElementById('about').addEventListener('click', this.about.bind(this));
    document.querySelectorAll('details').forEach(menu =>
      menu.addEventListener('toggle', this.onNotify.bind(this)));
    document.querySelectorAll('[data-shape="Крапка"]').forEach(button =>
      button.classList.add('active'));
    drawAll();
  }

  pointerDown(e) {
    if (e.button !== 0 || start) return;
    if (count >= limit) {
      alert('Максимум 121 об’єкти!');
      return;
    }
    const p = mouse(e);
    start = p;
    preview = createShape(p.x, p.y, p.x, p.y);
    canvas.setPointerCapture(e.pointerId);
    drawAll();
  }

  pointerMove(e) {
    if (!start) return;
    const p = mouse(e);
    preview = createShape(start.x, start.y, p.x, p.y);
    drawAll();
  }

  pointerUp(e) {
    if (!start) return;
    const p = mouse(e);
    shapes[count++] = createShape(start.x, start.y, p.x, p.y);
    this.table.update(shapes.slice(0, count));
    start = null;
    preview = null;
    drawAll();
  }

  pointerCancel() {
    start = null;
    preview = null;
    drawAll();
  }

  selectShape(e) {
    type = e.currentTarget.dataset.shape;
    start = null;
    preview = null;
    document.querySelectorAll('[data-shape]').forEach(button =>
      button.classList.toggle('active', button.dataset.shape === type));
    document.querySelectorAll('details').forEach(menu => menu.open = false);
    drawAll();
  }

  onNotify(e) {
    const menu = e.currentTarget;
    if (menu.open && menu.querySelector('summary').textContent === 'Об’єкти') {
      document.querySelectorAll('.menu [data-shape]').forEach(button =>
        button.classList.toggle('active', button.dataset.shape === type));
    }
  }

  clear() {
    shapes.fill(null);
    count = 0;
    this.table.select(-1);
    this.table.update([]);
    start = null;
    preview = null;
    drawAll();
  }

  save() {
    const link = document.createElement('a');
    link.download = 'Lab5.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  deleteShape(index) {
    if (index < 0 || index >= count) return;
    shapes.splice(index, 1);
    shapes.push(null);
    count--;
    this.table.select(-1);
    this.table.update(shapes.slice(0, count));
    drawAll();
  }

  saveCSV() {
    const rows = shapes.slice(0, count).map(shape =>
      [shape.type, shape.x1, shape.y1, shape.x2, shape.y2].join(','));
    const blob = new Blob(['\uFEFF' + ['type,x1,y1,x2,y2', ...rows].join('\n')],
      { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Lab5.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async loadCSV(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const rows = (await file.text()).trim().split(/\r?\n/);
      if (rows.shift() !== 'type,x1,y1,x2,y2' || rows.length > limit)
        throw new Error('CSV');
      const loaded = rows.map(row => {
        const [name, ...values] = row.split(',');
        if (!Object.hasOwn(shapeTypes, name) || values.length !== 4 ||
            values.some(v => !v.trim() || !Number.isFinite(Number(v))))
          throw new Error('CSV');
        return createShape(...values.map(Number), name);
      });
      this.clear();
      loaded.forEach(shape => shapes[count++] = shape);
      this.table.update(shapes.slice(0, count));
      drawAll();
    } catch {
      alert('Некоректний CSV-файл!');
    } finally {
      e.target.value = '';
    }
  }

  about() {
    alert('Lab5 — графічний редактор. Варіант 21.');
  }
}

const editor = MyEditor.getInstance();
window.editor = editor;