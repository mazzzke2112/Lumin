import fs from 'fs';
import path from 'path';
import { spawn, ChildProcess } from 'child_process';
import { app } from 'electron';
import {
  AppSettings,
  ConnectionStatus,
  LogEntry,
  RoutingRules,
  ServerNode,
  TrafficStats,
} from './types';
import { disableWindowsSystemProxy, enableWindowsSystemProxy, isRunningAsAdmin } from './system';

const COMMON_AD_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'an.yandex.ru',
  'ads.yahoo.com',
  'adnxs.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'scorecardresearch.com',
  'mc.yandex.ru',
];

const RUSSIA_SUFFIXES = [
  '.ru',
  '.рф',
  '.su',
  '.yandex',
  'vk.com',
  'vk.me',
  'userapi.com',
  'ok.ru',
  'ozon.ru',
  'wildberries.ru',
  'wbstatic.net',
  'avito.ru',
  'sberbank.ru',
  'tbank.ru',
  'tinkoff.ru',
  'alfabank.ru',
  'gosuslugi.ru',
  'kinopoisk.ru',
  'rutube.ru',
];

function parseMportToSingbox(mport: string | undefined): string[] | undefined {
  if (!mport) return undefined;
  const parts = mport
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      if (p.includes('-')) {
        const [a, b] = p.split('-').map((x) => x.trim());
        if (a && b) return `${a}:${b}`;
      }
      if (p.includes(':')) return p;
      return `${p}:${p}`;
    });
  return parts.length > 0 ? parts : undefined;
}

