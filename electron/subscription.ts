import crypto from 'crypto';
import yaml from 'js-yaml';
import {
  ServerNode,
  SpoofProfile,
  SubscriptionInfo,
  Hysteria2Config,
  HysteriaV1Config,
  VlessConfig,
  VmessConfig,
  TrojanConfig,
  ShadowsocksConfig,
  TuicConfig,
} from './types';

export interface SpoofHeadersPreset {
  id: Exclude<SpoofProfile, 'auto' | 'custom'>;
  label: string;
  userAgent: string;
  includeDeviceHeaders: boolean;
  osName?: string;
  osVersion?: string;
  deviceModel?: string;
}

export const SPOOF_PRESETS: Record<Exclude<SpoofProfile, 'auto' | 'custom'>, SpoofHeadersPreset> = {
  happ: {
    id: 'happ',
    label: 'Happ (Windows)',
    userAgent: 'Happ/2.4.0/Windows',
    includeDeviceHeaders: true,
    osName: 'Windows',
    osVersion: '10.0.22631',
    deviceModel: 'Desktop-PC',
  },
  incy: {
    id: 'incy',
    label: 'Incy (Windows)',
    userAgent: 'Incy/1.6.2 (Windows NT 10.0; Win64; x64)',
    includeDeviceHeaders: true,
    osName: 'Windows',
    osVersion: '10.0.22631',
    deviceModel: 'Desktop-PC',
  },
  v2rayn: {
    id: 'v2rayn',
    label: 'v2rayN',
    userAgent: 'v2rayN/7.8.0',
    includeDeviceHeaders: false,
  },
  hiddify: {
    id: 'hiddify',
    label: 'HiddifyNext',
    userAgent: 'HiddifyNext/2.5.7 (windows) like ClashMeta v2ray sing-box',
    includeDeviceHeaders: true,
    osName: 'Windows',
    osVersion: '10.0.22631',
    deviceModel: 'PC',
  },
  clash: {
    id: 'clash',
    label: 'Clash Verge / Mihomo',
    userAgent: 'clash-verge/v2.0.3',
    includeDeviceHeaders: false,
  },
};

function makeNodeId(subId: string, name: string, server: string, port: number, index: number): string {
  return crypto
    .createHash('sha1')
    .update(`${subId}|${name}|${server}|${port}|${index}`)
    .digest('hex')
    .slice(0, 14);
}

