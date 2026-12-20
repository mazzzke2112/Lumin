import React, { useMemo, useState } from 'react';
import {
  Plus,
  RefreshCw,
  Trash2,
  Zap,
  Search,
  Globe,
  Link2,
  Flame,
  Edit3,
  Check,
  X,
  Info,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import {
  AppStateData,
  ConnectionStatus,
  ProtocolType,
  ServerNode,
  SpoofProfile,
} from '../types';
import { CountryFlag } from './CountryFlag';

interface Props {
  state: AppStateData;
  status: ConnectionStatus;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function formatGb(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 GB';
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

function formatExpire(unixSec?: number): string {
  if (!unixSec || unixSec <= 0) return 'Безлимит';
  const d = new Date(unixSec * 1000);
  return d.toLocaleDateString('ru-RU');
}

function buildProtocolMeta(node: ServerNode): string {
  const parts: string[] = [node.protocol.toUpperCase()];
  if (node.protocol === 'hysteria2' && node.hysteria2) {
    if (node.hysteria2.obfs === 'salamander') parts.push('SALAMANDER');
    if (node.hysteria2.mport) parts.push(`HOP ${node.hysteria2.mport}`);
    if (node.hysteria2.downMbps || node.hysteria2.upMbps) {
      parts.push(`${node.hysteria2.downMbps || '∞'}↓/${node.hysteria2.upMbps || '∞'}↑ Mbps`);
    }
  } else if (node.protocol === 'hysteria' && node.hysteria) {
    if (node.hysteria.obfs) parts.push('OBFS');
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
  } else if (node.protocol === 'tuic') {
    parts.push('QUIC');
  }
  return parts.join(' · ');
}

const PROTOCOL_FILTERS: Array<{ id: 'all' | ProtocolType; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'hysteria2', label: 'Hysteria2' },
  { id: 'hysteria', label: 'Hysteria v1' },
  { id: 'vless', label: 'VLESS' },
  { id: 'vmess', label: 'VMess' },
  { id: 'trojan', label: 'Trojan' },
  { id: 'shadowsocks', label: 'SS' },
  { id: 'tuic', label: 'TUIC' },
];

export const ServersTab: React.FC<Props> = ({ state, status, onNotify }) => {
  const [search, setSearch] = useState('');
  const [protoFilter, setProtoFilter] = useState<'all' | ProtocolType>('all');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [pingingAll, setPingingAll] = useState(false);
  const [updatingSubId, setUpdatingSubId] = useState<string | null>(null);

  // Add Subscription Modal
  const [showSubModal, setShowSubModal] = useState(false);
  const [subUrl, setSubUrl] = useState('');
  const [subName, setSubName] = useState('');
  const [spoofProfile, setSpoofProfile] = useState<SpoofProfile>('auto');
  const [customUA, setCustomUA] = useState('');
  const [sendHwid, setSendHwid] = useState(true);
  const [subLoading, setSubLoading] = useState(false);

  // Paste URI Modal
  const [showUriModal, setShowUriModal] = useState(false);
  const [uriText, setUriText] = useState('');

  // Hysteria2 Builder / Editor Modal
  const [showHy2Modal, setShowHy2Modal] = useState(false);
  const [editingHy2Id, setEditingHy2Id] = useState<string | null>(null);
  const [hy2Name, setHy2Name] = useState('');
  const [hy2Server, setHy2Server] = useState('');
  const [hy2Port, setHy2Port] = useState('443');
  const [hy2Password, setHy2Password] = useState('');
  const [hy2Obfs, setHy2Obfs] = useState<'salamander' | ''>('');
  const [hy2ObfsPass, setHy2ObfsPass] = useState('');
  const [hy2Mport, setHy2Mport] = useState('');
  const [hy2HopInterval, setHy2HopInterval] = useState('30s');
  const [hy2UpMbps, setHy2UpMbps] = useState('50');
  const [hy2DownMbps, setHy2DownMbps] = useState('200');
  const [hy2Sni, setHy2Sni] = useState('');
  const [hy2Alpn, setHy2Alpn] = useState('h3');
  const [hy2Insecure, setHy2Insecure] = useState(false);

  const activeSub =
    subFilter !== 'all'
      ? state.subscriptions.find((s) => s.id === subFilter)
      : state.subscriptions[0];

  const openHy2Modal = (node?: ServerNode) => {
    if (node && node.hysteria2) {
      setEditingHy2Id(node.id);
      setHy2Name(node.name);
      setHy2Server(node.server);
      setHy2Port(String(node.port));
      setHy2Password(node.hysteria2.password || '');
      setHy2Obfs(node.hysteria2.obfs || '');
      setHy2ObfsPass(node.hysteria2.obfsPassword || '');
      setHy2Mport(node.hysteria2.mport || '');
      setHy2HopInterval(node.hysteria2.hopInterval || '30s');
      setHy2UpMbps(node.hysteria2.upMbps ? String(node.hysteria2.upMbps) : '');
      setHy2DownMbps(node.hysteria2.downMbps ? String(node.hysteria2.downMbps) : '');
      setHy2Sni(node.hysteria2.sni || '');
      setHy2Alpn(node.hysteria2.alpn?.join(',') || 'h3');
      setHy2Insecure(Boolean(node.hysteria2.insecure));
    } else {
      setEditingHy2Id(null);
      setHy2Name('');
      setHy2Server('');
      setHy2Port('443');
      setHy2Password('');
      setHy2Obfs('');
      setHy2ObfsPass('');
      setHy2Mport('');
      setHy2HopInterval('30s');
      setHy2UpMbps('50');
      setHy2DownMbps('200');
      setHy2Sni('');
      setHy2Alpn('h3');
      setHy2Insecure(false);
    }
    setShowHy2Modal(true);
  };

  const handleSaveHy2 = async () => {
    if (!hy2Server.trim() || !hy2Password.trim()) {
      onNotify('Укажи адрес сервера и пароль Hysteria2', 'error');
      return;
    }
    const existing = editingHy2Id ? state.servers.find((s) => s.id === editingHy2Id) : undefined;
    const node: ServerNode = {
      id: existing?.id || '',
      subscriptionId: existing?.subscriptionId || 'manual',
      name: hy2Name.trim() || `Hysteria2 ${hy2Server.trim()}`,
      protocol: 'hysteria2',
      server: hy2Server.trim(),
      port: Number(hy2Port) || 443,
      countryCode: existing?.countryCode,
      hysteria2: {
        password: hy2Password.trim(),
        obfs: hy2Obfs,
        obfsPassword: hy2Obfs === 'salamander' ? hy2ObfsPass.trim() : undefined,
        mport: hy2Mport.trim() || undefined,
        hopInterval: hy2HopInterval.trim() || '30s',
        upMbps: Number(hy2UpMbps) || undefined,
        downMbps: Number(hy2DownMbps) || undefined,
        sni: hy2Sni.trim() || undefined,
        alpn: hy2Alpn
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        insecure: hy2Insecure,
      },
    };
    await window.aether.saveServerNode(node);
    setShowHy2Modal(false);
    onNotify(editingHy2Id ? 'Hysteria2-сервер обновлён' : 'Hysteria2-сервер добавлен', 'success');
  };

  const handleAddSub = async () => {
    if (!subUrl.trim()) {
      onNotify('Вставь ссылку на подписку', 'error');
      return;
    }
    setSubLoading(true);
    try {
      const res = await window.aether.addSubscription({
        name: subName.trim() || undefined,
        url: subUrl.trim(),
        spoofProfile,
        customUserAgent: customUA.trim() || undefined,
        sendHwid,
        autoUpdateHours: 12,
      });
      setShowSubModal(false);
      setSubUrl('');
      setSubName('');
      onNotify(
        `Подписка добавлена: ${res.addedServers} серверов (${res.subscription.detectedProfile})`,
        'success'
      );
    } catch (err: any) {
      onNotify(err?.message || 'Ошибка загрузки подписки', 'error');
    } finally {
      setSubLoading(false);
    }
  };

  const handleUpdateSub = async (subId: string) => {
    setUpdatingSubId(subId);
    try {
      const res = await window.aether.updateSubscription(subId);
      onNotify(`Обновлено: ${res.serverCount} серверов (${res.detectedProfile})`, 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Ошибка обновления', 'error');
    } finally {
      setUpdatingSubId(null);
    }
  };

  const handleAddUri = async () => {
    try {
      const res = await window.aether.addManualUri(uriText);
      setShowUriModal(false);
      setUriText('');
      onNotify(`Добавлено серверов: ${res.count}`, 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Ошибка парсинга ссылки', 'error');
    }
  };

  const handlePingAll = async () => {
    setPingingAll(true);
    try {
      await window.aether.pingAllServers();
      onNotify('Пинг всех серверов завершён', 'success');
    } finally {
      setPingingAll(false);
    }
  };

  const handleSelectFastest = async () => {
    const hasPings = state.servers.some((s) => typeof s.latency === 'number' && s.latency > 0);
    if (!hasPings) {
      setPingingAll(true);
      try {
        await window.aether.pingAllServers();
      } finally {
        setPingingAll(false);
      }
    }
    const id = await window.aether.selectFastestServer();
    if (id) {
      onNotify('Выбран самый быстрый сервер', 'success');
    } else {
      onNotify('Не удалось определить самый быстрый сервер', 'error');
    }
  };

  const filteredServers = useMemo(() => {
    return state.servers.filter((s) => {
      if (protoFilter !== 'all' && s.protocol !== protoFilter) return false;
      if (subFilter !== 'all' && s.subscriptionId !== subFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.server.toLowerCase().includes(q) ||
          s.protocol.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.servers, protoFilter, subFilter, search]);

  // Aggregate provider info banner (announce + infoNotices from active subscription)
  const bannerLines: string[] = [];
  if (activeSub?.announce) {
    bannerLines.push(...activeSub.announce.split(/\r?\n/).filter((l) => l.trim()));
  }
  if (activeSub?.infoNotices && activeSub.infoNotices.length > 0) {
    for (const n of activeSub.infoNotices) {
      if (!bannerLines.some((b) => b.includes(n))) {
        bannerLines.push(n);
      }
    }
  }

  return (
    <div className="h-full flex flex-col gap-3.5 overflow-hidden">

      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSubModal(true)}
            className="px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Подписка
          </button>
          <button
            onClick={() => openHy2Modal()}
            className="px-3 py-2 rounded-lg bg-[#18181b] hover:bg-[#222226] text-zinc-200 border border-zinc-800 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" /> Hysteria2
          </button>
          <button
            onClick={() => setShowUriModal(true)}
            className="px-3 py-2 rounded-lg bg-[#18181b] hover:bg-[#222226] text-zinc-300 border border-zinc-800 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-zinc-400" /> Вставить ссылку
          </button>
        </div>

        <button
          onClick={handlePingAll}
          disabled={pingingAll || state.servers.length === 0}
          className="px-3 py-2 rounded-lg bg-[#18181b] hover:bg-[#222226] text-zinc-200 border border-zinc-800 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40"
        >
          <Zap className={`w-3.5 h-3.5 text-amber-400 ${pingingAll ? 'animate-pulse' : ''}`} />
          {pingingAll ? 'Пингую...' : 'Пинг всех'}
        </button>
      </div>

      {bannerLines.length > 0 && (
        <div className="rounded-xl bg-[#161512] border border-amber-500/25 px-3.5 py-2.5 text-xs text-zinc-300 shrink-0">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              {bannerLines.map((line, i) => (
                <div key={i} className="leading-snug break-words">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {state.subscriptions.length > 0 && (
        <div className="space-y-2 shrink-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Текущие подписки
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {state.subscriptions.map((sub) => {
              const used = (sub.info?.upload || 0) + (sub.info?.download || 0);
              const total = sub.info?.total || 0;
              const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
              const isSelected = subFilter === sub.id;
              const isExpired = sub.info?.expire ? sub.info.expire * 1000 < Date.now() : false;

              return (
                <div
                  key={sub.id}
                  onClick={() => setSubFilter(isSelected ? 'all' : sub.id)}
                  className={`min-w-[290px] flex-1 max-w-[420px] p-3.5 rounded-xl border transition cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#1b1b1f] border-zinc-500'
                      : 'bg-[#141417] border-zinc-800/90 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-sm text-zinc-100 truncate">
                        {sub.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono uppercase">
                        {sub.detectedProfile || sub.spoofProfile}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                        {sub.serverCount}
                      </span>
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleUpdateSub(sub.id)}
                        title="Обновить подписку"
                        className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${updatingSubId === sub.id ? 'animate-spin text-zinc-200' : ''}`}
                        />
                      </button>
                      <button
                        onClick={() => window.aether.deleteSubscription(sub.id)}
                        title="Удалить подписку"
                        className="p-1.5 rounded-md hover:bg-red-950/60 text-zinc-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5">
                    {total > 0 && (
                      <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mb-1.5">
                        <div className="h-full bg-zinc-300" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className={isExpired ? 'text-red-400 font-medium' : ''}>
                        {isExpired ? 'Истекла' : `До: ${formatExpire(sub.info?.expire)}`}
                      </span>
                      <span className="font-mono">
                        {total > 0 ? `${formatGb(used)} / ${formatGb(total)}` : `${formatGb(used)} / ∞`}
                      </span>
                    </div>
                  </div>

                  {(sub.supportUrl || sub.webPageUrl) && (
                    <div className="flex items-center gap-2 mt-2.5" onClick={(e) => e.stopPropagation()}>
                      {sub.supportUrl && (
                        <button
                          onClick={() => window.aether.openExternal(sub.supportUrl!)}
                          className="px-2.5 py-1 rounded-md bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-800/60 text-emerald-300 text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <HelpCircle className="w-3 h-3" /> Поддержка
                        </button>
                      )}
                      {sub.webPageUrl && (
                        <button
                          onClick={() => window.aether.openExternal(sub.webPageUrl!)}
                          className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" /> Продлить
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по стране, названию или протоколу..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#141417] border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {PROTOCOL_FILTERS.map((pf) => (
            <button
              key={pf.id}
              onClick={() => setProtoFilter(pf.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                protoFilter === pf.id
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-[#141417] text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {pf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 pr-1">
        {filteredServers.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-500">
            <Globe className="w-10 h-10 text-zinc-700 mb-2.5" />
            <p className="text-sm font-medium text-zinc-300">Список серверов пуст</p>
            <p className="text-xs text-zinc-500 max-w-md mt-1">
              Нажми «+ Подписка», чтобы вставить ссылку (работает с Happ и Incy), или добавь
              Hysteria2-сервер вручную.
            </p>
          </div>
        ) : (
          <>

            {!search && protoFilter === 'all' && (
              <div
                onClick={handleSelectFastest}
                className="px-3.5 py-2.5 rounded-xl bg-[#141417] hover:bg-[#1b1b1f] border border-zinc-800/80 flex items-center justify-between gap-3 cursor-pointer transition mb-1.5"
              >
                <div className="flex items-center gap-3">
                  <CountryFlag code="EU" size="md" />
                  <div>
                    <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" /> Самый быстрый
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">
                      АВТОВЫБОР ПО МИНИМАЛЬНОМУ ПИНГУ
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-zinc-400 font-mono">
                  {pingingAll ? 'тест...' : 'выбрать'}
                </span>
              </div>
            )}

            {filteredServers.map((node) => {
              const isSelected = state.settings.selectedServerId === node.id;
              const isActive = status.state === 'connected' && status.serverId === node.id;

              return (
                <div
                  key={node.id}
                  onClick={() => window.aether.selectServer(node.id)}
                  className={`group px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition cursor-pointer ${
                    isActive
                      ? 'bg-emerald-950/25 border-emerald-700/60'
                      : isSelected
                      ? 'bg-[#1c1c21] border-zinc-600'
                      : 'bg-[#141417] border-zinc-800/60 hover:bg-[#19191d] hover:border-zinc-700/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CountryFlag code={node.countryCode} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[13px] text-zinc-100 truncate">
                          {node.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-semibold">
                            АКТИВЕН
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-amber-400/75 truncate mt-0.5">
                        {buildProtocolMeta(node)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>

                    {node.latency != null ? (
                      node.latency > 0 ? (
                        <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 min-w-[54px] justify-end">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              node.latency < 120
                                ? 'bg-emerald-400'
                                : node.latency < 250
                                ? 'bg-amber-400'
                                : 'bg-red-400'
                            }`}
                          />
                          {node.latency}ms
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-red-400/80 min-w-[54px] text-right">
                          n/a
                        </span>
                      )
                    ) : (
                      <span className="text-[11px] font-mono text-zinc-600 min-w-[54px] text-right">
                        —
                      </span>
                    )}

                    <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition">
                      <button
                        onClick={() => window.aether.pingServer(node.id)}
                        title="Пинг"
                        className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" />
                      </button>

                      {node.protocol === 'hysteria2' && (
                        <button
                          onClick={() => openHy2Modal(node)}
                          title="Редактировать Hysteria2"
                          className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => window.aether.deleteServer(node.id)}
                        title="Удалить"
                        className="p-1.5 rounded-md hover:bg-red-950/60 text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {showSubModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#141417] border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white">Добавить VPN подписку</h3>
              <button
                onClick={() => setShowSubModal(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-[#1b1b1f] border border-zinc-800 text-zinc-300">
                В режиме <strong>«Авто»</strong> Lumin сам подбирает маскировку (<strong>Incy → Happ → v2rayN</strong>)
                и отфильтровывает служебные заглушки в инфо-баннер сверху.
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Ссылка на подписку *</label>
                <input
                  value={subUrl}
                  onChange={(e) => setSubUrl(e.target.value)}
                  placeholder="https://sub.example.com/..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Название (необязательно)</label>
                <input
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="Определится автоматически"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Маскировка клиента</label>
                  <select
                    value={spoofProfile}
                    onChange={(e) => setSpoofProfile(e.target.value as SpoofProfile)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white focus:outline-none focus:border-zinc-500"
                  >
                    <option value="auto">Авто (Incy → Happ → v2rayN)</option>
                    <option value="incy">Incy (Windows)</option>
                    <option value="happ">Happ (Windows)</option>
                    <option value="v2rayn">v2rayN</option>
                    <option value="hiddify">HiddifyNext</option>
                    <option value="clash">Clash / Mihomo</option>
                    <option value="custom">Свой User-Agent</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="w-full flex items-center gap-2 p-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendHwid}
                      onChange={(e) => setSendHwid(e.target.checked)}
                      className="accent-zinc-200 w-3.5 h-3.5"
                    />
                    <span className="text-zinc-200">Отправлять HWID</span>
                  </label>
                </div>
              </div>

              {spoofProfile === 'custom' && (
                <div>
                  <label className="block text-zinc-400 mb-1">Свой User-Agent</label>
                  <input
                    value={customUA}
                    onChange={(e) => setCustomUA(e.target.value)}
                    placeholder="Incy/1.6.2 (Windows NT 10.0; Win64; x64)"
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setShowSubModal(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs cursor-pointer"
              >
                Отмена
              </button>
              <button
                onClick={handleAddSub}
                disabled={subLoading}
                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {subLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                {subLoading ? 'Загружаю...' : 'Добавить'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showUriModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#141417] border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">Вставить ссылки серверов</h3>
              <button
                onClick={() => setShowUriModal(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              Поддерживаются: <code className="text-zinc-200">hy2://</code>,{' '}
              <code className="text-zinc-200">hysteria2://</code>,{' '}
              <code className="text-zinc-200">hysteria://</code>,{' '}
              <code className="text-zinc-200">vless://</code>,{' '}
              <code className="text-zinc-200">vmess://</code>,{' '}
              <code className="text-zinc-200">trojan://</code>,{' '}
              <code className="text-zinc-200">ss://</code>,{' '}
              <code className="text-zinc-200">tuic://</code>
            </p>
            <textarea
              rows={6}
              value={uriText}
              onChange={(e) => setUriText(e.target.value)}
              placeholder="hy2://password@server:443/?obfs=salamander&obfs-password=pass&sni=example.com#Hysteria2"
              className="w-full p-3 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-zinc-500"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowUriModal(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
              >
                Отмена
              </button>
              <button
                onClick={handleAddUri}
                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                Импортировать
              </button>
            </div>
          </div>
        </div>
      )}

      {showHy2Modal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141417] border border-zinc-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  {editingHy2Id ? 'Редактировать Hysteria2' : 'Конструктор Hysteria2'}
                </h3>
              </div>
              <button
                onClick={() => setShowHy2Modal(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block text-zinc-400 mb-1">Название локации</label>
                <input
                  value={hy2Name}
                  onChange={(e) => setHy2Name(e.target.value)}
                  placeholder="Нидерланды Hysteria2"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Сервер (IP / домен) *</label>
                <input
                  value={hy2Server}
                  onChange={(e) => setHy2Server(e.target.value)}
                  placeholder="1.2.3.4"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Порт *</label>
                <input
                  value={hy2Port}
                  onChange={(e) => setHy2Port(e.target.value)}
                  placeholder="443"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-zinc-400 mb-1">Пароль (auth) *</label>
                <input
                  value={hy2Password}
                  onChange={(e) => setHy2Password(e.target.value)}
                  placeholder="your-hysteria2-password"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Обфускация (DPI bypass)</label>
                <select
                  value={hy2Obfs}
                  onChange={(e) => setHy2Obfs(e.target.value as 'salamander' | '')}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white"
                >
                  <option value="">Без обфускации</option>
                  <option value="salamander">Salamander</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Пароль Salamander</label>
                <input
                  value={hy2ObfsPass}
                  onChange={(e) => setHy2ObfsPass(e.target.value)}
                  disabled={hy2Obfs !== 'salamander'}
                  placeholder="obfs-password"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono disabled:opacity-40"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Port Hopping (mport)</label>
                <input
                  value={hy2Mport}
                  onChange={(e) => setHy2Mport(e.target.value)}
                  placeholder="20000-50000"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Интервал прыжка</label>
                <input
                  value={hy2HopInterval}
                  onChange={(e) => setHy2HopInterval(e.target.value)}
                  placeholder="30s"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Upload (up_mbps)</label>
                <input
                  type="number"
                  value={hy2UpMbps}
                  onChange={(e) => setHy2UpMbps(e.target.value)}
                  placeholder="50"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Download (down_mbps)</label>
                <input
                  type="number"
                  value={hy2DownMbps}
                  onChange={(e) => setHy2DownMbps(e.target.value)}
                  placeholder="200"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">SNI (Server Name)</label>
                <input
                  value={hy2Sni}
                  onChange={(e) => setHy2Sni(e.target.value)}
                  placeholder="example.com"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">ALPN</label>
                <input
                  value={hy2Alpn}
                  onChange={(e) => setHy2Alpn(e.target.value)}
                  placeholder="h3"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0c0e] border border-zinc-800 text-white font-mono"
                />
              </div>

              <div className="col-span-2">
                <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#0c0c0e] border border-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hy2Insecure}
                    onChange={(e) => setHy2Insecure(e.target.checked)}
                    className="accent-zinc-200 w-3.5 h-3.5"
                  />
                  <span className="text-zinc-200">
                    Allow Insecure (разрешить самоподписные сертификаты)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setShowHy2Modal(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
              >
                Отмена
              </button>
              <button
                onClick={handleSaveHy2}
                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
