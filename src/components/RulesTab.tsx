import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  FolderOpen,
  ListChecks,
  Plus,
  Trash2,
  Search,
  X,
  Save,
  Shield,
  Globe,
  Ban,
} from 'lucide-react';
import { AppRuleEntry, AppSplitMode, RoutingRules, RunningProcess } from '../types';

interface Props {
  rules: RoutingRules;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const RulesTab: React.FC<Props> = ({ rules, onNotify }) => {
  const [localRules, setLocalRules] = useState<RoutingRules>(rules);
  const [manualApp, setManualApp] = useState('');
  const [showProcModal, setShowProcModal] = useState(false);
  const [processes, setProcesses] = useState<RunningProcess[]>([]);
  const [procSearch, setProcSearch] = useState('');
  const [procLoading, setProcLoading] = useState(false);

  const [directText, setDirectText] = useState((rules.directDomains || []).join('\n'));
  const [proxyText, setProxyText] = useState((rules.proxyDomains || []).join('\n'));
  const [blockText, setBlockText] = useState((rules.blockDomains || []).join('\n'));

  useEffect(() => {
    setLocalRules(rules);
    setDirectText((rules.directDomains || []).join('\n'));
    setProxyText((rules.proxyDomains || []).join('\n'));
    setBlockText((rules.blockDomains || []).join('\n'));
  }, [rules]);

  const persistRules = async (next: RoutingRules, msg?: string) => {
    setLocalRules(next);
    await window.aether.updateRules(next);
    if (msg) onNotify(msg, 'success');
  };

  const handleModeChange = (appSplitMode: AppSplitMode) => {
    persistRules({ ...localRules, appSplitMode });
  };

  const addAppEntries = (entries: Array<{ name: string; path?: string }>) => {
    const existingNames = new Set(localRules.apps.map((a) => a.name.toLowerCase()));
    const toAdd: AppRuleEntry[] = [];
    for (const e of entries) {
      const cleanName = e.name.trim();
      if (!cleanName || existingNames.has(cleanName.toLowerCase())) continue;
      existingNames.add(cleanName.toLowerCase());
      toAdd.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: cleanName.endsWith('.exe') ? cleanName : `${cleanName}.exe`,
        path: e.path || undefined,
        enabled: true,
      });
    }
    if (toAdd.length > 0) {
      persistRules(
        { ...localRules, apps: [...toAdd, ...localRules.apps] },
        `Добавлено приложений: ${toAdd.length}`
      );
    }
  };

  const handlePickExe = async () => {
    const picked = await window.aether.pickExecutable();
    if (picked.length > 0) addAppEntries(picked);
  };

  const handleOpenProcessPicker = async () => {
    setShowProcModal(true);
    setProcLoading(true);
    try {
      const list = await window.aether.listProcesses();
      setProcesses(list);
    } finally {
      setProcLoading(false);
    }
  };

  const handleAddManualApp = () => {
    if (!manualApp.trim()) return;
    addAppEntries([{ name: manualApp.trim() }]);
    setManualApp('');
  };

  const toggleApp = (id: string) => {
    persistRules({
      ...localRules,
      apps: localRules.apps.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    });
  };

  const removeApp = (id: string) => {
    persistRules({
      ...localRules,
      apps: localRules.apps.filter((a) => a.id !== id),
    });
  };

  const handleSaveLists = () => {
    const splitLines = (txt: string) =>
      txt
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    persistRules(
      {
        ...localRules,
        directDomains: splitLines(directText),
        proxyDomains: splitLines(proxyText),
        blockDomains: splitLines(blockText),
      },
      'Списки доменов сохранены (переподключи VPN для применения)'
    );
  };

  const filteredProcs = processes.filter((p) => {
    if (!procSearch.trim()) return true;
    const q = procSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.title && p.title.toLowerCase().includes(q)) ||
      (p.path && p.path.toLowerCase().includes(q))
    );
  });

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4">

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <AppWindow className="w-4 h-4 text-zinc-400" />
            Исключения приложений (Split Tunneling)
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Работает точнее всего в режиме Полный VPN (TUN). Выбери, какие программы пускать в обход или через VPN.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
          {[
            { id: 'all' as AppSplitMode, title: 'Все приложения', desc: 'Весь трафик идёт через VPN' },
            { id: 'exclude' as AppSplitMode, title: 'Исключить выбранные', desc: 'VPN для всех, КРОМЕ списка' },
            { id: 'include' as AppSplitMode, title: 'Только выбранные', desc: 'VPN ТОЛЬКО для списка' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => handleModeChange(m.id)}
              className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                localRules.appSplitMode === m.id
                  ? 'bg-[#1e1e23] border-zinc-400 text-white'
                  : 'bg-[#101012] border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="text-xs font-semibold">{m.title}</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">{m.desc}</div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            onClick={handleOpenProcessPicker}
            className="px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
          >
            <ListChecks className="w-3.5 h-3.5" /> Из запущенных процессов
          </button>
          <button
            onClick={handlePickExe}
            className="px-3 py-2 rounded-lg bg-[#1b1b1f] hover:bg-[#232328] text-zinc-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer border border-zinc-800 transition"
          >
            <FolderOpen className="w-3.5 h-3.5 text-zinc-400" /> Выбрать .exe
          </button>

          <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
            <input
              value={manualApp}
              onChange={(e) => setManualApp(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddManualApp()}
              placeholder="steam.exe, discord.exe..."
              className="flex-1 px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
            <button
              onClick={handleAddManualApp}
              className="px-3 py-2 rounded-lg bg-[#1b1b1f] hover:bg-[#232328] border border-zinc-800 text-zinc-200 text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {localRules.apps.length === 0 ? (
          <div className="text-xs text-zinc-500 py-5 text-center border border-dashed border-zinc-800 rounded-xl">
            Список приложений пуст.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
            {localRules.apps.map((app) => (
              <div
                key={app.id}
                className="p-2.5 rounded-xl bg-[#101012] border border-zinc-800 flex items-center justify-between gap-2"
              >
                <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={app.enabled}
                    onChange={() => toggleApp(app.id)}
                    className="accent-zinc-200 w-3.5 h-3.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-100 truncate">{app.name}</div>
                    {app.path && <div className="text-[10px] text-zinc-500 truncate">{app.path}</div>}
                  </div>
                </label>
                <button
                  onClick={() => removeApp(app.id)}
                  className="p-1.5 rounded-md hover:bg-red-950/60 text-zinc-500 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-5">
        <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-zinc-400" />
          Быстрые правила
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          <label className="p-3 rounded-xl bg-[#101012] border border-zinc-800 flex items-start gap-2.5 cursor-pointer hover:border-zinc-700">
            <input
              type="checkbox"
              checked={localRules.bypassRussia}
              onChange={(e) => persistRules({ ...localRules, bypassRussia: e.target.checked })}
              className="accent-zinc-200 w-3.5 h-3.5 mt-0.5"
            />
            <div>
              <div className="font-medium text-zinc-100">Сайты РФ напрямую</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">.ru, .рф, банки, VK, Ozon, WB</div>
            </div>
          </label>

          <label className="p-3 rounded-xl bg-[#101012] border border-zinc-800 flex items-start gap-2.5 cursor-pointer hover:border-zinc-700">
            <input
              type="checkbox"
              checked={localRules.bypassLan}
              onChange={(e) => persistRules({ ...localRules, bypassLan: e.target.checked })}
              className="accent-zinc-200 w-3.5 h-3.5 mt-0.5"
            />
            <div>
              <div className="font-medium text-zinc-100">Локальная сеть напрямую</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">Роутер, NAS, 192.168.x.x</div>
            </div>
          </label>

          <label className="p-3 rounded-xl bg-[#101012] border border-zinc-800 flex items-start gap-2.5 cursor-pointer hover:border-zinc-700">
            <input
              type="checkbox"
              checked={localRules.blockAds}
              onChange={(e) => persistRules({ ...localRules, blockAds: e.target.checked })}
              className="accent-zinc-200 w-3.5 h-3.5 mt-0.5"
            />
            <div>
              <div className="font-medium text-zinc-100">Блокировка рекламы</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">Основные рекламные домены</div>
            </div>
          </label>
        </div>
      </div>

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Globe className="w-4 h-4 text-zinc-400" />
              Списки доменов
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">По одному домену на строку</p>
          </div>
          <button
            onClick={handleSaveLists}
            className="px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Сохранить
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-emerald-400 font-medium mb-1.5">Напрямую (Direct)</label>
            <textarea
              rows={5}
              value={directText}
              onChange={(e) => setDirectText(e.target.value)}
              placeholder={"example.ru\nlocal.dev"}
              className="w-full p-2.5 rounded-lg bg-[#0c0c0e] border border-zinc-800 font-mono text-zinc-100 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div>
            <label className="block text-zinc-200 font-medium mb-1.5">Через VPN (Proxy)</label>
            <textarea
              rows={5}
              value={proxyText}
              onChange={(e) => setProxyText(e.target.value)}
              placeholder={"youtube.com\ndiscord.com"}
              className="w-full p-2.5 rounded-lg bg-[#0c0c0e] border border-zinc-800 font-mono text-zinc-100 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-red-400 font-medium mb-1.5">
              <Ban className="w-3 h-3" /> Заблокировать
            </label>
            <textarea
              rows={5}
              value={blockText}
              onChange={(e) => setBlockText(e.target.value)}
              placeholder={"ads.example.com"}
              className="w-full p-2.5 rounded-lg bg-[#0c0c0e] border border-zinc-800 font-mono text-zinc-100 focus:outline-none focus:border-zinc-600"
            />
          </div>
        </div>
      </div>

      {showProcModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[80vh] flex flex-col rounded-2xl bg-[#141417] border border-zinc-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Запущенные процессы Windows</h3>
              <button
                onClick={() => setShowProcModal(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={procSearch}
                onChange={(e) => setProcSearch(e.target.value)}
                placeholder="Поиск процесса (chrome, telegram, steam...)"
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-600"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {procLoading ? (
                <div className="text-center py-10 text-xs text-zinc-400">Загружаю процессы...</div>
              ) : (
                filteredProcs.map((p) => (
                  <button
                    key={`${p.name}-${p.path}`}
                    onClick={() => {
                      addAppEntries([{ name: p.name, path: p.path }]);
                      setShowProcModal(false);
                    }}
                    className="w-full p-2.5 rounded-xl bg-[#101012] hover:bg-[#1c1c21] border border-zinc-800 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-100">{p.name}</span>
                      {p.title && (
                        <span className="text-[10px] text-zinc-400 truncate max-w-[220px]">
                          {p.title}
                        </span>
                      )}
                    </div>
                    {p.path && <div className="text-[10px] text-zinc-500 truncate mt-0.5">{p.path}</div>}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
