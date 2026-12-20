import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { app } from 'electron';
import { AppStateData } from './types';

function generateDeviceHwid(): string {
  return crypto.randomBytes(16).toString('hex').toUpperCase();
}

export function getDefaultState(): AppStateData {
  return {
    subscriptions: [],
    servers: [],
    rules: {
      appSplitMode: 'exclude',
      apps: [],
      bypassLan: true,
      bypassRussia: true,
      blockAds: false,
      directDomains: [],
      proxyDomains: [],
      blockDomains: [],
      directIps: [],
      proxyIps: [],
    },
    settings: {
      mode: 'proxy',
      selectedServerId: null,
      proxyPort: 2080,
      clashApiPort: 19090,
      tunStack: 'mixed',
      tunMtu: 1500,
      dnsServer: '8.8.8.8',
      directDnsServer: 'local',
      autoConnect: false,
      startWithWindows: false,
      minimizeToTray: true,
      killSwitch: false,
      deviceHwid: generateDeviceHwid(),
      hysteria2: {
        overrideBandwidth: false,
        upMbps: 50,
        downMbps: 200,
        defaultHopInterval: '30s',
        allowInsecureFallback: false,
      },
    },
  };
}

export class StateStore {
  private filePath: string;
  private state: AppStateData;

  constructor() {
    const dir = app.getPath('userData');
    this.filePath = path.join(dir, 'lumin-state.json');
    const legacyPath = path.join(app.getPath('appData'), 'aether-vpn', 'aethervpn-state.json');
    if (!fs.existsSync(this.filePath) && fs.existsSync(legacyPath)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(legacyPath, this.filePath);
      } catch {

      }
    }
    this.state = this.load();
  }

  private load(): AppStateData {
    const defaults = getDefaultState();
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<AppStateData>;
        const rawSubs = Array.isArray(parsed.subscriptions) ? parsed.subscriptions : defaults.subscriptions;
        const rawServers = Array.isArray(parsed.servers) ? parsed.servers : defaults.servers;

        const cleanServers = [];
        for (const node of rawServers) {
          const host = (node.server || '').trim().toLowerCase();
          const isStub = host === '0.0.0.0' || host === '127.0.0.1' || host === 'localhost' || node.port <= 1;
          const cleanName = (node.name || '')
            .replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, '')
            .replace(/^\s*[-|•·]\s*/, '')
            .replace(/\s{2,}/g, ' ')
            .trim();
          if (isStub) {
            const sub = rawSubs.find((s) => s.id === node.subscriptionId);
            if (sub && cleanName) {
              sub.infoNotices = sub.infoNotices || [];
              if (!sub.infoNotices.includes(cleanName)) {
                sub.infoNotices.push(cleanName);
              }
            }
          } else {
            cleanServers.push({
              ...node,
              name: cleanName || node.name,
            });
          }
        }

        return {
          subscriptions: rawSubs,
          servers: cleanServers,
          rules: {
            ...defaults.rules,
            ...(parsed.rules || {}),
          },
          settings: {
            ...defaults.settings,
            ...(parsed.settings || {}),
            directDnsServer:
              !parsed.settings?.directDnsServer || parsed.settings.directDnsServer === '77.88.88.8'
                ? 'local'
                : parsed.settings.directDnsServer,
            dnsServer:
              !parsed.settings?.dnsServer || parsed.settings.dnsServer === 'https://1.1.1.1/dns-query'
                ? '8.8.8.8'
                : parsed.settings.dnsServer,
            tunMtu:
              !parsed.settings?.tunMtu || parsed.settings.tunMtu === 9000
                ? 1500
                : parsed.settings.tunMtu,
            hysteria2: {
              ...defaults.settings.hysteria2,
              ...(parsed.settings?.hysteria2 || {}),
            },
          },
        };
      }
    } catch (err) {
      console.error('Failed to load state, using defaults:', err);
    }
    return defaults;
  }

  public getState(): AppStateData {
    return this.state;
  }

  public save(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('Failed to save state:', err);
    }
  }

  public update(updater: (state: AppStateData) => void): AppStateData {
    updater(this.state);
    this.save();
    return this.state;
  }
}
