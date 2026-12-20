import React, { useEffect, useState } from 'react';
import {
  Power,
  ShieldCheck,
  Globe,
  ArrowDown,
  ArrowUp,
  Activity,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AppStateData,
  ConnectionStatus,
  ServerNode,
  TrafficStats,
  VpnMode,
} from '../types';
import { CountryFlag } from './CountryFlag';

interface Props {
  state: AppStateData;
  status: ConnectionStatus;
  stats: TrafficStats;
  speedHistory: Array<{ up: number; down: number }>;
  onConnect: () => void;
  onDisconnect: () => void;
  onModeChange: (mode: VpnMode) => void;
  onGoToServers: () => void;
  onRelaunchAdmin: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let val = bytes;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatDuration(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function buildProtocolMeta(node: ServerNode): string {
  const parts: string[] = [node.protocol.toUpperCase()];
  if (node.protocol === 'hysteria2' && node.hysteria2) {
    if (node.hysteria2.obfs === 'salamander') parts.push('SALAMANDER');
    if (node.hysteria2.mport) parts.push(`HOP ${node.hysteria2.mport}`);
    if (node.hysteria2.downMbps || node.hysteria2.upMbps) {
      parts.push(`${node.hysteria2.downMbps || '∞'}↓/${node.hysteria2.upMbps || '∞'}↑`);
    }
  } else if (node.protocol === 'vless' && node.vless) {
    if (node.vless.network) parts.push(node.vless.network.toUpperCase());
    if (node.vless.security && node.vless.security !== 'none') {
      parts.push(node.vless.security.toUpperCase());
    }
  } else if (node.protocol === 'vmess' && node.vmess) {
    if (node.vmess.network) parts.push(node.vmess.network.toUpperCase());
    if (node.vmess.tls) parts.push('TLS');
  } else if (node.protocol === 'trojan' && node.trojan) {
    if (node.trojan.network) parts.push(node.trojan.network.toUpperCase());
    parts.push('TLS');
  }
  return parts.join(' · ');
}

export const DashboardTab: React.FC<Props> = ({
  state,
  status,
  stats,
  speedHistory,
  onConnect,
  onDisconnect,
  onModeChange,
  onGoToServers,
  onRelaunchAdmin,
}) => {
  const [elapsed, setElapsed] = useState('00:00:00');
  const [ipInfo, setIpInfo] = useState<{ ip: string; country?: string; city?: string; isp?: string } | null>(null);
  const [ipLoading, setIpLoading] = useState(false);

  const selectedServer: ServerNode | undefined =
    state.servers.find((s) => s.id === state.settings.selectedServerId) || state.servers[0];

  const isConnected = status.state === 'connected';
  const isConnecting = status.state === 'connecting';

  useEffect(() => {
    if (!isConnected || !status.connectedAt) {
      setElapsed('00:00:00');
      return;
    }
    const update = () => setElapsed(formatDuration(Date.now() - status.connectedAt!));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [isConnected, status.connectedAt]);

  const handleCheckIp = async () => {
    setIpLoading(true);
    try {
      const info = await window.aether.fetchExternalIp();
      setIpInfo(info);
    } finally {
      setIpLoading(false);
    }
  };

  const maxVal = Math.max(
    1024 * 50,
    ...speedHistory.map((p) => Math.max(p.down, p.up))
  );
  const buildPath = (key: 'down' | 'up') => {
    if (speedHistory.length < 2) return '';
    return speedHistory
      .map((p, idx) => {
        const x = (idx / (speedHistory.length - 1)) * 100;
        const y = 100 - Math.min(96, (p[key] / maxVal) * 92);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="h-full flex flex-col gap-4 overflow-y-auto pr-1">

      {status.error && (
        <div className="bg-red-950/40 border border-red-900/70 rounded-xl p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-red-200 text-xs">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="break-all">{status.error}</span>
          </div>
          {!status.isAdmin && state.settings.mode === 'tun' && (
            <button
              onClick={onRelaunchAdmin}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition cursor-pointer"
            >
              Запустить от админа
            </button>
          )}
        </div>
      )}

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-6">
        <div className="flex flex-col md:flex-row items-center gap-8">

          <div className="flex flex-col items-center gap-3.5 min-w-[190px]">
            <button
              onClick={isConnected || isConnecting ? onDisconnect : onConnect}
              disabled={!selectedServer && !isConnected}
              className={`w-32 h-32 rounded-full border-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isConnected
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 hover:bg-emerald-500/15'
                  : isConnecting
                  ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                  : 'bg-[#1b1b1f] border-zinc-700 text-zinc-200 hover:border-zinc-400 hover:bg-[#222227]'
              }`}
            >
              <Power className={`w-9 h-9 ${isConnecting ? 'animate-pulse' : ''}`} />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                {isConnected ? 'Стоп' : isConnecting ? 'Запуск' : 'Старт'}
              </span>
            </button>

            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isConnected
                      ? 'bg-emerald-500'
                      : isConnecting
                      ? 'bg-amber-500'
                      : 'bg-zinc-600'
                  }`}
                />
                <span className="text-sm font-semibold text-zinc-100">
                  {isConnected
                    ? 'Подключено'
                    : isConnecting
                    ? 'Подключение...'
                    : 'Отключено'}
                </span>
              </div>
              <div className="text-xs text-zinc-500 mt-0.5 font-mono">
                {isConnected ? elapsed : 'Готов к работе'}
              </div>
            </div>
          </div>

          <div className="flex-1 w-full flex flex-col gap-4">

            <div>
              <div className="text-[11px] font-medium text-zinc-500 mb-2 uppercase tracking-wider">
                Режим работы
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => onModeChange('tun')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    state.settings.mode === 'tun'
                      ? 'bg-[#1e1e23] border-zinc-400 text-white'
                      : 'bg-[#101012] border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-xs">
                      <ShieldCheck className="w-4 h-4 text-zinc-300" />
                      Полный VPN (TUN)
                    </span>
                    {!status.isAdmin && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                        Админ
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Весь трафик ПК, все игры и программы
                  </p>
                </button>

                <button
                  onClick={() => onModeChange('proxy')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    state.settings.mode === 'proxy'
                      ? 'bg-[#1e1e23] border-zinc-400 text-white'
                      : 'bg-[#101012] border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-xs">
                      <Globe className="w-4 h-4 text-zinc-300" />
                      Системный Прокси
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                      :{state.settings.proxyPort}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Без прав админа, HTTP + SOCKS5
                  </p>
                </button>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-zinc-500 mb-2 uppercase tracking-wider">
                Выбранная локация
              </div>
              <button
                onClick={onGoToServers}
                className="w-full p-3.5 rounded-xl bg-[#101012] hover:bg-[#1a1a1e] border border-zinc-800 hover:border-zinc-700 flex items-center justify-between gap-3 transition cursor-pointer text-left"
              >
                {selectedServer ? (
                  <div className="flex items-center gap-3 min-w-0">
                    <CountryFlag code={selectedServer.countryCode} size="lg" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-zinc-100 truncate">
                        {selectedServer.name}
                      </div>
                      <div className="text-[11px] text-amber-400/80 font-mono truncate mt-0.5">
                        {buildProtocolMeta(selectedServer)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-zinc-400">
                    Нет серверов — нажми, чтобы добавить подписку
                  </div>
                )}

                <div className="flex items-center gap-2.5 shrink-0">
                  {selectedServer?.latency != null && selectedServer.latency > 0 && (
                    <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {selectedServer.latency}ms
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">

        <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-3">
            <span className="flex items-center gap-1.5 font-medium">
              <Activity className="w-3.5 h-3.5 text-zinc-400" />
              Скорость
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              {stats.activeConnections} соед.
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] text-emerald-400">
                <ArrowDown className="w-3 h-3" /> Загрузка
              </div>
              <div className="text-base font-bold font-mono text-zinc-100 mt-0.5 truncate">
                {formatBytes(stats.downSpeed)}/s
              </div>
              <div className="text-[11px] text-zinc-500 font-mono mt-0.5 truncate">
                Всего: {formatBytes(stats.downTotal)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] text-zinc-300">
                <ArrowUp className="w-3 h-3" /> Отдача
              </div>
              <div className="text-base font-bold font-mono text-zinc-100 mt-0.5 truncate">
                {formatBytes(stats.upSpeed)}/s
              </div>
              <div className="text-[11px] text-zinc-500 font-mono mt-0.5 truncate">
                Всего: {formatBytes(stats.upTotal)}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="font-medium">График трафика</span>
            <div className="flex items-center gap-2.5 text-[10px]">
              <span className="text-emerald-400">● Down</span>
              <span className="text-zinc-400">● Up</span>
            </div>
          </div>
          <div className="h-16 w-full bg-[#0e0e11] rounded-xl overflow-hidden border border-zinc-800/80 p-1">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
              {speedHistory.length >= 2 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                    points={buildPath('down')}
                  />
                  <polyline
                    fill="none"
                    stroke="#a1a1aa"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    points={buildPath('up')}
                  />
                </>
              )}
            </svg>
          </div>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="font-medium">Внешний IP</span>
            <button
              onClick={handleCheckIp}
              disabled={ipLoading}
              className="text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${ipLoading ? 'animate-spin' : ''}`} />
              Проверить
            </button>
          </div>
          {ipInfo ? (
            <div>
              <div className="text-sm font-bold font-mono text-zinc-100">{ipInfo.ip}</div>
              <div className="text-xs text-zinc-400 truncate mt-0.5">
                {ipInfo.country} {ipInfo.city ? `• ${ipInfo.city}` : ''}
              </div>
              <div className="text-[11px] text-zinc-500 truncate">{ipInfo.isp}</div>
            </div>
          ) : (
            <div className="text-xs text-zinc-500 py-1.5">
              Нажми «Проверить», чтобы узнать текущий внешний IP и страну выхода.
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-[#141417] border border-zinc-800/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
          <span>
            Раздельное туннелирование:{' '}
            <strong className="text-zinc-200 font-medium">
              {state.rules.appSplitMode === 'all'
                ? 'Все приложения через VPN'
                : state.rules.appSplitMode === 'exclude'
                ? `Исключено приложений: ${state.rules.apps.filter((a) => a.enabled).length}`
                : `VPN только для ${state.rules.apps.filter((a) => a.enabled).length} прил.`}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {state.rules.bypassRussia && (
            <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[11px]">
              РФ напрямую
            </span>
          )}
          {state.rules.bypassLan && (
            <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[11px]">
              LAN напрямую
            </span>
          )}
          {state.rules.blockAds && (
            <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[11px]">
              AdBlock
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