function safeDecodeURIComponent(str: string): string {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function decodeBase64Flexible(input: string): string {
  const cleaned = input.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = cleaned.length % 4 === 0 ? '' : '='.repeat(4 - (cleaned.length % 4));
  return Buffer.from(cleaned + pad, 'base64').toString('utf-8');
}

function detectCountryCode(name: string): string | undefined {
  // Check regional indicator emojis (flags like 🇳🇱 🇩🇪 🇺🇸)
  const flagMatch = name.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
  if (flagMatch) {
    const chars = Array.from(flagMatch[0]);
    const code = chars
      .map((c) => String.fromCharCode((c.codePointAt(0) || 0) - 0x1f1e6 + 65))
      .join('');
    if (/^[A-Z]{2}$/.test(code)) return code;
  }

  const upper = name.toUpperCase();
  const patterns: Array<[RegExp, string]> = [
    [/\b(NL|NETHERLANDS|AMSTERDAM|НИДЕРЛАНД|ГОЛЛАНД)\b/i, 'NL'],
    [/\b(DE|GERMANY|FRANKFURT|BERLIN|ГЕРМАНИ|ФРАНКФУРТ)\b/i, 'DE'],
    [/\b(FI|FINLAND|HELSINKI|ФИНЛЯНД|ХЕЛЬСИНК)\b/i, 'FI'],
    [/\b(SE|SWEDEN|STOCKHOLM|ШВЕЦИ)\b/i, 'SE'],
    [/\b(US|USA|UNITED STATES|NEW YORK|LOS ANGELES|MIAMI|США|АМЕРИК)\b/i, 'US'],
    [/\b(GB|UK|UNITED KINGDOM|LONDON|ВЕЛИКОБРИТАН|ЛОНДОН|АНГЛИ)\b/i, 'GB'],
    [/\b(FR|FRANCE|PARIS|ФРАНЦИ|ПАРИЖ)\b/i, 'FR'],
    [/\b(PL|POLAND|WARSAW|ПОЛЬШ|ВАРШАВ)\b/i, 'PL'],
    [/\b(TR|TURKEY|ISTANBUL|ТУРЦИ|СТАМБУЛ)\b/i, 'TR'],
    [/\b(KZ|KAZAKHSTAN|ALMATY|КАЗАХСТАН)\b/i, 'KZ'],
    [/\b(JP|JAPAN|TOKYO|ЯПОНИ|ТОКИО)\b/i, 'JP'],
    [/\b(SG|SINGAPORE|СИНГАПУР)\b/i, 'SG'],
    [/\b(CH|SWITZERLAND|ZURICH|ШВЕЙЦАР)\b/i, 'CH'],
    [/\b(AT|AUSTRIA|VIENNA|АВСТРИ)\b/i, 'AT'],
    [/\b(CZ|CZECH|PRAGUE|ЧЕХИ|ПРАГ)\b/i, 'CZ'],
    [/\b(EE|ESTONIA|TALLINN|ЭСТОНИ)\b/i, 'EE'],
    [/\b(LV|LATVIA|RIGA|ЛАТВИ)\b/i, 'LV'],
    [/\b(LT|LITHUANIA|VILNIUS|ЛИТВ)\b/i, 'LT'],
    [/\b(CA|CANADA|TORONTO|КАНАД)\b/i, 'CA'],
    [/\b(RU|RUSSIA|MOSCOW|РОССИ|МОСКВ)\b/i, 'RU'],
    [/\b(UA|UKRAINE|KYIV|УКРАИН)\b/i, 'UA'],
    [/\b(AE|UAE|DUBAI|ОАЭ|ДУБАЙ)\b/i, 'AE'],
    [/\b(HK|HONG KONG|ГОНКОНГ)\b/i, 'HK'],
    [/\b(KR|KOREA|SEOUL|КОРЕ)\b/i, 'KR'],
    [/\b(IT|ITALY|MILAN|ИТАЛИ)\b/i, 'IT'],
    [/\b(ES|SPAIN|MADRID|ИСПАНИ)\b/i, 'ES'],
  ];
  for (const [regex, code] of patterns) {
    if (regex.test(upper)) return code;
  }
  return undefined;
}

function parseBool(val: string | null | undefined): boolean {
  if (!val) return false;
  const v = val.toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function parseNumber(val: string | null | undefined): number | undefined {
  if (!val) return undefined;
  const match = val.match(/\d+(\.\d+)?/);
  if (!match) return undefined;
  const num = Number(match[0]);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : undefined;
}

export function parseSingleUri(rawUri: string, subscriptionId = 'manual', index = 0): ServerNode | null {
  const uri = rawUri.trim();
  if (!uri) return null;

  try {
    // HYSTERIA 2: hy2:// or hysteria2://
    if (uri.startsWith('hy2://') || uri.startsWith('hysteria2://')) {
      const normalized = uri.replace(/^hy2:\/\//i, 'http://').replace(/^hysteria2:\/\//i, 'http://');
      const u = new URL(normalized);
      const password = safeDecodeURIComponent(u.username || '') + (u.password ? `:${safeDecodeURIComponent(u.password)}` : '');
      const server = u.hostname.replace(/^\[|\]$/g, '');
      const port = Number(u.port) || 443;
      const params = u.searchParams;
      const name = safeDecodeURIComponent(u.hash.replace(/^#/, '')) || `Hysteria2 ${server}:${port}`;

      const obfsRaw = (params.get('obfs') || '').toLowerCase();
      const alpnParam = params.get('alpn');
      const hy2: Hysteria2Config = {
        password,
        obfs: obfsRaw === 'salamander' ? 'salamander' : '',
        obfsPassword: params.get('obfs-password') || params.get('obfs_password') || undefined,
        upMbps: parseNumber(params.get('upmbps') || params.get('up') || params.get('up_mbps')),
        downMbps: parseNumber(params.get('downmbps') || params.get('down') || params.get('down_mbps')),
        mport: params.get('mport') || params.get('ports') || undefined,
        hopInterval: params.get('hop_interval') || params.get('hop-interval') || undefined,
        sni: params.get('sni') || params.get('peer') || undefined,
        insecure: parseBool(params.get('insecure') || params.get('allowInsecure')),
        alpn: alpnParam ? alpnParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        pinSHA256: params.get('pinSHA256') || undefined,
      };

      return {
        id: makeNodeId(subscriptionId, name, server, port, index),
        subscriptionId,
        name,
        protocol: 'hysteria2',
        server,
        port,
        countryCode: detectCountryCode(name),
        rawUri: uri,
        hysteria2: hy2,
      };
    }

    // HYSTERIA v1: hysteria://
    if (uri.startsWith('hysteria://')) {
      const normalized = uri.replace(/^hysteria:\/\//i, 'http://');
      const u = new URL(normalized);
      const server = u.hostname.replace(/^\[|\]$/g, '');
      const port = Number(u.port) || 443;
      const params = u.searchParams;
      const name = safeDecodeURIComponent(u.hash.replace(/^#/, '')) || `Hysteria ${server}:${port}`;
      const alpnParam = params.get('alpn');

      const hy1: HysteriaV1Config = {
        authStr: params.get('auth') || safeDecodeURIComponent(u.username || '') || undefined,
        obfs: params.get('obfsParam') || params.get('obfs') || undefined,
        upMbps: parseNumber(params.get('upmbps') || params.get('up')) || 50,
        downMbps: parseNumber(params.get('downmbps') || params.get('down')) || 100,
        sni: params.get('peer') || params.get('sni') || undefined,
        insecure: parseBool(params.get('insecure')),
        alpn: alpnParam ? alpnParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        protocol: params.get('protocol') || 'udp',
      };

      return {
        id: makeNodeId(subscriptionId, name, server, port, index),
        subscriptionId,
        name,
        protocol: 'hysteria',
        server,
        port,
        countryCode: detectCountryCode(name),
        rawUri: uri,
        hysteria: hy1,
      };
    }

    // VLESS: vless://
    if (uri.startsWith('vless://')) {
      const normalized = uri.replace(/^vless:\/\//i, 'http://');
      const u = new URL(normalized);
      const uuid = safeDecodeURIComponent(u.username);
      const server = u.hostname.replace(/^\[|\]$/g, '');
      const port = Number(u.port) || 443;
      const params = u.searchParams;
      const name = safeDecodeURIComponent(u.hash.replace(/^#/, '')) || `VLESS ${server}:${port}`;
      const alpnParam = params.get('alpn');
      const netRaw = (params.get('type') || 'tcp').toLowerCase();
      const secRaw = (params.get('security') || 'none').toLowerCase();

      const vless: VlessConfig = {
        uuid,
        flow: params.get('flow') || undefined,
        encryption: params.get('encryption') || 'none',
        network: (['tcp', 'ws', 'grpc', 'httpupgrade', 'http'].includes(netRaw) ? netRaw : 'tcp') as VlessConfig['network'],
        security: (['none', 'tls', 'reality'].includes(secRaw) ? secRaw : 'none') as VlessConfig['security'],
        sni: params.get('sni') || params.get('peer') || undefined,
        fp: params.get('fp') || 'chrome',
        pbk: params.get('pbk') || undefined,
        sid: params.get('sid') || undefined,
        alpn: alpnParam ? alpnParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        insecure: parseBool(params.get('allowInsecure') || params.get('insecure')),
        path: params.get('path') || undefined,
        host: params.get('host') || undefined,
        serviceName: params.get('serviceName') || params.get('service_name') || undefined,
      };

      return {
        id: makeNodeId(subscriptionId, name, server, port, index),
        subscriptionId,
        name,
        protocol: 'vless',
        server,
        port,
        countryCode: detectCountryCode(name),
        rawUri: uri,
        vless,
      };
    }

    // VMESS: vmess://base64json
    if (uri.startsWith('vmess://')) {
      const payload = uri.slice('vmess://'.length);
      const decoded = decodeBase64Flexible(payload);
      const obj = JSON.parse(decoded);
      const server = String(obj.add || '');
      const port = Number(obj.port) || 443;
      const name = String(obj.ps || `VMess ${server}:${port}`);
      const netRaw = String(obj.net || 'tcp').toLowerCase();
      const vmess: VmessConfig = {
        uuid: String(obj.id || ''),
        alterId: Number(obj.aid) || 0,
        cipher: String(obj.scy || 'auto'),
        network: (['tcp', 'ws', 'grpc', 'http', 'httpupgrade'].includes(netRaw) ? netRaw : 'tcp') as VmessConfig['network'],
        tls: obj.tls === 'tls' || obj.tls === true,
        sni: obj.sni || obj.host || undefined,
        insecure: Boolean(obj.insecure),
        alpn: obj.alpn ? String(obj.alpn).split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        path: obj.path || undefined,
        host: obj.host || undefined,
        serviceName: obj.path || undefined,
      };

      return {
        id: makeNodeId(subscriptionId, name, server, port, index),
        subscriptionId,
        name,
        protocol: 'vmess',
        server,
        port,
        countryCode: detectCountryCode(name),
        rawUri: uri,
        vmess,
      };
    }

    // TROJAN: trojan://
    if (uri.startsWith('trojan://')) {
      const normalized = uri.replace(/^trojan:\/\//i, 'http://');
      const u = new URL(normalized);
      const password = safeDecodeURIComponent(u.username);
      const server = u.hostname.replace(/^\[|\]$/g, '');
      const port = Number(u.port) || 443;
      const params = u.searchParams;
      const name = safeDecodeURIComponent(u.hash.replace(/^#/, '')) || `Trojan ${server}:${port}`;
      const netRaw = (params.get('type') || 'tcp').toLowerCase();
      const alpnParam = params.get('alpn');

      const trojan: TrojanConfig = {
        password,
        network: (['tcp', 'ws', 'grpc'].includes(netRaw) ? netRaw : 'tcp') as TrojanConfig['network'],
        sni: params.get('sni') || params.get('peer') || undefined,
        fp: params.get('fp') || undefined,
        insecure: parseBool(params.get('allowInsecure') || params.get('insecure')),
        alpn: alpnParam ? alpnParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        path: params.get('path') || undefined,
        host: params.get('host') || undefined,
        serviceName: params.get('serviceName') || undefined,
      };

      return {
        id: makeNodeId(subscriptionId, name, server, port, index),
        subscriptionId,
        name,
        protocol: 'trojan',
        server,
        port,
        countryCode: detectCountryCode(name),
        rawUri: uri,
        trojan,
      };
    }

    // SHADOWSOCKS: ss://
    if (uri.startsWith('ss://')) {
      const hashIdx = uri.indexOf('#');
      const name = hashIdx >= 0 ? safeDecodeURIComponent(uri.slice(hashIdx + 1)) : '';
      let mainPart = hashIdx >= 0 ? uri.slice(5, hashIdx) : uri.slice(5);
      const qIdx = mainPart.indexOf('?');
      if (qIdx >= 0) {
        mainPart = mainPart.slice(0, qIdx);
      }

      let method = '';
      let password = '';
      let server = '';
      let port = 8388;

      if (mainPart.includes('@')) {
        const [userInfo, hostPort] = mainPart.split('@');
        const decodedUser = userInfo.includes(':') ? safeDecodeURIComponent(userInfo) : decodeBase64Flexible(userInfo);
        const colonIdx = decodedUser.indexOf(':');
        method = decodedUser.slice(0, colonIdx);
        password = decodedUser.slice(colonIdx + 1);
        const lastColon = hostPort.lastIndexOf(':');
        server = hostPort.slice(0, lastColon).replace(/^\[|\]$/g, '');
        port = Number(hostPort.slice(lastColon + 1)) || 8388;
      } else {
        const decoded = decodeBase64Flexible(mainPart);
        const atIdx = decoded.lastIndexOf('@');
        const userPart = decoded.slice(0, atIdx);
        const hostPort = decoded.slice(atIdx + 1);
        const colonIdx = userPart.indexOf(':');
        method = userPart.slice(0, colonIdx);
        password = userPart.slice(colonIdx + 1);
        const lastColon = hostPort.lastIndexOf(':');
        server = hostPort.slice(0, lastColon).replace(/^\[|\]$/g, '');
        port = Number(hostPort.slice(lastColon + 1)) || 8388;
      }

      if (!server || !method) return null;
      const finalName = name || `SS ${server}:${port}`;
      const ss: ShadowsocksConfig = { method, password };

      return {
        id: makeNodeId(subscriptionId, finalName, server, port, index),
        subscriptionId,
        name: finalName,
        protocol: 'shadowsocks',
        server,
        port,
        countryCode: detectCountryCode(finalName),
        rawUri: uri,
        shadowsocks: ss,
      };
    }

    // TUIC: tuic://
    if (uri.startsWith('tuic://')) {
      const normalized = uri.replace(/^tuic:\/\//i, 'http://');
      const u = new URL(normalized);
      const uuid = safeDecodeURIComponent(u.username);
      const password = safeDecodeURIComponent(u.password);
      const server = u.hostname.replace(/^\[|\]$/g, '');
      const port = Number(u.port) || 443;
      const params = u.searchParams;
      const name = safeDecodeURIComponent(u.hash.replace(/^#/, '')) || `TUIC ${server}:${port}`;
      const alpnParam = params.get('alpn');

      const tuic: TuicConfig = {
        uuid,
        password,
        congestionControl: (params.get('congestion_control') as TuicConfig['congestionControl']) || 'bbr',
        udpRelayMode: (params.get('udp_relay_mode') as TuicConfig['udpRelayMode']) || 'native',
        sni: params.get('sni') || undefined,
        alpn: alpnParam ? alpnParam.split(',').map((s) => s.trim()).filter(Boolean) : ['h3'],
        insecure: parseBool(params.get('allow_insecure') || params.get('insecure')),
      };

      return {
        id: makeNodeId(subscriptionId, name, server, port, index),
        subscriptionId,
        name,
        protocol: 'tuic',
        server,
        port,
        countryCode: detectCountryCode(name),
        rawUri: uri,
        tuic,
      };
    }
  } catch (err) {
    console.warn('Failed to parse URI:', err);
  }

  return null;
}

function parseClashProxies(proxies: any[], subscriptionId: string): ServerNode[] {
  const nodes: ServerNode[] = [];
  proxies.forEach((p, idx) => {
    if (!p || typeof p !== 'object') return;
    const type = String(p.type || '').toLowerCase();
    const server = String(p.server || '');
    const port = Number(p.port) || 443;
    const name = String(p.name || `${type.toUpperCase()} ${server}:${port}`);
    if (!server) return;

    if (type === 'hysteria2') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'hysteria2',
        server,
        port,
        countryCode: detectCountryCode(name),
        hysteria2: {
          password: String(p.password || ''),
          obfs: p.obfs === 'salamander' ? 'salamander' : '',
          obfsPassword: p['obfs-password'] ? String(p['obfs-password']) : undefined,
          upMbps: parseNumber(String(p.up || '')),
          downMbps: parseNumber(String(p.down || '')),
          mport: p.ports ? String(p.ports) : undefined,
          sni: p.sni ? String(p.sni) : undefined,
          insecure: Boolean(p['skip-cert-verify']),
          alpn: Array.isArray(p.alpn) ? p.alpn.map(String) : undefined,
        },
      });
    } else if (type === 'hysteria') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'hysteria',
        server,
        port,
        countryCode: detectCountryCode(name),
        hysteria: {
          authStr: p['auth-str'] || p.auth_str ? String(p['auth-str'] || p.auth_str) : undefined,
          obfs: p.obfs ? String(p.obfs) : undefined,
          upMbps: parseNumber(String(p.up || '')) || 50,
          downMbps: parseNumber(String(p.down || '')) || 100,
          sni: p.sni ? String(p.sni) : undefined,
          insecure: Boolean(p['skip-cert-verify']),
          alpn: Array.isArray(p.alpn) ? p.alpn.map(String) : undefined,
          protocol: p.protocol ? String(p.protocol) : 'udp',
        },
      });
    } else if (type === 'vless') {
      const reality = p['reality-opts'];
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'vless',
        server,
        port,
        countryCode: detectCountryCode(name),
        vless: {
          uuid: String(p.uuid || ''),
          flow: p.flow ? String(p.flow) : undefined,
          network: (p.network || 'tcp') as VlessConfig['network'],
          security: reality ? 'reality' : p.tls ? 'tls' : 'none',
          sni: p.servername || p.sni || undefined,
          fp: p['client-fingerprint'] || 'chrome',
          pbk: reality?.['public-key'] || undefined,
          sid: reality?.['short-id'] || undefined,
          insecure: Boolean(p['skip-cert-verify']),
          path: p['ws-opts']?.path || undefined,
          host: p['ws-opts']?.headers?.Host || undefined,
          serviceName: p['grpc-opts']?.['grpc-service-name'] || undefined,
        },
      });
    } else if (type === 'vmess') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'vmess',
        server,
        port,
        countryCode: detectCountryCode(name),
        vmess: {
          uuid: String(p.uuid || ''),
          alterId: Number(p.alterId) || 0,
          cipher: String(p.cipher || 'auto'),
          network: (p.network || 'tcp') as VmessConfig['network'],
          tls: Boolean(p.tls),
          sni: p.servername || p.sni || undefined,
          insecure: Boolean(p['skip-cert-verify']),
          path: p['ws-opts']?.path || undefined,
          host: p['ws-opts']?.headers?.Host || undefined,
          serviceName: p['grpc-opts']?.['grpc-service-name'] || undefined,
        },
      });
    } else if (type === 'trojan') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'trojan',
        server,
        port,
        countryCode: detectCountryCode(name),
        trojan: {
          password: String(p.password || ''),
          network: (p.network || 'tcp') as TrojanConfig['network'],
          sni: p.sni || undefined,
          insecure: Boolean(p['skip-cert-verify']),
          path: p['ws-opts']?.path || undefined,
          host: p['ws-opts']?.headers?.Host || undefined,
          serviceName: p['grpc-opts']?.['grpc-service-name'] || undefined,
        },
      });
    } else if (type === 'ss') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'shadowsocks',
        server,
        port,
        countryCode: detectCountryCode(name),
        shadowsocks: {
          method: String(p.cipher || ''),
          password: String(p.password || ''),
        },
      });
    } else if (type === 'tuic') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'tuic',
        server,
        port,
        countryCode: detectCountryCode(name),
        tuic: {
          uuid: String(p.uuid || ''),
          password: String(p.password || ''),
          congestionControl: p['congestion-controller'] || 'bbr',
          udpRelayMode: p['udp-relay-mode'] || 'native',
          sni: p.sni || undefined,
          alpn: Array.isArray(p.alpn) ? p.alpn.map(String) : ['h3'],
          insecure: Boolean(p['skip-cert-verify']),
        },
      });
    }
  });
  return nodes;
}

