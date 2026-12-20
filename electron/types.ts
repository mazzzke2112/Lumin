export type ProtocolType =
  | 'hysteria2'
  | 'hysteria'
  | 'vless'
  | 'vmess'
  | 'trojan'
  | 'shadowsocks'
  | 'tuic';

export type SpoofProfile = 'auto' | 'happ' | 'incy' | 'v2rayn' | 'hiddify' | 'clash' | 'custom';

export type VpnMode = 'proxy' | 'tun';

export type AppSplitMode = 'all' | 'exclude' | 'include';

export interface Hysteria2Config {
  password: string;
  obfs?: 'salamander' | '';
  obfsPassword?: string;
  upMbps?: number;
  downMbps?: number;
  mport?: string;
  hopInterval?: string;
  sni?: string;
  insecure?: boolean;
  alpn?: string[];
  pinSHA256?: string;
}

export interface HysteriaV1Config {
  authStr?: string;
  obfs?: string;
  upMbps?: number;
  downMbps?: number;
  sni?: string;
  insecure?: boolean;
  alpn?: string[];
  protocol?: string;
}

export interface VlessConfig {
  uuid: string;
  flow?: string;
  encryption?: string;
  network?: 'tcp' | 'ws' | 'grpc' | 'httpupgrade' | 'http';
  security?: 'none' | 'tls' | 'reality';
  sni?: string;
  fp?: string;
  pbk?: string;
  sid?: string;
  alpn?: string[];
  insecure?: boolean;
  path?: string;
  host?: string;
  serviceName?: string;
}

export interface VmessConfig {
  uuid: string;
  alterId?: number;
  cipher?: string;
  network?: 'tcp' | 'ws' | 'grpc' | 'http' | 'httpupgrade';
  tls?: boolean;
  sni?: string;
  insecure?: boolean;
  alpn?: string[];
  path?: string;
  host?: string;
  serviceName?: string;
}

export interface TrojanConfig {
  password: string;
  network?: 'tcp' | 'ws' | 'grpc';
  sni?: string;
  fp?: string;
  insecure?: boolean;
  alpn?: string[];
  path?: string;
  host?: string;
  serviceName?: string;
}

export interface ShadowsocksConfig {
  method: string;
  password: string;
  plugin?: string;
  pluginOpts?: string;
}

export interface TuicConfig {
  uuid: string;
  password: string;
  congestionControl?: 'bbr' | 'cubic' | 'new_reno';
  udpRelayMode?: 'native' | 'quic';
  sni?: string;
  alpn?: string[];
  insecure?: boolean;
}

export interface ServerNode {
  id: string;
  subscriptionId: string;
  name: string;
  protocol: ProtocolType;
  server: string;
  port: number;
  countryCode?: string;
  rawUri?: string;
  latency?: number | null;
  hysteria2?: Hysteria2Config;
  hysteria?: HysteriaV1Config;
  vless?: VlessConfig;
  vmess?: VmessConfig;
  trojan?: TrojanConfig;
  shadowsocks?: ShadowsocksConfig;
  tuic?: TuicConfig;
}

export interface SubscriptionInfo {
  upload?: number;
  download?: number;
  total?: number;
  expire?: number;
}

export interface Subscription {
  id: string;
  name: string;
  url: string;
  spoofProfile: SpoofProfile;
  customUserAgent?: string;
  detectedProfile?: string;
  hwid?: string;
  sendHwid: boolean;
  autoUpdateHours: number;
  lastUpdated: number;
  info?: SubscriptionInfo;
  announce?: string;
  announceUrl?: string;
  infoNotices?: string[];
  supportUrl?: string;
  webPageUrl?: string;
  serverCount: number;
  error?: string;
}

export interface AppRuleEntry {
  id: string;
  name: string;
  path?: string;
  enabled: boolean;
}

export interface RoutingRules {
  appSplitMode: AppSplitMode;
  apps: AppRuleEntry[];
  bypassLan: boolean;
  bypassRussia: boolean;
  blockAds: boolean;
  directDomains: string[];
  proxyDomains: string[];
  blockDomains: string[];
  directIps: string[];
  proxyIps: string[];
}

export interface Hysteria2GlobalSettings {
  overrideBandwidth: boolean;
  upMbps: number;
  downMbps: number;
  defaultHopInterval: string;
  allowInsecureFallback: boolean;
}

export interface AppSettings {
  mode: VpnMode;
  selectedServerId: string | null;
  proxyPort: number;
  clashApiPort: number;
  tunStack: 'mixed' | 'system' | 'gvisor';
  tunMtu: number;
  dnsServer: string;
  directDnsServer: string;
  autoConnect: boolean;
  startWithWindows: boolean;
  minimizeToTray: boolean;
  killSwitch: boolean;
  deviceHwid: string;
  hysteria2: Hysteria2GlobalSettings;
}

export interface AppStateData {
  subscriptions: Subscription[];
  servers: ServerNode[];
  rules: RoutingRules;
  settings: AppSettings;
}

export interface ConnectionStatus {
  state: 'disconnected' | 'connecting' | 'connected' | 'error';
  mode: VpnMode;
  serverId: string | null;
  serverName: string | null;
  protocol: ProtocolType | null;
  connectedAt: number | null;
  error?: string;
  isAdmin: boolean;
}

export interface TrafficStats {
  upSpeed: number;
  downSpeed: number;
  upTotal: number;
  downTotal: number;
  activeConnections: number;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
}

export interface RunningProcess {
  name: string;
  path: string;
  title?: string;
}
