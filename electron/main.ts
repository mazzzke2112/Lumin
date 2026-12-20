import path from 'path';
import crypto from 'crypto';
import {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  dialog,
  shell,
} from 'electron';
import { StateStore } from './store';
import { SingboxManager } from './singbox';
import { fetchSubscription, parseSingleUri } from './subscription';
import {
  fetchExternalIp,
  listRunningProcesses,
  relaunchAsAdmin,
  setAutoLaunch,
  tcpPing,
} from './system';
import { AppSettings, RoutingRules, ServerNode, SpoofProfile, Subscription } from './types';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let store: StateStore;
let vpn: SingboxManager;

function createShieldIcon(connected: boolean): Electron.NativeImage {
  const fill = connected ? '#22c55e' : '#e4e4e7';
  const stroke = connected ? '#052e16' : '#18181b';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <rect x="6" y="6" width="52" height="52" rx="14" fill="#141417" stroke="${fill}" stroke-width="4"/>
    <circle cx="32" cy="32" r="12" fill="${fill}"/>
    <circle cx="32" cy="32" r="5" fill="${stroke}"/>
  </svg>`;
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return nativeImage.createFromDataURL(dataUrl).resize({ width: 32, height: 32 });
}

function broadcastState(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('app:state', store.getState());
  }
  updateTrayMenu();
}

function updateTrayMenu(): void {
  if (!tray) return;
  const status = vpn.getStatus();
  const state = store.getState();
  const isConnected = status.state === 'connected';
  tray.setImage(createShieldIcon(isConnected));
  tray.setToolTip(
    isConnected
      ? `Lumin — Подключено (${status.serverName || 'VPN'}) [${status.mode.toUpperCase()}]`
      : 'Lumin — Отключено'
  );

  const menu = Menu.buildFromTemplate([
    {
      label: isConnected ? `● Подключено: ${status.serverName}` : '○ Отключено',
      enabled: false,
    },
    { type: 'separator' },
    {
      label: isConnected ? 'Отключить VPN' : 'Подключить VPN',
      click: async () => {
        if (isConnected) {
          await vpn.disconnect();
        } else {
          const id = state.settings.selectedServerId || state.servers[0]?.id;
          if (id) {
            const node = state.servers.find((s) => s.id === id);
            if (node) {
              vpn.connect(node, state.rules, state.settings).catch(() => {});
            }
          } else {
            mainWindow?.show();
          }
        }
      },
    },
    {
      label: `Режим: ${state.settings.mode === 'tun' ? 'Полный VPN (TUN)' : 'Системный Прокси'}`,
      submenu: [
        {
          label: 'Полный VPN (TUN)',
          type: 'radio',
          checked: state.settings.mode === 'tun',
          click: () => {
            store.update((s) => {
              s.settings.mode = 'tun';
            });
            broadcastState();
          },
        },
        {
          label: 'Системный Прокси',
          type: 'radio',
          checked: state.settings.mode === 'proxy',
          click: () => {
            store.update((s) => {
              s.settings.mode = 'proxy';
            });
            broadcastState();
          },
        },
      ],
    },
    { type: 'separator' },
    {
      label: 'Открыть Lumin',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: 'Выход',
      click: async () => {
        isQuitting = true;
        await vpn.disconnect();
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 740,
    minWidth: 920,
    minHeight: 620,
    frame: false,
    backgroundColor: '#0c0c0e',
    title: 'Lumin',
    icon: createShieldIcon(false),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (!app.isPackaged && process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('close', (e) => {
    if (!isQuitting && store.getState().settings.minimizeToTray) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });
}

function registerIpc(): void {
  ipcMain.handle('app:get-state', () => store.getState());
  ipcMain.handle('vpn:get-status', async () => {
    await vpn.refreshAdminState();
    return vpn.getStatus();
  });
  ipcMain.handle('vpn:get-logs', () => vpn.getLogs());
  ipcMain.handle('vpn:clear-logs', () => {
    vpn.clearLogs();
    return true;
  });

  ipcMain.handle('win:minimize', () => mainWindow?.minimize());
  ipcMain.handle('win:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize();
    else mainWindow?.maximize();
  });
  ipcMain.handle('win:close', () => {
    if (store.getState().settings.minimizeToTray) {
      mainWindow?.hide();
    } else {
      isQuitting = true;
      vpn.disconnect().finally(() => app.quit());
    }
  });

  ipcMain.handle('vpn:connect', async (_e, serverId?: string) => {
    const state = store.getState();
    const targetId = serverId || state.settings.selectedServerId || state.servers[0]?.id;
    if (!targetId) {
      throw new Error('Сначала добавь подписку или сервер');
    }
    const node = state.servers.find((s) => s.id === targetId);
    if (!node) {
      throw new Error('Выбранный сервер не найден');
    }
    store.update((s) => {
      s.settings.selectedServerId = node.id;
    });
    broadcastState();
    await vpn.connect(node, state.rules, state.settings);
    return vpn.getStatus();
  });

  ipcMain.handle('vpn:disconnect', async () => {
    await vpn.disconnect();
    return vpn.getStatus();
  });

  ipcMain.handle('sys:relaunch-admin', async () => {
    await vpn.disconnect();
    isQuitting = true;
    return relaunchAsAdmin();
  });

  ipcMain.handle('sys:external-ip', () => fetchExternalIp());

  ipcMain.handle('sys:open-external', (_e, url: string) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
  });

  // Subscriptions
  ipcMain.handle('sub:add', async (_e, payload) => {
    const subId = crypto.randomBytes(6).toString('hex');
    const url = String(payload.url || '').trim();
    if (!url) throw new Error('Введи ссылку на подписку');

    const state = store.getState();
    const hwid = state.settings.deviceHwid;
    const spoofProfile = (payload.spoofProfile || 'auto') as SpoofProfile;

    const result = await fetchSubscription({
      subscriptionId: subId,
      url,
      spoofProfile,
      customUserAgent: payload.customUserAgent,
      hwid,
      sendHwid: payload.sendHwid !== false,
    });

    const newSub: Subscription = {
      id: subId,
      name: payload.name?.trim() || result.title || new URL(url).hostname,
      url,
      spoofProfile,
      customUserAgent: payload.customUserAgent,
      detectedProfile: result.detectedProfile,
      hwid,
      sendHwid: payload.sendHwid !== false,
      autoUpdateHours: Number(payload.autoUpdateHours) || 12,
      lastUpdated: Date.now(),
      info: result.info,
      announce: result.announce,
      announceUrl: result.announceUrl,
      infoNotices: result.infoNotices,
      supportUrl: result.supportUrl,
      webPageUrl: result.webPageUrl,
      serverCount: result.servers.length,
    };

    store.update((s) => {
      s.subscriptions.push(newSub);
      s.servers.push(...result.servers);
      if (!s.settings.selectedServerId && result.servers.length > 0) {
        s.settings.selectedServerId = result.servers[0].id;
      }
    });
    broadcastState();
    return { subscription: newSub, addedServers: result.servers.length };
  });

  ipcMain.handle('sub:update', async (_e, subId: string) => {
    const state = store.getState();
    const sub = state.subscriptions.find((s) => s.id === subId);
    if (!sub) throw new Error('Подписка не найдена');

    const result = await fetchSubscription({
      subscriptionId: sub.id,
      url: sub.url,
      spoofProfile: sub.spoofProfile,
      customUserAgent: sub.customUserAgent,
      hwid: sub.hwid || state.settings.deviceHwid,
      sendHwid: sub.sendHwid,
    });

    store.update((s) => {
      const target = s.subscriptions.find((x) => x.id === subId);
      if (target) {
        target.lastUpdated = Date.now();
        target.info = result.info || target.info;
        target.announce = result.announce ?? target.announce;
        target.announceUrl = result.announceUrl ?? target.announceUrl;
        target.infoNotices = result.infoNotices;
        target.supportUrl = result.supportUrl ?? target.supportUrl;
        target.webPageUrl = result.webPageUrl ?? target.webPageUrl;
        target.detectedProfile = result.detectedProfile;
        target.serverCount = result.servers.length;
        target.error = undefined;
        if (result.title && !target.name) target.name = result.title;
      }
      s.servers = [...s.servers.filter((n) => n.subscriptionId !== subId), ...result.servers];
      if (
        s.settings.selectedServerId &&
        !s.servers.some((n) => n.id === s.settings.selectedServerId)
      ) {
        s.settings.selectedServerId = s.servers[0]?.id || null;
      }
    });
    broadcastState();
    return { serverCount: result.servers.length, detectedProfile: result.detectedProfile };
  });

  ipcMain.handle('sub:edit', (_e, subId: string, patch: Partial<Subscription>) => {
    store.update((s) => {
      const target = s.subscriptions.find((x) => x.id === subId);
      if (target) {
        Object.assign(target, patch);
      }
    });
    broadcastState();
    return true;
  });

  ipcMain.handle('sub:delete', async (_e, subId: string) => {
    const st = vpn.getStatus();
    const state = store.getState();
    const activeNode = state.servers.find((n) => n.id === st.serverId);
    if (activeNode?.subscriptionId === subId) {
      await vpn.disconnect();
    }
    store.update((s) => {
      s.subscriptions = s.subscriptions.filter((x) => x.id !== subId);
      s.servers = s.servers.filter((n) => n.subscriptionId !== subId);
      if (!s.servers.some((n) => n.id === s.settings.selectedServerId)) {
        s.settings.selectedServerId = s.servers[0]?.id || null;
      }
    });
    broadcastState();
    return true;
  });

  // Servers
  ipcMain.handle('server:select', async (_e, serverId: string) => {
    store.update((s) => {
      s.settings.selectedServerId = serverId;
    });
    broadcastState();
    // If currently connected, hot-switch to new server
    const status = vpn.getStatus();
    if (status.state === 'connected') {
      const state = store.getState();
      const node = state.servers.find((n) => n.id === serverId);
      if (node) {
        await vpn.connect(node, state.rules, state.settings);
      }
    }
    return true;
  });

  ipcMain.handle('server:add-uri', (_e, uriText: string) => {
    const lines = String(uriText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const added: ServerNode[] = [];
    lines.forEach((line, idx) => {
      const parsed = parseSingleUri(line, 'manual', Date.now() + idx);
      if (parsed) added.push(parsed);
    });
    if (added.length === 0) {
      throw new Error('Не удалось распознать ссылку. Поддерживаются hy2://, hysteria2://, hysteria://, vless://, vmess://, trojan://, ss://, tuic://');
    }
    store.update((s) => {
      s.servers.unshift(...added);
      if (!s.settings.selectedServerId) {
        s.settings.selectedServerId = added[0].id;
      }
    });
    broadcastState();
    return { count: added.length };
  });

  ipcMain.handle('server:save-node', (_e, node: ServerNode) => {
    store.update((s) => {
      const idx = s.servers.findIndex((n) => n.id === node.id);
      if (idx >= 0) {
        s.servers[idx] = node;
      } else {
        const newNode: ServerNode = {
          ...node,
          id: node.id || crypto.randomBytes(7).toString('hex'),
          subscriptionId: node.subscriptionId || 'manual',
        };
        s.servers.unshift(newNode);
        if (!s.settings.selectedServerId) {
          s.settings.selectedServerId = newNode.id;
        }
      }
    });
    broadcastState();
    return true;
  });

  ipcMain.handle('server:delete', async (_e, serverId: string) => {
    if (vpn.getStatus().serverId === serverId) {
      await vpn.disconnect();
    }
    store.update((s) => {
      s.servers = s.servers.filter((n) => n.id !== serverId);
      if (s.settings.selectedServerId === serverId) {
        s.settings.selectedServerId = s.servers[0]?.id || null;
      }
    });
    broadcastState();
    return true;
  });

  ipcMain.handle('server:ping-one', async (_e, serverId: string) => {
    const node = store.getState().servers.find((n) => n.id === serverId);
    if (!node) return -1;
    const ms = await tcpPing(node.server, node.port, 2500);
    store.update((s) => {
      const target = s.servers.find((n) => n.id === serverId);
      if (target) target.latency = ms;
    });
    broadcastState();
    return ms;
  });

  ipcMain.handle('server:ping-all', async () => {
    const servers = [...store.getState().servers];
    const concurrency = 12;
    const results = new Map<string, number>();

    for (let i = 0; i < servers.length; i += concurrency) {
      const batch = servers.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (node) => {
          const ms = await tcpPing(node.server, node.port, 2200);
          results.set(node.id, ms);
        })
      );
    }

    store.update((s) => {
      for (const node of s.servers) {
        if (results.has(node.id)) {
          node.latency = results.get(node.id)!;
        }
      }
    });
    broadcastState();
    return true;
  });

  ipcMain.handle('server:select-fastest', async () => {
    const servers = store.getState().servers.filter((n) => typeof n.latency === 'number' && n.latency > 0);
    if (servers.length === 0) return null;
    servers.sort((a, b) => (a.latency || 99999) - (b.latency || 99999));
    const fastest = servers[0];
    store.update((s) => {
      s.settings.selectedServerId = fastest.id;
    });
    broadcastState();
    return fastest.id;
  });

  // Rules
  ipcMain.handle('rules:update', (_e, rules: RoutingRules) => {
    store.update((s) => {
      s.rules = rules;
    });
    broadcastState();
    return true;
  });

  ipcMain.handle('sys:list-processes', () => listRunningProcesses());

  ipcMain.handle('sys:pick-exe', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Выбери приложение (.exe)',
      filters: [{ name: 'Программы (*.exe)', extensions: ['exe'] }],
      properties: ['openFile', 'multiSelections'],
    });
    if (res.canceled) return [];
    return res.filePaths.map((p) => ({
      name: path.basename(p),
      path: p,
    }));
  });

  // Settings
  ipcMain.handle('settings:update', (_e, patch: Partial<AppSettings>) => {
    store.update((s) => {
      s.settings = {
        ...s.settings,
        ...patch,
        hysteria2: {
          ...s.settings.hysteria2,
          ...(patch.hysteria2 || {}),
        },
      };
    });
    if (typeof patch.startWithWindows === 'boolean') {
      setAutoLaunch(patch.startWithWindows);
    }
    broadcastState();
    return store.getState().settings;
  });
}

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    store = new StateStore();
    vpn = new SingboxManager({
      onStatusChange: (status) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('vpn:status', status);
        }
        updateTrayMenu();
      },
      onLog: (entry) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('vpn:log', entry);
        }
      },
      onStats: (stats) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('vpn:stats', stats);
        }
      },
    });

    registerIpc();
    createWindow();

    tray = new Tray(createShieldIcon(false));
    tray.on('double-click', () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
    updateTrayMenu();

    // Auto-connect if enabled
    const state = store.getState();
    if (state.settings.autoConnect && state.settings.selectedServerId) {
      const node = state.servers.find((s) => s.id === state.settings.selectedServerId);
      if (node) {
        vpn.connect(node, state.rules, state.settings).catch(() => {});
      }
    }
  });

  app.on('before-quit', async () => {
    isQuitting = true;
    if (vpn) {
      await vpn.disconnect();
    }
  });
}