function parseSingboxOutbounds(outbounds: any[], subscriptionId: string): ServerNode[] {
  const nodes: ServerNode[] = [];
  outbounds.forEach((o, idx) => {
    if (!o || typeof o !== 'object') return;
    const type = String(o.type || '').toLowerCase();
    const server = String(o.server || '');
    const port = Number(o.server_port) || 443;
    const name = String(o.tag || `${type.toUpperCase()} ${server}:${port}`);
    if (!server) return;

    if (type === 'hysteria2') {
      const mport = Array.isArray(o.server_ports)
        ? o.server_ports.map((s: string) => s.replace(':', '-')).join(',')
        : undefined;
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'hysteria2',
        server,
        port,
        countryCode: detectCountryCode(name),
        hysteria2: {
          password: String(o.password || ''),
          obfs: o.obfs?.type === 'salamander' ? 'salamander' : '',
          obfsPassword: o.obfs?.password || undefined,
          upMbps: o.up_mbps || undefined,
          downMbps: o.down_mbps || undefined,
          mport,
          hopInterval: o.hop_interval || undefined,
          sni: o.tls?.server_name || undefined,
          insecure: Boolean(o.tls?.insecure),
          alpn: Array.isArray(o.tls?.alpn) ? o.tls.alpn : undefined,
        },
      });
    } else if (type === 'vless') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'vless',
        server,
        port,
        countryCode: detectCountryCode(name),
        vless: {
          uuid: String(o.uuid || ''),
          flow: o.flow || undefined,
          network: (o.transport?.type || 'tcp') as VlessConfig['network'],
          security: o.tls?.reality?.enabled ? 'reality' : o.tls?.enabled ? 'tls' : 'none',
          sni: o.tls?.server_name || undefined,
          fp: o.tls?.utls?.fingerprint || 'chrome',
          pbk: o.tls?.reality?.public_key || undefined,
          sid: o.tls?.reality?.short_id || undefined,
          insecure: Boolean(o.tls?.insecure),
          path: o.transport?.path || undefined,
          host: o.transport?.headers?.Host || undefined,
          serviceName: o.transport?.service_name || undefined,
        },
      });
    } else if (type === 'vmess') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'vmess',
        server,
        port,
        countryCode: detectCountryCode(name),
        vmess: {
          uuid: String(o.uuid || ''),
          alterId: Number(o.alter_id) || 0,
          cipher: String(o.security || 'auto'),
          network: (o.transport?.type || 'tcp') as VmessConfig['network'],
          tls: Boolean(o.tls?.enabled),
          sni: o.tls?.server_name || undefined,
          insecure: Boolean(o.tls?.insecure),
          path: o.transport?.path || undefined,
          host: o.transport?.headers?.Host || undefined,
        },
      });
    } else if (type === 'trojan') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'trojan',
        server,
        port,
        countryCode: detectCountryCode(name),
        trojan: {
          password: String(o.password || ''),
          network: (o.transport?.type || 'tcp') as TrojanConfig['network'],
          sni: o.tls?.server_name || undefined,
          insecure: Boolean(o.tls?.insecure),
          path: o.transport?.path || undefined,
          host: o.transport?.headers?.Host || undefined,
        },
      });
    } else if (type === 'shadowsocks') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'shadowsocks',
        server,
        port,
        countryCode: detectCountryCode(name),
        shadowsocks: {
          method: String(o.method || ''),
          password: String(o.password || ''),
        },
      });
    } else if (type === 'tuic') {
      nodes.push({
        id: makeNodeId(subscriptionId, name, server, port, idx),
        subscriptionId,
        name,
        protocol: 'tuic',
        server,
        port,
        countryCode: detectCountryCode(name),
        tuic: {
          uuid: String(o.uuid || ''),
          password: String(o.password || ''),
          congestionControl: o.congestion_control || 'bbr',
          udpRelayMode: o.udp_relay_mode || 'native',
          sni: o.tls?.server_name || undefined,
          insecure: Boolean(o.tls?.insecure),
        },
      });
    }
  });
  return nodes;
}

