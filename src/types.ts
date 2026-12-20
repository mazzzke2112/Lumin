export type {
  ProtocolType,
  SpoofProfile,
  VpnMode,
  AppSplitMode,
  Hysteria2Config,
  HysteriaV1Config,
  VlessConfig,
  VmessConfig,
  TrojanConfig,
  ShadowsocksConfig,
  TuicConfig,
  ServerNode,
  SubscriptionInfo,
  Subscription,
  AppRuleEntry,
  RoutingRules,
  Hysteria2GlobalSettings,
  AppSettings,
  AppStateData,
  ConnectionStatus,
  TrafficStats,
  LogEntry,
  RunningProcess,
} from '../electron/types';

declare global {
  interface Window {
    aether: {
      getState: () => Promise<import('../electron/types').AppStateData>;
      getStatus: () => Promise<import('../electron/types').ConnectionStatus>;
      getLogs: () => Promise<import('../electron/types').LogEntry[]>;
      clearLogs: () => Promise<boolean>;
      minimize: () => Promise<void>;
      maximize: () => Promise<void>;
      close: () => Promise<void>;
      connect: (serverId?: string) => Promise<import('../electron/types').ConnectionStatus>;
      disconnect: () => Promise<import('../electron/types').ConnectionStatus>;
      relaunchAsAdmin: () => Promise<boolean>;
      fetchExternalIp: () => Promise<{ ip: string; country?: string; city?: string; isp?: string } | null>;
      addSubscription: (payload: {
        name?: string;
        url: string;
        spoofProfile: string;
        customUserAgent?: string;
        sendHwid: boolean;
        autoUpdateHours: number;
      }) => Promise<{ subscription: import('../electron/types').Subscription; addedServers: number }>;
      updateSubscription: (subId: string) => Promise<{ serverCount: number; detectedProfile: string }>;
      updateSubscriptionSettings: (subId: string, patch: any) => Promise<boolean>;
      deleteSubscription: (subId: string) => Promise<boolean>;
      selectServer: (serverId: string) => Promise<boolean>;
      addManualUri: (uriText: string) => Promise<{ count: number }>;
      saveServerNode: (node: import('../electron/types').ServerNode) => Promise<boolean>;
      deleteServer: (serverId: string) => Promise<boolean>;
      pingAllServers: () => Promise<boolean>;
      pingServer: (serverId: string) => Promise<number>;
      selectFastestServer: () => Promise<string | null>;
      updateRules: (rules: import('../electron/types').RoutingRules) => Promise<boolean>;
      listProcesses: () => Promise<import('../electron/types').RunningProcess[]>;
      pickExecutable: () => Promise<Array<{ name: string; path: string }>>;
      updateSettings: (patch: Partial<import('../electron/types').AppSettings>) => Promise<import('../electron/types').AppSettings>;
      openExternal: (url: string) => Promise<void>;
      onStatusChange: (cb: (status: import('../electron/types').ConnectionStatus) => void) => () => void;
      onStats: (cb: (stats: import('../electron/types').TrafficStats) => void) => () => void;
      onLog: (cb: (entry: import('../electron/types').LogEntry) => void) => () => void;
      onStateChange: (cb: (state: import('../electron/types').AppStateData) => void) => () => void;
    };
  }
}
