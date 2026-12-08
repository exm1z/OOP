const { app, BrowserWindow, screen } = require('electron');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');

function setup(name) {
  const dir = path.join(app.getPath('appData'), 'OOP-Lab6-' + name);
  fs.mkdirSync(dir, { recursive: true });
  app.setPath('userData', dir);
  return app.requestSingleInstanceLock();
}

async function windowFor(index, file) {
  const area = screen.getPrimaryDisplay().workArea;
  const width = Math.floor(area.width / 3);

  const win = new BrowserWindow({
    x: area.x + index * width,
    y: area.y,
    width: width,
    height: Math.min(620, area.height),
    title: ['Lab6', 'Object2', 'Object3'][index],
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  await win.loadFile(file);
  return win;
}

function showResult(win, text) {
  win.webContents.send('result', text);
  if (win.isMinimized()) {
    win.restore();
  }
  win.showInactive();
}

function worker(name, port, index, file, run) {
  if (!setup(name)) {
    app.quit();
    return;
  }

  app.whenReady().then(async () => {
    const win = await windowFor(index, file);

    const server = http.createServer(async (req, res) => {
      try {
        if (req.url === '/ping') {
          res.end(name);
          return;
        }
        if (req.url === '/quit') {
          res.end('OK', () => app.quit());
          return;
        }
        if (req.url !== '/run' || req.method !== 'POST') {
          res.statusCode = 404;
          res.end();
          return;
        }

        let body = '';
        for await (const chunk of req) {
          body += chunk;
        }

        const params = JSON.parse(body);
        const result = await run(params);
        showResult(win, result);
        res.end('OK');
      } catch (error) {
        res.statusCode = 400;
        res.end(error.message);
      }
    });

    server.on('error', error => {
      console.error(error.message);
      app.quit();
    });
    server.listen(port, '127.0.0.1');
    app.on('before-quit', () => server.close());
  }).catch(error => {
    console.error(error.message);
    app.quit();
  });

  app.on('window-all-closed', () => app.quit());
}

module.exports = { setup, windowFor, worker };