export function buildOutbound(node: ServerNode, settings: AppSettings): Record<string, any> {
  const baseTag = 'proxy';

  if (node.protocol === 'hysteria2' && node.hysteria2) {
    const h = node.hysteria2;
    const globalHy2 = settings.hysteria2;
    const serverPorts = parseMportToSingbox(h.mport);
    const out: Record<string, any> = {
      type: 'hysteria2',
      tag: baseTag,
      server: node.server,
      password: h.password,
      tls: {
        enabled: true,
        server_name: h.sni || node.server,
        insecure: Boolean(h.insecure || globalHy2.allowInsecureFallback),
        ...(h.alpn && h.alpn.length > 0 ? { alpn: h.alpn } : {}),
      },
    };

    if (serverPorts && serverPorts.length > 0) {
      out.server_ports = serverPorts;
      out.hop_interval = h.hopInterval || globalHy2.defaultHopInterval || '30s';
    } else {
      out.server_port = node.port;
    }

    const upMbps = globalHy2.overrideBandwidth ? globalHy2.upMbps : h.upMbps;
    const downMbps = globalHy2.overrideBandwidth ? globalHy2.downMbps : h.downMbps;
    if (upMbps && upMbps > 0) out.up_mbps = upMbps;
    if (downMbps && downMbps > 0) out.down_mbps = downMbps;

    if (h.obfs === 'salamander' && h.obfsPassword) {
      out.obfs = {
        type: 'salamander',
        password: h.obfsPassword,
      };
    }

    return out;
  }

  if (node.protocol === 'hysteria' && node.hysteria) {
    const h = node.hysteria;
    const out: Record<string, any> = {
      type: 'hysteria',
      tag: baseTag,
      server: node.server,
      server_port: node.port,
      up_mbps: h.upMbps || 50,
      down_mbps: h.downMbps || 100,
      tls: {
        enabled: true,
        server_name: h.sni || node.server,
        insecure: Boolean(h.insecure || settings.hysteria2.allowInsecureFallback),
        ...(h.alpn && h.alpn.length > 0 ? { alpn: h.alpn } : {}),
      },
    };
    if (h.authStr) out.auth_str = h.authStr;
    if (h.obfs) out.obfs = h.obfs;
    return out;
  }

  if (node.protocol === 'vless' && node.vless) {
    const v = node.vless;
    const out: Record<string, any> = {
      type: 'vless',
      tag: baseTag,
      server: node.server,
      server_port: node.port,
      uuid: v.uuid,
    };
    if (v.flow) out.flow = v.flow;

    if (v.security === 'tls' || v.security === 'reality') {
      const tls: Record<string, any> = {
        enabled: true,
        server_name: v.sni || node.server,
        insecure: Boolean(v.insecure),
      };
      if (v.alpn && v.alpn.length > 0) tls.alpn = v.alpn;
      if (v.fp) {
        tls.utls = { enabled: true, fingerprint: v.fp };
      }
      if (v.security === 'reality' && v.pbk) {
        tls.reality = {
          enabled: true,
          public_key: v.pbk,
          short_id: v.sid || '',
        };
      }
      out.tls = tls;
    }

    if (v.network === 'ws') {
      out.transport = {
        type: 'ws',
        path: v.path || '/',
        ...(v.host ? { headers: { Host: v.host } } : {}),
      };
    } else if (v.network === 'grpc') {
      out.transport = {
        type: 'grpc',
        service_name: v.serviceName || '',
      };
    } else if (v.network === 'httpupgrade') {
      out.transport = {
        type: 'httpupgrade',
        path: v.path || '/',
        ...(v.host ? { host: v.host } : {}),
      };
    }
    return out;
  }

  if (node.protocol === 'vmess' && node.vmess) {
    const v = node.vmess;
    const out: Record<string, any> = {
      type: 'vmess',
      tag: baseTag,
      server: node.server,
      server_port: node.port,
      uuid: v.uuid,
      security: v.cipher || 'auto',
      alter_id: v.alterId || 0,
    };
    if (v.tls) {
      out.tls = {
        enabled: true,
        server_name: v.sni || node.server,
        insecure: Boolean(v.insecure),
        ...(v.alpn && v.alpn.length > 0 ? { alpn: v.alpn } : {}),
      };
    }
    if (v.network === 'ws') {
      out.transport = {
        type: 'ws',
        path: v.path || '/',
        ...(v.host ? { headers: { Host: v.host } } : {}),
      };
    } else if (v.network === 'grpc') {
      out.transport = {
        type: 'grpc',
        service_name: v.serviceName || '',
      };
    } else if (v.network === 'httpupgrade') {
      out.transport = {
        type: 'httpupgrade',
        path: v.path || '/',
        ...(v.host ? { host: v.host } : {}),
      };
    }
    return out;
  }

  if (node.protocol === 'trojan' && node.trojan) {
    const t = node.trojan;
    const out: Record<string, any> = {
      type: 'trojan',
      tag: baseTag,
      server: node.server,
      server_port: node.port,
      password: t.password,
      tls: {
        enabled: true,
        server_name: t.sni || node.server,
        insecure: Boolean(t.insecure),
        ...(t.alpn && t.alpn.length > 0 ? { alpn: t.alpn } : {}),
        ...(t.fp ? { utls: { enabled: true, fingerprint: t.fp } } : {}),
      },
    };
    if (t.network === 'ws') {
      out.transport = {
        type: 'ws',
        path: t.path || '/',
        ...(t.host ? { headers: { Host: t.host } } : {}),
      };
    } else if (t.network === 'grpc') {
      out.transport = {
        type: 'grpc',
        service_name: t.serviceName || '',
      };
    }
    return out;
  }

  if (node.protocol === 'shadowsocks' && node.shadowsocks) {
    return {
      type: 'shadowsocks',
      tag: baseTag,
      server: node.server,
      server_port: node.port,
      method: node.shadowsocks.method,
      password: node.shadowsocks.password,
    };
  }

  if (node.protocol === 'tuic' && node.tuic) {
    const t = node.tuic;
    return {
      type: 'tuic',
      tag: baseTag,
      server: node.server,
      server_port: node.port,
      uuid: t.uuid,
      password: t.password,
      congestion_control: t.congestionControl || 'bbr',
      udp_relay_mode: t.udpRelayMode || 'native',
      tls: {
        enabled: true,
        server_name: t.sni || node.server,
        insecure: Boolean(t.insecure),
        alpn: t.alpn && t.alpn.length > 0 ? t.alpn : ['h3'],
      },
    };
  }

  throw new Error(`Unsupported protocol configuration: ${node.protocol}`);
}

