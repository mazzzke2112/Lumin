import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const platform = getArg('platform', process.platform); // win32 | darwin | linux
const arch = getArg('arch', process.arch); // x64 | arm64

const osMap = { win32: 'windows', darwin: 'darwin', linux: 'linux' };
const archMap = { x64: 'amd64', arm64: 'arm64' };

const sbOs = osMap[platform];
const sbArch = archMap[arch];
if (!sbOs || !sbArch) {
  console.error(`Unsupported platform/arch: ${platform}/${arch}`);
  process.exit(1);
}

const ext = sbOs === 'windows' ? 'zip' : 'tar.gz';
const binName = sbOs === 'windows' ? 'sing-box.exe' : 'sing-box';
const outDir = path.resolve('resources', 'bin');
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  console.log(`Fetching latest sing-box release for ${sbOs}-${sbArch}...`);
  const res = await fetch('https://api.github.com/repos/SagerNet/sing-box/releases/latest', {
    headers: { 'User-Agent': 'Lumin-VPN-Builder' },
  });
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  const rel = await res.json();

  const pattern = `${sbOs}-${sbArch}.${ext}`;
  const asset = rel.assets.find((a) => a.name.endsWith(pattern) && !a.name.includes('legacy'));
  if (!asset) {
    throw new Error(`Could not find sing-box asset matching *${pattern}`);
  }

  console.log(`Downloading ${asset.name} (${rel.tag_name})...`);
  const dl = await fetch(asset.browser_download_url, {
    headers: { 'User-Agent': 'Lumin-VPN-Builder' },
  });
  if (!dl.ok) throw new Error(`Download failed: ${dl.status}`);

  const archivePath = path.join(outDir, asset.name);
  const buf = Buffer.from(await dl.arrayBuffer());
  fs.writeFileSync(archivePath, buf);

  const extractDir = path.join(outDir, 'extracted');
  fs.rmSync(extractDir, { recursive: true, force: true });
  fs.mkdirSync(extractDir, { recursive: true });

  if (ext === 'zip') {
    if (process.platform === 'win32') {
      execSync(
        `powershell -NoProfile -Command "Expand-Archive -Path '${archivePath}' -DestinationPath '${extractDir}' -Force"`,
        { stdio: 'inherit' }
      );
    } else {
      execSync(`unzip -o "${archivePath}" -d "${extractDir}"`, { stdio: 'inherit' });
    }
  } else {
    execSync(`tar -xzf "${archivePath}" -C "${extractDir}"`, { stdio: 'inherit' });
  }

  // Locate sing-box binary recursively
  const findBin = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = findBin(full);
        if (found) return found;
      } else if (entry.name === binName) {
        return full;
      }
    }
    return null;
  };

  const found = findBin(extractDir);
  if (!found) throw new Error(`Binary ${binName} not found inside archive`);

  const targetPath = path.join(outDir, binName);
  fs.copyFileSync(found, targetPath);
  if (sbOs !== 'windows') {
    fs.chmodSync(targetPath, 0o755);
  }

  fs.rmSync(archivePath, { force: true });
  fs.rmSync(extractDir, { recursive: true, force: true });
  console.log(`Ready: ${targetPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
