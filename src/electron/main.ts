import { app, BrowserWindow, Menu } from 'electron';
import { ipcMainHandle, ipcMainOn, isDev } from './util.js';
import { getPreloadPath, getUIPath } from './pathResolver.js';
import { batchSharp, ensureDir } from './batch-sharp.js';
import path from 'path';

app.on('ready', () => {
  const mainWindow = new BrowserWindow({
    webPreferences: {
      preload: getPreloadPath(),
    },
    // disables default system frame (dont do this if you want a proper working menu bar)
    frame: false,
  });
  if (isDev()) {
    mainWindow.loadURL('http://localhost:5123');
  } else {
    mainWindow.loadFile(getUIPath());
  }

  type FileArgs = {
    dest: string;
    src: string;
    sizeLock: number;
    format: 'avif' | 'png' | 'jpeg';
    quality: number;
    auto: boolean;
  };

  ipcMainOn(
    'sendFileArgs',
    async ({ dest, src, sizeLock = 1200, format = 'avif', quality = 80 }: FileArgs) => {
      console.log(dest, src, sizeLock, format, quality)
      const outputDir = dest || path.join(path.dirname(src), '_output');
      await ensureDir(outputDir);
      await batchSharp(src, outputDir, { sizeLock, format, quality, auto: false });
      console.timeEnd();
      console.log('done');
    },
  );

  ipcMainOn('sendFrameAction', (payload) => {
    switch (payload) {
      case 'CLOSE':
        mainWindow.close();
        break;
      case 'MAXIMIZE':
        mainWindow.maximize();
        break;
      case 'MINIMIZE':
        mainWindow.minimize();
        break;
    }
  });

  handleCloseEvents(mainWindow);
});

function handleCloseEvents(mainWindow: BrowserWindow) {
  let willClose = false;

  mainWindow.on('close', (e) => {
    if (willClose) {
      return;
    }
    e.preventDefault();
    mainWindow.hide();
    if (app.dock) {
      app.dock.hide();
    }
  });

  app.on('before-quit', () => {
    willClose = true;
  });

  mainWindow.on('show', () => {
    willClose = false;
  });
}