export function buildSingboxConfig(
  node: ServerNode,
  rules: RoutingRules,
  settings: AppSettings
): Record<string, any> {
  const inbounds: any[] = [
    {
      type: 'mixed',
      tag: 'mixed-in',
      listen: '127.0.0.1',
      listen_port: settings.proxyPort || 2080,
    },
  ];

  if (settings.mode === 'tun') {
    inbounds.push({
      type: 'tun',
      tag: 'tun-in',
      interface_name: 'Lumin',
      address: ['172.19.0.1/30'],
      mtu: settings.tunMtu || 1500,
      auto_route: true,
      strict_route: false,
      stack: settings.tunStack || 'mixed',
    });
  }

  const routeRules: any[] = [
    { action: 'sniff' },
    { protocol: 'dns', action: 'hijack-dns' },
  ];

  // Always let sing-box itself and loopback go direct
  routeRules.push({
    process_name: ['sing-box.exe'],
    outbound: 'direct',
  });

  if (rules.bypassLan) {
    routeRules.push({
      ip_is_private: true,
      outbound: 'direct',
    });
  }

  // Adblock
  if (rules.blockAds) {
    routeRules.push({
      domain_suffix: COMMON_AD_DOMAINS,
      action: 'reject',
    });
  }

  // Custom block domains
  const cleanList = (arr: string[]) => arr.map((s) => s.trim()).filter(Boolean);
  const blockDomains = cleanList(rules.blockDomains);
  if (blockDomains.length > 0) {
    routeRules.push({
      domain_suffix: blockDomains,
      action: 'reject',
    });
  }

  // Custom proxy domains / IPs (higher priority than bypass Russia)
  const proxyDomains = cleanList(rules.proxyDomains);
  if (proxyDomains.length > 0) {
    routeRules.push({
      domain_suffix: proxyDomains,
      outbound: 'proxy',
    });
  }
  const proxyIps = cleanList(rules.proxyIps);
  if (proxyIps.length > 0) {
    routeRules.push({
      ip_cidr: proxyIps,
      outbound: 'proxy',
    });
  }

  // Custom direct domains / IPs
  const directDomains = cleanList(rules.directDomains);
  if (directDomains.length > 0) {
    routeRules.push({
      domain_suffix: directDomains,
      outbound: 'direct',
    });
  }
  const directIps = cleanList(rules.directIps);
  if (directIps.length > 0) {
    routeRules.push({
      ip_cidr: directIps,
      outbound: 'direct',
    });
  }

  // Bypass Russia
  if (rules.bypassRussia) {
    routeRules.push({
      domain_suffix: RUSSIA_SUFFIXES,
      outbound: 'direct',
    });
  }

  // App-based split tunneling
  const enabledApps = rules.apps.filter((a) => a.enabled);
  const appNames = enabledApps.map((a) => a.name.trim()).filter(Boolean);
  const appPaths = enabledApps.map((a) => a.path?.trim() || '').filter(Boolean);

  let finalOutbound = 'proxy';

  if (rules.appSplitMode === 'exclude' && (appNames.length > 0 || appPaths.length > 0)) {
    const rule: Record<string, any> = { outbound: 'direct' };
    if (appNames.length > 0) rule.process_name = appNames;
    if (appPaths.length > 0) rule.process_path = appPaths;
    // Use separate rules so matching EITHER name or path works
    if (appNames.length > 0) {
      routeRules.push({ process_name: appNames, outbound: 'direct' });
    }
    if (appPaths.length > 0) {
      routeRules.push({ process_path: appPaths, outbound: 'direct' });
    }
  } else if (rules.appSplitMode === 'include') {
    // Only selected apps go through proxy; everything else goes direct!
    finalOutbound = 'direct';
    if (appNames.length > 0) {
      routeRules.push({ process_name: appNames, outbound: 'proxy' });
    }
    if (appPaths.length > 0) {
      routeRules.push({ process_path: appPaths, outbound: 'proxy' });
    }
  }

  // Parse remote DNS server
  const remoteDnsRaw = (settings.dnsServer || '8.8.8.8').trim();
  let remoteDnsObj: Record<string, any>;
  if (remoteDnsRaw.startsWith('https://')) {
    const u = new URL(remoteDnsRaw);
    remoteDnsObj = {
      type: 'https',
      tag: 'dns-remote',
      server: u.hostname,
      path: u.pathname || '/dns-query',
      detour: 'proxy',
    };
  } else {
    remoteDnsObj = {
      type: 'udp',
      tag: 'dns-remote',
      server: remoteDnsRaw,
      detour: 'proxy',
    };
  }

  // Direct DNS: default to 'local' (Windows system/router DNS — always works!)
  const directDnsRaw = (settings.directDnsServer || 'local').trim();
  const directDnsObj: Record<string, any> =
    !directDnsRaw || directDnsRaw.toLowerCase() === 'local'
      ? {
          type: 'local',
          tag: 'dns-direct',
        }
      : {
          type: 'udp',
          tag: 'dns-direct',
          server: directDnsRaw,
        };

  const config: Record<string, any> = {
    log: {
      level: 'info',
      timestamp: true,
    },
    dns: {
      servers: [remoteDnsObj, directDnsObj],
      rules: rules.bypassRussia
        ? [
            {
              domain_suffix: RUSSIA_SUFFIXES,
              server: 'dns-direct',
            },
          ]
        : [],
      final: 'dns-remote',
      strategy: 'ipv4_only',
    },
    inbounds,
    outbounds: [
      buildOutbound(node, settings),
      {
        type: 'direct',
        tag: 'direct',
      },
    ],
    route: {
      rules: routeRules,
      final: finalOutbound,
      auto_detect_interface: true,
      default_domain_resolver: 'dns-direct',
    },
    experimental: {
      clash_api: {
        external_controller: `127.0.0.1:${settings.clashApiPort || 19090}`,
      },
    },
  };

  return config;
}