export function parseSubscriptionContent(content: string, subscriptionId: string): ServerNode[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  // 1. Try sing-box JSON
  if (trimmed.startsWith('{')) {
    try {
      const json = JSON.parse(trimmed);
      if (Array.isArray(json.outbounds)) {
        const nodes = parseSingboxOutbounds(json.outbounds, subscriptionId);
        if (nodes.length > 0) return nodes;
      }
    } catch {
      // not valid JSON
    }
  }

  // 2. Try Clash YAML
  if (trimmed.includes('proxies:')) {
    try {
      const doc = yaml.load(trimmed) as any;
      if (doc && Array.isArray(doc.proxies)) {
        const nodes = parseClashProxies(doc.proxies, subscriptionId);
        if (nodes.length > 0) return nodes;
      }
    } catch {
      // not valid YAML
    }
  }

  // 3. Try plain URI list
  const parseLines = (text: string): ServerNode[] => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const result: ServerNode[] = [];
    lines.forEach((line, idx) => {
      const node = parseSingleUri(line, subscriptionId, idx);
      if (node) result.push(node);
    });
    return result;
  };

  const directNodes = parseLines(trimmed);
  if (directNodes.length > 0) return directNodes;

  // 4. Try Base64-decoded URI list
  try {
    const decoded = decodeBase64Flexible(trimmed);
    const decodedNodes = parseLines(decoded);
    if (decodedNodes.length > 0) return decodedNodes;

    // Maybe base64-encoded Clash YAML?
    if (decoded.includes('proxies:')) {
      const doc = yaml.load(decoded) as any;
      if (doc && Array.isArray(doc.proxies)) {
        return parseClashProxies(doc.proxies, subscriptionId);
      }
    }
  } catch {
    // ignore
  }

  return [];
}

