const { app, ipcMain, Menu } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { setup, windowFor } = require('../common');
const programs = [
  { name: 'Object2', port: 32162 },
  { name: 'Object3', port: 32163 }
];

let closing = false;
let busy = false;
let currentTask = null;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function request(program, action, data) {
  const url = `http://127.0.0.1:${program.port}/${action}`;
  const options = { signal: AbortSignal.timeout(2500) };
  if (data !== undefined) {
    options.method = 'POST';
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(text);
  }
  return text;
}

async function ready(program) {
  try {
    const answer = await request(program, 'ping');
    return answer === program.name;
  } catch {
    return false;
  }
}

async function start(program) {
  if (closing) throw new Error('Завершення роботи');
  if (await ready(program)) return;
  if (closing) throw new Error('Завершення роботи');

  const file = path.join(__dirname, '..', program.name, 'main.js');
  const child = spawn(process.execPath, [file], {
    stdio: 'ignore',
    windowsHide: true
  });
  let startError = null;
  child.on('error', error => { startError = error; });

  for (let i = 0; i < 80; i++) {
    if (closing) {
      child.kill();
      throw new Error('Завершення роботи');
    }
    if (startError) throw startError;
    if (await ready(program)) return;
    await sleep(150);
  }
  child.kill();
  throw new Error(program.name + ': не відповідає');
}

async function execute(params) {
  await start(programs[0]);
  await start(programs[1]);

  if (closing) throw new Error('Завершення роботи');
  await request(programs[0], 'run', params);
  if (closing) throw new Error('Завершення роботи');
  await request(programs[1], 'run', { n: params.n });

  return 'Готово! Матриця та детермінант відображені.';
}

if (!setup('Manager')) {
  app.quit();
} else {
  app.whenReady().then(async () => {
    const win = await windowFor(0, path.join(__dirname, 'index.html'));

    const menu = Menu.buildFromTemplate([
      {
        label: 'Робота',
        submenu: [
          {
            label: 'Виконати',
            click: () => win.webContents.send('open-dialog')
          },
          { label: 'Вихід', click: () => app.quit() }
        ]
      }
    ]);
    Menu.setApplicationMenu(menu);

    ipcMain.handle('execute', async (_, params) => {
      if (busy || closing) {
        throw new Error('Операція недоступна');
      }
      busy = true;
      currentTask = execute(params);
      try {
        return await currentTask;
      } finally {
        busy = false;
        currentTask = null;
      }
    });
  });

  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', async event => {
    if (closing) return;
    event.preventDefault();
    closing = true;

    if (currentTask) {
      await currentTask.catch(() => {});
    }

    for (const program of programs) {
      if (await ready(program)) {
        await request(program, 'quit').catch(() => {});
      }
    }
    app.quit();
  });
}