export class SingboxManager {
  private proc: ChildProcess | null = null;
  private status: ConnectionStatus = {
    state: 'disconnected',
    mode: 'proxy',
    serverId: null,
    serverName: null,
    protocol: null,
    connectedAt: null,
    isAdmin: false,
  };
  private logs: LogEntry[] = [];
  private logSeq = 1;
  private stats: TrafficStats = {
    upSpeed: 0,
    downSpeed: 0,
    upTotal: 0,
    downTotal: 0,
    activeConnections: 0,
  };
  private statsTimer: NodeJS.Timeout | null = null;
  private clashApiPort = 19090;
  private onStatusChange: (status: ConnectionStatus) => void;
  private onLog: (entry: LogEntry) => void;
  private onStats: (stats: TrafficStats) => void;
  private lastUpTotal = 0;
  private lastDownTotal = 0;

  constructor(callbacks: {
    onStatusChange: (status: ConnectionStatus) => void;
    onLog: (entry: LogEntry) => void;
    onStats: (stats: TrafficStats) => void;
  }) {
    this.onStatusChange = callbacks.onStatusChange;
    this.onLog = callbacks.onLog;
    this.onStats = callbacks.onStats;
    this.refreshAdminState();
  }

  public async refreshAdminState(): Promise<boolean> {
    const admin = await isRunningAsAdmin();
    this.status.isAdmin = admin;
    return admin;
  }

