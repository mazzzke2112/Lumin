import { contextBridge, ipcRenderer } from 'electron';

const api = {
  getState: () => ipcRenderer.invoke('app:get-state'),
  getStatus: () => ipcRenderer.invoke('vpn:get-status'),
  getLogs: () => ipcRenderer.invoke('vpn:get-logs'),
  clearLogs: () => ipcRenderer.invoke('vpn:clear-logs'),

  minimize: () => ipcRenderer.invoke('win:minimize'),
  maximize: () => ipcRenderer.invoke('win:maximize'),
  close: () => ipcRenderer.invoke('win:close'),

  connect: (serverId?: string) => ipcRenderer.invoke('vpn:connect', serverId),
  disconnect: () => ipcRenderer.invoke('vpn:disconnect'),
  relaunchAsAdmin: () => ipcRenderer.invoke('sys:relaunch-admin'),
  fetchExternalIp: () => ipcRenderer.invoke('sys:external-ip'),

  addSubscription: (payload: {
    name?: string;
    url: string;
    spoofProfile: string;
    customUserAgent?: string;
    sendHwid: boolean;
    autoUpdateHours: number;
  }) => ipcRenderer.invoke('sub:add', payload),
  updateSubscription: (subId: string) => ipcRenderer.invoke('sub:update', subId),
  updateSubscriptionSettings: (subId: string, patch: any) => ipcRenderer.invoke('sub:edit', subId, patch),
  deleteSubscription: (subId: string) => ipcRenderer.invoke('sub:delete', subId),

  selectServer: (serverId: string) => ipcRenderer.invoke('server:select', serverId),
  addManualUri: (uriText: string) => ipcRenderer.invoke('server:add-uri', uriText),
  saveServerNode: (node: any) => ipcRenderer.invoke('server:save-node', node),
  deleteServer: (serverId: string) => ipcRenderer.invoke('server:delete', serverId),
  pingAllServers: () => ipcRenderer.invoke('server:ping-all'),
  pingServer: (serverId: string) => ipcRenderer.invoke('server:ping-one', serverId),
  selectFastestServer: () => ipcRenderer.invoke('server:select-fastest'),

  updateRules: (rules: any) => ipcRenderer.invoke('rules:update', rules),
  listProcesses: () => ipcRenderer.invoke('sys:list-processes'),
  pickExecutable: () => ipcRenderer.invoke('sys:pick-exe'),

  updateSettings: (patch: any) => ipcRenderer.invoke('settings:update', patch),
  openExternal: (url: string) => ipcRenderer.invoke('sys:open-external', url),

  onStatusChange: (cb: (status: any) => void) => {
    const handler = (_: any, data: any) => cb(data);
    ipcRenderer.on('vpn:status', handler);
    return () => ipcRenderer.removeListener('vpn:status', handler);
  },
  onStats: (cb: (stats: any) => void) => {
    const handler = (_: any, data: any) => cb(data);
    ipcRenderer.on('vpn:stats', handler);
    return () => ipcRenderer.removeListener('vpn:stats', handler);
  },
  onLog: (cb: (entry: any) => void) => {
    const handler = (_: any, data: any) => cb(data);
    ipcRenderer.on('vpn:log', handler);
    return () => ipcRenderer.removeListener('vpn:log', handler);
  },
  onStateChange: (cb: (state: any) => void) => {
    const handler = (_: any, data: any) => cb(data);
    ipcRenderer.on('app:state', handler);
    return () => ipcRenderer.removeListener('app:state', handler);
  },
};

contextBridge.exposeInMainWorld('aether', api);
export type AetherAPI = typeof api;
