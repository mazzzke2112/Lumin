<h1 align="center">Lumin</h1>

<p align="center">
  <strong>Sleek, minimalist cross-platform VPN client powered by <code>sing-box</code></strong><br>
  Zero-friction subscriptions with built-in <code>App is not supported</code> bypass (Incy / Happ / v2rayN / Hiddify) · Deep Hysteria2 tuning · Full VPN (TUN) &amp; System Proxy · Smart App Split Tunneling
</p>

<p align="center">
  <a href="https://github.com/mazzzke2112/Lumin/releases/latest">
    <img src="https://img.shields.io/github/v/release/mazzzke2112/Lumin?style=flat-square&label=Release&color=blue" alt="Latest Release" />
  </a>
  <a href="https://github.com/mazzzke2112/Lumin/releases">
    <img src="https://img.shields.io/github/downloads/mazzzke2112/Lumin/total?style=flat-square&label=Downloads&color=success" alt="Total Downloads" />
  </a>
  <a href="https://github.com/mazzzke2112/Lumin/actions">
    <img src="https://img.shields.io/github/actions/workflow/status/mazzzke2112/Lumin/build.yml?style=flat-square&label=Build" alt="Build Status" />
  </a>
  <img src="https://img.shields.io/badge/Core-sing--box-0ea5e9?style=flat-square" alt="sing-box" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey?style=flat-square" alt="Platforms" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
  </a>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#quick-install-on-linux">Linux Quick Install</a> •
  <a href="#privacy--disclaimer">Privacy</a>
</p>

<p align="center">
  <img src="docs/preview.png" alt="Lumin VPN Client Preview" width="85%" />
</p>

---

## Features

- **Smart Subscriptions & «App is not supported» Bypass**
  - Automatic client spoofing (`Incy → Happ → v2rayN → HiddifyNext → Clash`) + sending `x-hwid` and device headers.
  - Parsing **Base64**, plain share links, **Clash / Mihomo YAML**, and **sing-box JSON**.
  - Subscription info banner (`announce` notices, remaining traffic, expiration date, **Support** and **Renew** buttons) and automatic filtering of service placeholder entries (`0.0.0.0:1`).
- **Full Hysteria2 (and Hysteria v1) Support**
  - Built-in **Hysteria2 Builder / Editor**: **Salamander** obfuscation, **Port Hopping (`mport` + `hop_interval`)**, **Brutal `up_mbps` / `down_mbps`**, **SNI**, **ALPN**, and **Allow Insecure**.
  - Global Hysteria2 speed tuning in settings.
- **All Modern Protocols**
  - `Hysteria2`, `Hysteria v1`, `VLESS` (Reality, XTLS-Vision, WS, gRPC, HTTPUpgrade), `VMess`, `Trojan`, `Shadowsocks`, `TUIC`.
- **Two Operating Modes**
  - **Full VPN (TUN)** — virtual network adapter routing all traffic from your PC, games, and apps.
  - **System Proxy (HTTP + SOCKS5)** — works without administrator privileges and automatically resets proxy settings on disconnect.
- **Split Tunneling**
  - **App Exclusions:** "All apps", "Exclude selected", or "Only selected" — pick from running processes, `.exe` files, or enter manually.
  - **Domain & IP Rules:** quick toggles for *RU sites direct*, *Local network direct (LAN)*, *Ad blocking* + custom Direct / Proxy / Block lists.
- **Clean Flat Interface**
  - Minimalist dark design without neon or visual clutter.
  - Crisp color SVG country flags, ping checks for all locations, and auto-selection of the fastest server.
  - Real-time speed graph, external IP check, system tray, launch on startup, and log saving.

---

## Installation

Download a pre-built release for your system from the **[Releases](https://github.com/mazzzke2112/Lumin/releases)** page:

| Platform | Distributions / Architecture | Files |
| :--- | :--- | :--- |
| **Windows** | Windows 10 / 11 (x64, ARM64) | `Lumin-*-Windows-x64-Portable.exe`, `Lumin-*-Windows-x64-nsis.exe`, `Lumin-*-Windows-x64.zip` |
| **Linux (universal)** | Any distribution (x64, ARM64) | `Lumin-*-Linux-*.AppImage`, `Lumin-*-Linux-*.tar.gz` |
| **Arch Linux** | Arch, Manjaro, EndeavourOS, CachyOS, SteamOS | `Lumin-*-Linux-*.pacman` (or `packaging/arch/PKGBUILD`) |
| **Debian / Ubuntu / Mint** | Linux Mint, Ubuntu, Debian, Pop!\_OS, Kali | `Lumin-*-Linux-*.deb` |
| **Fedora / RHEL / SUSE** | Fedora, RHEL, CentOS, openSUSE | `Lumin-*-Linux-*.rpm` |
| **macOS** | Apple Silicon (M1–M4) and Intel | `Lumin-*-macOS-arm64.dmg`, `Lumin-*-macOS-x64.dmg` |

### Quick Install on Linux

- **Arch / Manjaro / EndeavourOS / CachyOS:**
  ```bash
  sudo pacman -U Lumin-1.0.1-Linux-x64.pacman
  ```
- **Debian / Ubuntu / Linux Mint:**
  ```bash
  sudo apt install ./Lumin-1.0.1-Linux-x64.deb
  ```
- **Fedora / RHEL / openSUSE:**
  ```bash
  sudo dnf install ./Lumin-1.0.1-Linux-x64.rpm
  ```
- **Universal AppImage:**
  ```bash
  chmod +x Lumin-1.0.1-Linux-x64.AppImage
  ./Lumin-1.0.1-Linux-x64.AppImage
  ```

---

## Privacy & Disclaimer

- **No telemetry:** Lumin does not collect analytics, usage statistics, or personal data. All connections go directly through the bundled `sing-box` core.
- **Disclaimer:** This project is an open-source GUI client intended for educational and lawful network privacy purposes only. Users are responsible for complying with local laws and service terms.

---

## License

Distributed under the [MIT License](LICENSE).