  public getSingboxPath(): string {
    const binName = process.platform === 'win32' ? 'sing-box.exe' : 'sing-box';
    const cachedPath = path.join(app.getPath('userData'), 'bin', binName);
    const candidates = [
      path.join(process.resourcesPath, 'bin', binName),
      path.join(path.dirname(process.execPath), 'resources', 'bin', binName),
      path.join(app.getAppPath(), 'resources', 'bin', binName),
      path.join(app.getAppPath().replace('app.asar', 'app.asar.unpacked'), 'resources', 'bin', binName),
      cachedPath,
    ];

    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          // Cache into persistent userData/bin so portable Temp cleanup can never break it
          if (candidate !== cachedPath) {
            try {
              const srcStat = fs.statSync(candidate);
              const needCopy =
                !fs.existsSync(cachedPath) || fs.statSync(cachedPath).size !== srcStat.size;
              if (needCopy) {
                fs.mkdirSync(path.dirname(cachedPath), { recursive: true });
                fs.copyFileSync(candidate, cachedPath);
              }
              return cachedPath;
            } catch {
              return candidate;
            }
          }
          return candidate;
        }
      } catch {
        // continue checking
      }
    }
    return candidates[0];
  }

  public getStatus(): ConnectionStatus {
    return { ...this.status };
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public clearLogs(): void {
    this.logs = [];
  }

  private pushLog(level: LogEntry['level'], message: string): void {
    const entry: LogEntry = {
      id: this.logSeq++,
      timestamp: new Date().toLocaleTimeString('ru-RU', { hour12: false }),
      level,
      message: message.trim(),
    };
    this.logs.push(entry);
    if (this.logs.length > 500) {
      this.logs.shift();
    }
    try {
      const logDir = path.join(app.getPath('userData'), 'logs');
      fs.mkdirSync(logDir, { recursive: true });
      fs.appendFileSync(
        path.join(logDir, 'latest.log'),
        `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}\n`,
        'utf-8'
      );
    } catch {
      // ignore disk log errors
    }
    this.onLog(entry);
  }

  private setStatus(patch: Partial<ConnectionStatus>): void {
    this.status = { ...this.status, ...patch };
    this.onStatusChange(this.getStatus());
  }

  public async connect(node: ServerNode, rules: RoutingRules, settings: AppSettings): Promise<void> {
    await this.disconnect();

    const isAdmin = await this.refreshAdminState();
    if (settings.mode === 'tun' && !isAdmin) {
      const msg = 'Для режима полного VPN (TUN) требуются права администратора. Нажми «Перезапустить от админа» или выбери режим Прокси.';
      this.pushLog('error', msg);
      this.setStatus({
        state: 'error',
        mode: settings.mode,
        error: msg,
        isAdmin: false,
      });
      throw new Error(msg);
    }

    const binPath = this.getSingboxPath();
    if (!fs.existsSync(binPath)) {
      const msg = `Ядро sing-box.exe не найдено по пути: ${binPath}`;
      this.pushLog('error', msg);
      this.setStatus({ state: 'error', error: msg });
      throw new Error(msg);
    }

    this.clashApiPort = settings.clashApiPort || 19090;
    this.setStatus({
      state: 'connecting',
      mode: settings.mode,
      serverId: node.id,
      serverName: node.name,
      protocol: node.protocol,
      error: undefined,
    });

    const config = buildSingboxConfig(node, rules, settings);
    const configDir = path.join(app.getPath('userData'), 'runtime');
    fs.mkdirSync(configDir, { recursive: true });
    const configPath = path.join(configDir, 'config.json');
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');

    this.pushLog('info', `Запуск sing-box [${settings.mode.toUpperCase()}] → ${node.name} (${node.protocol.toUpperCase()})`);

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const child = spawn(binPath, ['run', '-c', configPath], {
        windowsHide: true,
        cwd: configDir,
      });
      this.proc = child;

      const onOutput = (chunk: Buffer, isErr: boolean) => {
        const lines = chunk.toString('utf-8').split(/\r?\n/).filter((l) => l.trim().length > 0);
        for (const line of lines) {
          const clean = line.replace(/\x1b\[[0-9;]*m/g, '');
          const lower = clean.toLowerCase();
          const level: LogEntry['level'] =
            lower.includes('fatal') || lower.includes('error')
              ? 'error'
              : lower.includes('warn')
              ? 'warn'
              : isErr
              ? 'info'
              : 'info';
          this.pushLog(level, clean);

          if (!settled && lower.includes('sing-box started')) {
            settled = true;
            this.finishConnect(settings, node).then(resolve).catch(reject);
          }
        }
      };

      child.stdout?.on('data', (d) => onOutput(d, false));
      child.stderr?.on('data', (d) => onOutput(d, true));

      child.on('error', (err) => {
        this.pushLog('error', `Ошибка запуска sing-box: ${err.message}`);
        if (!settled) {
          settled = true;
          this.setStatus({ state: 'error', error: err.message });
          reject(err);
        }
      });

      child.on('exit', (code) => {
        const wasConnected = this.status.state === 'connected' || this.status.state === 'connecting';
        this.proc = null;
        this.stopStatsPolling();
        if (wasConnected) {
          disableWindowsSystemProxy().catch(() => {});
          if (!settled) {
            settled = true;
            const errMsg = `sing-box завершился с кодом ${code}. Проверь вкладку «Логи».`;
            this.setStatus({ state: 'error', error: errMsg, connectedAt: null });
            reject(new Error(errMsg));
          } else {
            this.pushLog('warn', `sing-box остановлен (код ${code})`);
            this.setStatus({
              state: 'disconnected',
              connectedAt: null,
            });
          }
        }
      });

      // Fallback timer in case sing-box started silently
      setTimeout(() => {
        if (!settled && this.proc && !this.proc.killed) {
          settled = true;
          this.finishConnect(settings, node).then(resolve).catch(reject);
        }
      }, 2200);
    });
  }

  private async finishConnect(settings: AppSettings, node: ServerNode): Promise<void> {
    if (settings.mode === 'proxy') {
      await enableWindowsSystemProxy('127.0.0.1', settings.proxyPort || 2080);
      this.pushLog('info', `Системный прокси Windows включён: 127.0.0.1:${settings.proxyPort || 2080}`);
    } else {
      this.pushLog('info', 'Виртуальный адаптер TUN (Lumin) активен — весь трафик идёт через VPN');
    }

    this.lastUpTotal = 0;
    this.lastDownTotal = 0;
    this.setStatus({
      state: 'connected',
      mode: settings.mode,
      serverId: node.id,
      serverName: node.name,
      protocol: node.protocol,
      connectedAt: Date.now(),
      error: undefined,
    });
    this.startStatsPolling();
  }

  public async disconnect(): Promise<void> {
    this.stopStatsPolling();
    await disableWindowsSystemProxy();

    if (this.proc) {
      const p = this.proc;
      this.proc = null;
      try {
        p.kill('SIGTERM');
        setTimeout(() => {
          try {
            if (!p.killed) p.kill('SIGKILL');
          } catch {
            // ignore
          }
        }, 1200);
      } catch {
        // ignore
      }
      this.pushLog('info', 'Соединение отключено');
    }

    this.stats = { upSpeed: 0, downSpeed: 0, upTotal: 0, downTotal: 0, activeConnections: 0 };
    this.onStats(this.stats);
    this.setStatus({
      state: 'disconnected',
      connectedAt: null,
      error: undefined,
    });
  }

  private startStatsPolling(): void {
    this.stopStatsPolling();
    this.statsTimer = setInterval(async () => {
      if (this.status.state !== 'connected') return;
      try {
        const res = await fetch(`http://127.0.0.1:${this.clashApiPort}/connections`);
        if (!res.ok) return;
        const data = (await res.json()) as any;
        const upTotal = Number(data.uploadTotal) || 0;
        const downTotal = Number(data.downloadTotal) || 0;
        const conns = Array.isArray(data.connections) ? data.connections.length : 0;

        const upSpeed = Math.max(0, upTotal - this.lastUpTotal);
        const downSpeed = Math.max(0, downTotal - this.lastDownTotal);
        this.lastUpTotal = upTotal;
        this.lastDownTotal = downTotal;

        this.stats = {
          upSpeed,
          downSpeed,
          upTotal,
          downTotal,
          activeConnections: conns,
        };
        this.onStats(this.stats);
      } catch {

      }
    }, 1000);
  }

  private stopStatsPolling(): void {
    if (this.statsTimer) {
      clearInterval(this.statsTimer);
      this.statsTimer = null;
    }
  }
}
