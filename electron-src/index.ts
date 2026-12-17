// Native
import path, { join } from 'path';
import { parse } from 'url';

// Packages
import {
  BrowserWindow,
  app,
  dialog,
  net,
  session,
  shell,
  ipcMain,
  IpcMainEvent,
  IpcMainInvokeEvent,
  protocol,
} from 'electron';
import fixPath from 'fix-path';
import isDev from 'electron-is-dev';
import { createServer as createServerHttp, IncomingMessage, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { pathToFileURL } from 'url';
import createServer from 'next/dist/server/next.js';
import { ConfigInterface, dirContains, Package, RegistryType } from '@open-audio-stack/core';
import { config, managers, managersReady } from './managers.js';
import { enqueue } from './queue.js';

// Ensure Electron apps subprocess on macOS and Linux inherit system $PATH
fixPath();

const DEFAULT_PAGE = 'projects';

export const CONFIG: ConfigInterface = {
  registries: [
    {
      name: 'Open Audio Registry',
      url: 'https://open-audio-stack.github.io/open-audio-stack-registry',
    },
  ],
  version: '1.0.0',
};

export const CONFIG_LOCAL_TEST: ConfigInterface = {
  ...CONFIG,
  appDir: 'test',
  pluginsDir: path.join('test', 'installed', 'plugins'),
  presetsDir: path.join('test', 'installed', 'presets'),
  projectsDir: path.join('test', 'installed', 'projects'),
};

// Origin of the local Next.js server (loopback, ephemeral port) - set once it is listening.
// Every privileged IPC handler refuses messages from any other origin.
let appOrigin = '';

const TYPES = new Set<string>([RegistryType.Plugins, RegistryType.Presets, RegistryType.Projects]);
// The renderer may only read/write the user-facing directory settings, never e.g. `registries`.
const SETTABLE_KEYS = new Set<string>(['pluginsDir', 'presetsDir', 'projectsDir']);
const MEDIA_EXT = /\.(png|jpe?g|gif|webp|flac|wav|mp3|ogg)$/i;

function assertTrustedSender(event: IpcMainInvokeEvent | IpcMainEvent) {
  const frame = event.senderFrame;
  let origin = '';
  try {
    origin = frame ? new URL(frame.url).origin : '';
  } catch {
    /* invalid url */
  }
  if (!appOrigin || origin !== appOrigin || frame !== event.sender.mainFrame) {
    throw new Error('Untrusted IPC sender');
  }
}

function assertType(type: unknown): asserts type is RegistryType {
  if (typeof type !== 'string' || !TYPES.has(type)) throw new Error(`Invalid type: ${String(type)}`);
}

function assertPkg(pkg: unknown): asserts pkg is Pick<Package, 'slug' | 'version'> {
  const p = pkg as { slug?: unknown; version?: unknown } | undefined;
  if (!p || typeof p.slug !== 'string' || (p.version !== undefined && typeof p.version !== 'string')) {
    throw new Error('Invalid package');
  }
}

// Prepare the renderer once the app is ready
app.whenReady().then(async () => {
  // Use server-side rendering for both dev and production builds
  // @ts-expect-error incorrect types returned
  const nextApp = createServer({
    dev: isDev,
    dir: join(app.getAppPath(), 'renderer'),
  });
  const requestHandler = nextApp.getRequestHandler();

  // Build the renderer code and watch the files
  await nextApp.prepare();

  // Bind to loopback only, on an ephemeral port, and wait for it: a fixed port on all
  // interfaces exposed the renderer to the LAN, and if the port was already taken the window
  // would load whatever else was listening there (with the privileged preload attached).
  const server = createServerHttp((req: IncomingMessage, res: ServerResponse) => {
    const parsedUrl = parse(req.url ? req.url : '', true);
    requestHandler(req, res, parsedUrl);
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address() as AddressInfo;
  appOrigin = `http://127.0.0.1:${port}`;
  console.log(`> Ready on ${appOrigin}`);

  // Custom media protocol for local images/audio - limited to the configured content
  // directories and to media file types (it used to map any media:/// url to any file on disk).
  protocol.handle('media', request => {
    try {
      const requested = path.resolve(decodeURIComponent(new URL(request.url).pathname));
      const roots = ['pluginsDir', 'presetsDir', 'projectsDir']
        .map(key => config.get(key as keyof ConfigInterface))
        .filter((dir): dir is string => typeof dir === 'string' && dir.length > 0)
        .map(dir => path.resolve(dir));
      if (!roots.some(root => dirContains(root, requested)) || !MEDIA_EXT.test(requested)) {
        return new Response('Forbidden', { status: 403 });
      }
      return net.fetch(pathToFileURL(requested).toString());
    } catch {
      return new Response('Bad request', { status: 400 });
    }
  });

  // Dock is only available on MacOS
  if (app.dock) {
    app.dock.setIcon(join(app.getAppPath(), 'renderer', 'public', 'icons', 'android-chrome-512x512.png'));
  }

  // enable more secure http header
  // Scripts only come from the app itself (third-party scripts are self-hosted in
  // renderer/public/vendor). 'unsafe-eval' is only needed by the Next.js dev server.
  const scriptSrc = `'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`;
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          `
          default-src 'self' *.youtube.com;
          connect-src 'self' github.com *.github.com *.github.io *.githubusercontent.com data:;
          font-src 'self' fonts.gstatic.com;
          img-src 'self' github.com *.github.com *.github.io *.githubusercontent.com *.s3.amazonaws.com *.youtube.com *.ytimg.com data: media:;
          media-src 'self' github.com *.github.com *.github.io *.githubusercontent.com *.s3.amazonaws.com *.youtube.com media:;
          object-src 'none';
          script-src ${scriptSrc};
          style-src 'self' 'unsafe-inline' github.com *.github.com *.github.io *.githubusercontent.com fonts.googleapis.com
          `,
        ],
      },
    });
  });

  const mainWindow = new BrowserWindow({
    width: isDev ? 1280 + 445 : 1280,
    height: 800,
    webPreferences: {
      sandbox: true, // the preload only needs contextBridge + ipcRenderer
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(app.getAppPath(), 'build', 'preload.cjs'),
    },
  });

  // Never open new app windows; send web links to the user's browser instead.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    let origin = '';
    try {
      origin = new URL(url).origin;
    } catch {
      /* invalid url */
    }
    if (origin !== appOrigin) event.preventDefault();
  });

  await mainWindow.loadURL(`${appOrigin}/${DEFAULT_PAGE}`);

  // If developing locally, open developer tools
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
});