function parseUserInfoHeader(header: string | null): SubscriptionInfo | undefined {
  if (!header) return undefined;
  const info: SubscriptionInfo = {};
  const parts = header.split(';');
  for (const part of parts) {
    const [k, v] = part.split('=').map((s) => s.trim().toLowerCase());
    const num = Number(v);
    if (!Number.isFinite(num)) continue;
    if (k === 'upload') info.upload = num;
    else if (k === 'download') info.download = num;
    else if (k === 'total') info.total = num;
    else if (k === 'expire') info.expire = num;
  }
  return Object.keys(info).length > 0 ? info : undefined;
}

function decodeProfileTitle(header: string | null): string | undefined {
  if (!header) return undefined;
  const trimmed = header.trim();
  if (trimmed.toLowerCase().startsWith('base64:')) {
    try {
      return decodeBase64Flexible(trimmed.slice(7)).trim();
    } catch {
      return trimmed;
    }
  }
  return safeDecodeURIComponent(trimmed);
}

function buildSpoofHeaders(
  profile: Exclude<SpoofProfile, 'auto'>,
  customUserAgent: string | undefined,
  hwid: string | undefined,
  sendHwid: boolean
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: '*/*',
    'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
  };

  if (profile === 'custom') {
    headers['User-Agent'] = customUserAgent?.trim() || SPOOF_PRESETS.happ.userAgent;
    if (sendHwid && hwid) {
      headers['x-hwid'] = hwid;
      headers['x-device-os'] = 'Windows';
      headers['x-ver-os'] = '10.0.22631';
      headers['x-device-model'] = 'Desktop-PC';
    }
    return headers;
  }

  const preset = SPOOF_PRESETS[profile];
  headers['User-Agent'] = preset.userAgent;
  if (sendHwid && hwid && preset.includeDeviceHeaders) {
    headers['x-hwid'] = hwid;
    headers['x-device-os'] = preset.osName || 'Windows';
    headers['x-ver-os'] = preset.osVersion || '10.0.22631';
    headers['x-device-model'] = preset.deviceModel || 'Desktop-PC';
  }
  return headers;
}

