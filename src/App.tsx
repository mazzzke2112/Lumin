import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Server,
  SlidersHorizontal,
  Settings,
  Terminal,
  Minus,
  Square,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  AppStateData,
  ConnectionStatus,
  LogEntry,
  TrafficStats,
  VpnMode,
} from './types';
import { DashboardTab } from './components/DashboardTab';
import { ServersTab } from './components/ServersTab';
import { RulesTab } from './components/RulesTab';
import { SettingsTab } from './components/SettingsTab';
import { LogsTab } from './components/LogsTab';

type TabId = 'dashboard' | 'servers' | 'rules' | 'settings' | 'logs';

class TabErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err?.message || String(err) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 rounded-xl bg-red-950/30 border border-red-900/60 text-red-200 text-xs">
          <div className="font-semibold mb-1">Ошибка отображения вкладки</div>
          <div className="font-mono text-red-300/80">{this.state.message}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [state, setState] = useState<AppStateData | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>({
    state: 'disconnected',
    mode: 'proxy',
    serverId: null,
    serverName: null,
    protocol: null,
    connectedAt: null,
    isAdmin: false,
  });
  const [stats, setStats] = useState<TrafficStats>({
    upSpeed: 0,
    downSpeed: 0,
    upTotal: 0,
    downTotal: 0,
    activeConnections: 0,
  });
  const [speedHistory, setSpeedHistory] = useState<Array<{ up: number; down: number }>>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    Promise.all([
      window.aether.getState(),
      window.aether.getStatus(),
      window.aether.getLogs(),
    ]).then(([st, vpnSt, initialLogs]) => {
      setState(st);
      setStatus(vpnSt);
      setLogs(initialLogs);
    });

    const offState = window.aether.onStateChange((s) => setState(s));
    const offStatus = window.aether.onStatusChange((s) => setStatus(s));
    const offStats = window.aether.onStats((st) => {
      setStats(st);
      setSpeedHistory((prev) => [...prev.slice(-29), { up: st.upSpeed, down: st.downSpeed }]);
    });
    const offLog = window.aether.onLog((entry) => {
      setLogs((prev) => [...prev.slice(-499), entry]);
    });

    return () => {
      offState();
      offStatus();
      offStats();
      offLog();
    };
  }, []);

  const handleConnect = async () => {
    try {
      await window.aether.connect();
    } catch (err: any) {
      notify(err?.message || 'Ошибка подключения', 'error');
    }
  };

  const handleDisconnect = async () => {
    await window.aether.disconnect();
  };

  const handleModeChange = async (mode: VpnMode) => {
    if (!state) return;
    await window.aether.updateSettings({ mode });
    if (status.state === 'connected') {
      try {
        await window.aether.connect();
      } catch (err: any) {
        notify(err?.message || 'Не удалось переключить режим', 'error');
      }
    }
  };

  const handleRelaunchAdmin = async () => {
    const ok = await window.aether.relaunchAsAdmin();
    if (!ok) {
      notify('Запуск от имени администратора отменён', 'error');
    }
  };

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Главная', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'servers',
      label: 'Серверы',
      icon: <Server className="w-4 h-4" />,
      badge: state?.servers.length || 0,
    },
    {
      id: 'rules',
      label: 'Правила и приложения',
      icon: <SlidersHorizontal className="w-4 h-4" />,
    },
    { id: 'settings', label: 'Настройки', icon: <Settings className="w-4 h-4" /> },
    { id: 'logs', label: 'Логи', icon: <Terminal className="w-4 h-4" /> },
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0c0c0e] text-zinc-100 overflow-hidden select-none">

      <header className="h-11 bg-[#101013] border-b border-zinc-800/90 flex items-center justify-between px-4 drag-region shrink-0">
        <div className="flex items-center gap-2.5">

          <div className="w-5 h-5 rounded-md bg-zinc-100 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-[#0c0c0e]" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-zinc-100">Lumin</span>
        </div>

        <div className="flex items-center gap-2 no-drag">
          {status.isAdmin ? (
            <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Админ (TUN готов)
            </span>
          ) : (
            <button
              onClick={handleRelaunchAdmin}
              className="text-[11px] px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition cursor-pointer"
            >
              Запустить от админа (TUN)
            </button>
          )}

          <div className="w-px h-4 bg-zinc-800 mx-1" />

          <button
            onClick={() => window.aether.minimize()}
            className="w-8 h-7 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => window.aether.maximize()}
            className="w-8 h-7 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            onClick={() => window.aether.close()}
            className="w-8 h-7 rounded-md hover:bg-red-600 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">

        <aside className="w-56 bg-[#101013] border-r border-zinc-800/90 p-3 flex flex-col justify-between shrink-0">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#1f1f24] text-white'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#17171b]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={active ? 'text-white' : 'text-zinc-500'}>
                      {item.icon}
                    </span>
                    {item.label}
                  </span>
                  {item.badge != null && item.badge > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-3 rounded-xl bg-[#141417] border border-zinc-800/90 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  status.state === 'connected'
                    ? 'bg-emerald-500'
                    : status.state === 'connecting'
                    ? 'bg-amber-500'
                    : 'bg-zinc-600'
                }`}
              />
              <span className="font-medium text-zinc-200 truncate">
                {status.state === 'connected'
                  ? status.serverName || 'Подключено'
                  : status.state === 'connecting'
                  ? 'Подключение...'
                  : 'Отключено'}
              </span>
            </div>
            <div className="text-[10px] text-zinc-500 mt-1 flex items-center justify-between">
              <span>Режим: {state?.settings.mode === 'tun' ? 'TUN' : 'Proxy'}</span>
              {status.protocol && (
                <span className="uppercase text-zinc-300 font-mono">{status.protocol}</span>
              )}
            </div>
          </div>
        </aside>

        <main className="flex-1 p-5 overflow-hidden relative">
          {!state ? (
            <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
              Загрузка Lumin...
            </div>
          ) : (
            <TabErrorBoundary key={tab}>
              {tab === 'dashboard' && (
                <DashboardTab
                  state={state}
                  status={status}
                  stats={stats}
                  speedHistory={speedHistory}
                  onConnect={handleConnect}
                  onDisconnect={handleDisconnect}
                  onModeChange={handleModeChange}
                  onGoToServers={() => setTab('servers')}
                  onRelaunchAdmin={handleRelaunchAdmin}
                />
              )}
              {tab === 'servers' && (
                <ServersTab state={state} status={status} onNotify={notify} />
              )}
              {tab === 'rules' && (
                <RulesTab rules={state.rules} onNotify={notify} />
              )}
              {tab === 'settings' && (
                <SettingsTab settings={state.settings} onNotify={notify} />
              )}
              {tab === 'logs' && (
                <LogsTab
                  logs={logs}
                  onClear={async () => {
                    await window.aether.clearLogs();
                    setLogs([]);
                  }}
                />
              )}
            </TabErrorBoundary>
          )}

          {toast && (
            <div
              className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-medium border transition ${
                toast.type === 'error'
                  ? 'bg-red-950 border-red-800 text-red-200'
                  : 'bg-[#18181b] border-zinc-700 text-zinc-100'
              }`}
            >
              {toast.msg}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