// Quit the app once all windows are closed
app.on('window-all-closed', app.quit);

// Listen the channel `message` and resend the received message to the renderer process
ipcMain.on('message', (event: IpcMainEvent, message: string | object) => {
  assertTrustedSender(event);
  event.sender.send('message', message);
});

// Install package locally
ipcMain.handle('install', async (event, type: RegistryType, pkg: Package) => {
  assertTrustedSender(event);
  assertType(type);
  assertPkg(pkg);
  console.log('install', type, pkg.slug, pkg.version);
  await managersReady;
  return enqueue(type, async () => {
    managers[type].scan();
    // Downloads report every chunk, so only pass on changes which the window would show.
    let last = '';
    return await managers[type].install(pkg.slug, pkg.version, progress => {
      const percent = progress.total ? Math.floor(((progress.received || 0) / progress.total) * 100) : 0;
      const key = `${progress.stage} ${percent}`;
      if (key === last || event.sender.isDestroyed()) return;
      last = key;
      event.sender.send('install-progress', progress);
    });
  });
});

// Uninstall package locally
ipcMain.handle('uninstall', async (event, type: RegistryType, pkg: Package) => {
  assertTrustedSender(event);
  assertType(type);
  assertPkg(pkg);
  console.log('uninstall', type, pkg.slug, pkg.version);
  await managersReady;
  return enqueue(type, async () => {
    managers[type].scan();
    return await managers[type].uninstall(pkg.slug, pkg.version);
  });
});

// Install package locally
ipcMain.handle('installDependencies', async (event, filePath: string, type = RegistryType.Plugins) => {
  assertTrustedSender(event);
  assertType(type);
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) throw new Error('Invalid file path');
  console.log('installDependencies', filePath, type);
  await managersReady;
  return enqueue(type, async () => {
    managers[type].scan();
    return await managers[type].installDependencies(filePath, type);
  });
});

// Open an installed package by id. The path is resolved inside the package's own install
// directory by core, so the renderer cannot launch arbitrary binaries.
ipcMain.handle('openPackage', async (event, type: RegistryType, pkg: Package) => {
  assertTrustedSender(event);
  assertType(type);
  assertPkg(pkg);
  console.log('openPackage', type, pkg.slug, pkg.version);
  await managersReady;
  managers[type].scan();
  return managers[type].open(pkg.slug, pkg.version);
});

// Select folder
ipcMain.handle('select', (event, filePath: string) => {
  assertTrustedSender(event);
  console.log('select');
  if (typeof filePath !== 'string') return;
  return dialog.showOpenDialog({
    defaultPath: filePath,
    properties: ['openDirectory'],
  });
});

// Get user-specific setting
ipcMain.handle('get', (event, key: keyof ConfigInterface) => {
  assertTrustedSender(event);
  if (typeof key !== 'string' || !SETTABLE_KEYS.has(key)) return;
  console.log('get', key, config.get(key));
  return {
    key,
    value: config.get(key),
  };
});

// Set user-specific setting
ipcMain.handle('set', (event, key: keyof ConfigInterface, val: string) => {
  assertTrustedSender(event);
  if (typeof key !== 'string' || !SETTABLE_KEYS.has(key) || typeof val !== 'string' || !path.isAbsolute(val)) {
    throw new Error(`Setting ${String(key)} is not writable from the renderer`);
  }
  console.log('set', key, val);
  return config.set(key, val);
});