function looksRejected(body: string): boolean {
  const lower = body.slice(0, 600).toLowerCase();
  return (
    lower.includes('app is not supported') ||
    lower.includes('not supported') ||
    lower.includes('unsupported client') ||
    lower.includes('please use happ') ||
    lower.includes('<!doctype html') ||
    lower.includes('<html')
  );
}

export function isInfoStubNode(node: ServerNode): boolean {
  const host = (node.server || '').trim().toLowerCase();
  if (
    host === '0.0.0.0' ||
    host === '127.0.0.1' ||
    host === '::' ||
    host === '::1' ||
    host === 'localhost' ||
    node.port <= 1
  ) {
    return true;
  }
  return false;
}

export function cleanServerDisplayName(name: string): string {
  // Remove regional indicator flag emojis (which render as ugly letters "DE", "NL" on Windows)
  return name
    .replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, '')
    .replace(/^\s*[-|•·]\s*/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export interface FetchSubscriptionResult {
  servers: ServerNode[];
  infoNotices: string[];
  title?: string;
  announce?: string;
  announceUrl?: string;
  info?: SubscriptionInfo;
  supportUrl?: string;
  webPageUrl?: string;
  detectedProfile: string;
}

export async function fetchSubscription(options: {
  subscriptionId: string;
  url: string;
  spoofProfile: SpoofProfile;
  customUserAgent?: string;
  hwid?: string;
  sendHwid: boolean;
}): Promise<FetchSubscriptionResult> {
  const { subscriptionId, url, spoofProfile, customUserAgent, hwid, sendHwid } = options;

  const profilesToTry: Array<Exclude<SpoofProfile, 'auto'>> =
    spoofProfile === 'auto'
      ? ['incy', 'happ', 'v2rayn', 'hiddify', 'clash']
      : [spoofProfile];

  let lastError = 'Не удалось загрузить подписку';
  let fallbackResult: FetchSubscriptionResult | null = null;

  for (const profile of profilesToTry) {
    try {
      const headers = buildSpoofHeaders(profile, customUserAgent, hwid, sendHwid);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const text = await response.text();

      if (!response.ok) {
        lastError = `HTTP ${response.status} (${profile}): ${text.slice(0, 120)}`;
        continue;
      }

      if (looksRejected(text) && spoofProfile === 'auto') {
        lastError = `Сервер отклонил профиль ${profile} (${text.slice(0, 80)})`;
        continue;
      }

      const rawServers = parseSubscriptionContent(text, subscriptionId);
      const infoNotices: string[] = [];
      const realServers: ServerNode[] = [];

      for (const node of rawServers) {
        if (isInfoStubNode(node)) {
          const notice = cleanServerDisplayName(node.name);
          if (notice && !infoNotices.includes(notice)) {
            infoNotices.push(notice);
          }
        } else {
          realServers.push({
            ...node,
            name: cleanServerDisplayName(node.name) || node.name,
          });
        }
      }

      const title = decodeProfileTitle(response.headers.get('profile-title'));
      const announce = decodeProfileTitle(response.headers.get('announce'));
      const announceUrl = response.headers.get('announce-url') || undefined;
      const info = parseUserInfoHeader(response.headers.get('subscription-userinfo'));
      const supportUrl = response.headers.get('support-url') || undefined;
      const webPageUrl = response.headers.get('profile-web-page-url') || undefined;

      if (realServers.length === 0) {
        if (infoNotices.length > 0 && !fallbackResult) {
          fallbackResult = {
            servers: [],
            infoNotices,
            title,
            announce,
            announceUrl,
            info,
            supportUrl,
            webPageUrl,
            detectedProfile: profile,
          };
        }
        lastError = looksRejected(text)
          ? `Сервер ответил: "${text.slice(0, 120)}" — попробуй другой профиль маскировки или включи HWID`
          : `Подписка не содержит рабочих серверов (профиль: ${profile})`;
        if (spoofProfile === 'auto') continue;
        if (fallbackResult) return fallbackResult;
        throw new Error(lastError);
      }

      return {
        servers: realServers,
        infoNotices,
        title,
        announce,
        announceUrl,
        info,
        supportUrl,
        webPageUrl,
        detectedProfile: profile,
      };
    } catch (err: any) {
      lastError = err?.message || String(err);
    }
  }

  if (fallbackResult) return fallbackResult;
  throw new Error(lastError);
}
