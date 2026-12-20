import { execFile, exec } from 'child_process';
import net from 'net';
import { app } from 'electron';
import { RunningProcess } from './types';

const INTERNET_SETTINGS_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings';

function runExec(cmd: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    exec(cmd, { windowsHide: true, timeout: 8000 }, (err, stdout, stderr) => {
      if (err) reject(err);
      else resolve({ stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

function runExecFile(file: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true, timeout: 8000 }, (err, stdout, stderr) => {
      if (err) reject(err);
      else resolve({ stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

export async function isRunningAsAdmin(): Promise<boolean> {
  if (process.platform !== 'win32') return true;
  try {
    await runExec('net session');
    return true;
  } catch {
    return false;
  }
}

export async function relaunchAsAdmin(): Promise<boolean> {
  if (process.platform !== 'win32') return false;

  const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
  const exePath = portableExe || process.execPath;
  const args = portableExe ? [] : process.argv.slice(1);
  const escapedExe = exePath.replace(/'/g, "''");
  const argList = args.length > 0
    ? `-ArgumentList @(${args.map((a) => `'${a.replace(/'/g, "''")}'`).join(',')})`
    : '';
  const psScript = `Start-Process -FilePath '${escapedExe}' ${argList} -Verb RunAs`;
  try {
    await runExecFile('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-WindowStyle',
      'Hidden',
      '-Command',
      psScript,
    ]);
    app.quit();
    return true;
  } catch {
    return false;
  }
}

async function notifyWinInetRefresh(): Promise<void> {
  const ps = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinInetRefresh {
    [DllImport("wininet.dll", SetLastError = true)]
    public static extern bool InternetSetOption(IntPtr hInternet, int dwOption, IntPtr lpBuffer, int dwBufferLength);
}
"@
[WinInetRefresh]::InternetSetOption([IntPtr]::Zero, 39, [IntPtr]::Zero, 0) | Out-Null
[WinInetRefresh]::InternetSetOption([IntPtr]::Zero, 37, [IntPtr]::Zero, 0) | Out-Null
`;
  try {
    await runExecFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps]);
  } catch {

  }
}

export async function enableWindowsSystemProxy(host: string, port: number, bypassList?: string[]): Promise<void> {
  if (process.platform !== 'win32') return;
  const proxyServer = `${host}:${port}`;
  const defaultBypass = [
    'localhost',
    '127.*',
    '10.*',
    '172.16.*',
    '172.17.*',
    '172.18.*',
    '172.19.*',
    '172.2*.*',
    '172.30.*',
    '172.31.*',
    '192.168.*',
    '<local>',
    ...(bypassList || []),
  ];
  const bypassStr = Array.from(new Set(defaultBypass)).join(';');

  await runExecFile('reg.exe', ['add', INTERNET_SETTINGS_KEY, '/v', 'ProxyEnable', '/t', 'REG_DWORD', '/d', '1', '/f']);
  await runExecFile('reg.exe', ['add', INTERNET_SETTINGS_KEY, '/v', 'ProxyServer', '/t', 'REG_SZ', '/d', proxyServer, '/f']);
  await runExecFile('reg.exe', ['add', INTERNET_SETTINGS_KEY, '/v', 'ProxyOverride', '/t', 'REG_SZ', '/d', bypassStr, '/f']);
  await notifyWinInetRefresh();
}

export async function disableWindowsSystemProxy(): Promise<void> {
  if (process.platform !== 'win32') return;
  try {
    await runExecFile('reg.exe', ['add', INTERNET_SETTINGS_KEY, '/v', 'ProxyEnable', '/t', 'REG_DWORD', '/d', '0', '/f']);
    await notifyWinInetRefresh();
  } catch (err) {
    console.error('Failed to disable system proxy:', err);
  }
}

export async function listRunningProcesses(): Promise<RunningProcess[]> {
  if (process.platform !== 'win32') return [];
  const ps = `
$procs = Get-Process | Where-Object { $_.ProcessName -ne '' } | ForEach-Object {
  $p = $null
  try { $p = $_.Path } catch {}
  [PSCustomObject]@{
    name = "$($_.ProcessName).exe"
    path = if ($p) { $p } else { "" }
    title = $_.MainWindowTitle
  }
} | Sort-Object -Property name -Unique
$procs | ConvertTo-Json -Compress
`;
  try {
    const { stdout } = await runExecFile('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-WindowStyle',
      'Hidden',
      '-Command',
      ps,
    ]);
    const trimmed = stdout.trim();
    if (!trimmed) return [];
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    const ignored = new Set([
      'idle.exe',
      'system.exe',
      'registry.exe',
      'smss.exe',
      'csrss.exe',
      'wininit.exe',
      'services.exe',
      'lsass.exe',
      'svchost.exe',
      'dwm.exe',
      'conhost.exe',
      'fontdrvhost.exe',
      'memory compression.exe',
      'sing-box.exe',
    ]);
    return arr
      .filter((p: any) => p?.name && !ignored.has(String(p.name).toLowerCase()))
      .map((p: any) => ({
        name: String(p.name),
        path: String(p.path || ''),
        title: String(p.title || ''),
      }))
      .sort((a: RunningProcess, b: RunningProcess) => {
        // Put windowed apps first
        if (a.title && !b.title) return -1;
        if (!a.title && b.title) return 1;
        return a.name.localeCompare(b.name);
      });
  } catch {
    return [];
  }
}

export function tcpPing(host: string, port: number, timeoutMs = 2500): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = new net.Socket();
    let done = false;

    const finish = (ms: number) => {
      if (done) return;
      done = true;
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve(ms);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(Math.max(1, Date.now() - start)));
    socket.once('timeout', () => finish(-1));
    socket.once('error', () => finish(-1));

    try {
      socket.connect(port, host);
    } catch {
      finish(-1);
    }
  });
}

export async function fetchExternalIp(): Promise<{ ip: string; country?: string; city?: string; isp?: string } | null> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 6000);
    const res = await fetch('http://ip-api.com/json/?fields=status,country,countryCode,city,isp,query', {
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    if (data.status === 'success') {
      return {
        ip: data.query,
        country: data.countryCode ? `${data.country} (${data.countryCode})` : data.country,
        city: data.city,
        isp: data.isp,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function setAutoLaunch(enable: boolean): void {
  try {
    app.setLoginItemSettings({
      openAtLogin: enable,
      openAsHidden: true,
    });
  } catch (err) {
    console.error('Failed to set login item settings:', err);
  }
}
