import React, { useEffect, useState } from 'react';
import { Flame, Network, Laptop, RefreshCw, Save, Shield } from 'lucide-react';
import { AppSettings } from '../types';

interface Props {
  settings: AppSettings;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const DEFAULT_HY2 = {
  overrideBandwidth: false,
  upMbps: 50,
  downMbps: 200,
  defaultHopInterval: '30s',
  allowInsecureFallback: false,
};

export const SettingsTab: React.FC<Props> = ({ settings, onNotify }) => {
  const normalize = (s: AppSettings): AppSettings => ({
    ...s,
    hysteria2: { ...DEFAULT_HY2, ...(s?.hysteria2 || {}) },
  });

  const [local, setLocal] = useState<AppSettings>(() => normalize(settings));

  useEffect(() => {
    if (settings) {
      setLocal(normalize(settings));
    }
  }, [settings]);

  const handleSave = async () => {
    try {
      await window.aether.updateSettings(local);
      onNotify('Настройки сохранены', 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Ошибка сохранения настроек', 'error');
    }
  };

  const regenerateHwid = () => {
    const arr = new Uint8Array(16);
    window.crypto.getRandomValues(arr);
    const hex = Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    setLocal((prev) => ({ ...prev, deviceHwid: hex }));
  };

  const hy2 = local.hysteria2 || DEFAULT_HY2;

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4">

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-5">
        <div className="flex items-center gap-2 mb-1">
          <Flame className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-zinc-100">Hysteria2 — Тюнинг скорости и обхода</h3>
        </div>
        <p className="text-xs text-zinc-500 mb-4">
          Глобальные параметры для всех Hysteria2-серверов (Brutal congestion control, Port Hopping и TLS).
        </p>

        <div className="space-y-3 text-xs">
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#101012] border border-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={hy2.overrideBandwidth}
              onChange={(e) =>
                setLocal({
                  ...local,
                  hysteria2: { ...hy2, overrideBandwidth: e.target.checked },
                })
              }
              className="accent-zinc-200 w-3.5 h-3.5"
            />
            <div>
              <div className="font-medium text-zinc-100">
                Принудительно задавать скорость (up_mbps / down_mbps)
              </div>
              <div className="text-[11px] text-zinc-500">
                Помогает выжать максимум скорости на каналах с потерями пакетов
              </div>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-zinc-400 mb-1">Отдача (up_mbps)</label>
              <input
                type="number"
                disabled={!hy2.overrideBandwidth}
                value={hy2.upMbps}
                onChange={(e) =>
                  setLocal({
                    ...local,
                    hysteria2: { ...hy2, upMbps: Number(e.target.value) || 50 },
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Загрузка (down_mbps)</label>
              <input
                type="number"
                disabled={!hy2.overrideBandwidth}
                value={hy2.downMbps}
                onChange={(e) =>
                  setLocal({
                    ...local,
                    hysteria2: { ...hy2, downMbps: Number(e.target.value) || 200 },
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Интервал Port Hopping</label>
              <input
                value={hy2.defaultHopInterval}
                onChange={(e) =>
                  setLocal({
                    ...local,
                    hysteria2: { ...hy2, defaultHopInterval: e.target.value },
                  })
                }
                placeholder="30s"
                className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#101012] border border-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={hy2.allowInsecureFallback}
              onChange={(e) =>
                setLocal({
                  ...local,
                  hysteria2: { ...hy2, allowInsecureFallback: e.target.checked },
                })
              }
              className="accent-zinc-200 w-3.5 h-3.5"
            />
            <span className="text-zinc-200">
              Разрешить самоподписные сертификаты (Allow Insecure) для всех Hysteria-узлов
            </span>
          </label>
        </div>
      </div>

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Network className="w-4 h-4 text-zinc-400" />
          <h3 className="text-sm font-semibold text-zinc-100">Сеть, TUN и DNS</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-zinc-400 mb-1">Порт локального прокси (HTTP + SOCKS5)</label>
            <input
              type="number"
              value={local.proxyPort}
              onChange={(e) => setLocal({ ...local, proxyPort: Number(e.target.value) || 2080 })}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">Стек TUN-адаптера</label>
            <select
              value={local.tunStack}
              onChange={(e) => setLocal({ ...local, tunStack: e.target.value as AppSettings['tunStack'] })}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white"
            >
              <option value="mixed">Mixed (Рекомендуется)</option>
              <option value="gvisor">gVisor (Максимальная совместимость)</option>
              <option value="system">System (Максимальная скорость)</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">Удалённый DNS (через VPN)</label>
            <input
              value={local.dnsServer}
              onChange={(e) => setLocal({ ...local, dnsServer: e.target.value })}
              placeholder="8.8.8.8 или https://1.1.1.1/dns-query"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">Прямой DNS (для сайтов РФ / Direct)</label>
            <input
              value={local.directDnsServer}
              onChange={(e) => setLocal({ ...local, directDnsServer: e.target.value })}
              placeholder="local (системный DNS Windows)"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#141417] border border-zinc-800/90 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Laptop className="w-4 h-4 text-zinc-400" />
          <h3 className="text-sm font-semibold text-zinc-100">Windows и маскировка устройства</h3>
        </div>
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="p-3 rounded-xl bg-[#101012] border border-zinc-800 flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={local.startWithWindows}
                onChange={(e) => setLocal({ ...local, startWithWindows: e.target.checked })}
                className="accent-zinc-200 w-3.5 h-3.5"
              />
              <span className="text-zinc-200">Автозапуск с Windows</span>
            </label>

            <label className="p-3 rounded-xl bg-[#101012] border border-zinc-800 flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={local.autoConnect}
                onChange={(e) => setLocal({ ...local, autoConnect: e.target.checked })}
                className="accent-zinc-200 w-3.5 h-3.5"
              />
              <span className="text-zinc-200">Автоподключение</span>
            </label>

            <label className="p-3 rounded-xl bg-[#101012] border border-zinc-800 flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={local.minimizeToTray}
                onChange={(e) => setLocal({ ...local, minimizeToTray: e.target.checked })}
                className="accent-zinc-200 w-3.5 h-3.5"
              />
              <span className="text-zinc-200">Сворачивать в трей</span>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-zinc-400 mb-1">
              <Shield className="w-3.5 h-3.5" />
              HWID устройства (для подписок Incy / Happ)
            </label>
            <div className="flex gap-2">
              <input
                value={local.deviceHwid || ''}
                onChange={(e) => setLocal({ ...local, deviceHwid: e.target.value })}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
              />
              <button
                onClick={regenerateHwid}
                className="px-3 py-2 rounded-lg bg-[#1b1b1f] hover:bg-[#232328] border border-zinc-800 text-zinc-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Новый
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pb-2">
        <button
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" /> Сохранить настройки
        </button>
      </div>
    </div>
  );
};
