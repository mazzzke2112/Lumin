# Lumin

<p align="center">
  <strong>Sleek, minimalist cross-platform VPN client powered by <code>sing-box</code></strong><br/>
  Zero-friction subscriptions with built-in <code>App is not supported</code> bypass (Incy / Happ / v2rayN / Hiddify) · Deep Hysteria2 tuning · Full VPN (TUN) & System Proxy · Smart App Split Tunneling
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Core-sing--box-blue?style=flat-square" alt="sing-box" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

## Features

- **Smart Subscriptions & «App is not supported» Bypass**
  - Automatic client spoofing (`Incy → Happ → v2rayN → HiddifyNext → Clash`) + sending `x-hwid` and device headers.
  - Parsing **Base64**, plain share links, **Clash / Mihomo YAML**, and **sing-box JSON**.
  - Subscription info banner (`announce` notices, remaining traffic, expiration date, **Support** and **Renew** buttons), automatic filtering of service placeholder entries (`0.0.0.0:1`) from the server list.
- **Full Hysteria2 (and Hysteria v1) Support**
  - Built-in **Hysteria2 Builder / Editor**: **Salamander** obfuscation, **Port Hopping (`mport` + `hop_interval`)**, **Brutal `up_mbps` / `down_mbps`**, **SNI**, **ALPN**, **Allow Insecure**.
  - Global Hysteria2 speed tuning in settings.
- **All Modern Protocols**
  - `Hysteria2`, `Hysteria v1`, `VLESS` (Reality, XTLS-Vision, WS, gRPC, HTTPUpgrade), `VMess`, `Trojan`, `Shadowsocks`, `TUIC`.
- **Two Operating Modes**
  - **Full VPN (TUN)** — virtual network adapter routing all traffic from your PC, games, and apps.
  - **System Proxy (HTTP + SOCKS5)** — works without administrator privileges and automatically resets proxy settings on disconnect.
- **Split Tunneling**
  - **App Exclusions**: "All apps", "Exclude selected", or "Only selected" — pick from running processes, `.exe` files, or enter manually.
  - **Domain & IP Rules**: quick toggles for *RU sites direct*, *Local network direct (LAN)*, *Ad blocking* + custom Direct / Proxy / Block lists.
- **Clean Flat Interface**
  - Minimalist dark design without neon or visual clutter.
  - Crisp color SVG country flags, ping checks for all locations, and auto-selection of the fastest server.
  - Real-time speed graph, external IP check, system tray, launch on startup, and log saving.

---

## Installation (Pre-built Releases)

Download a pre-built release for your system from the **[Releases](../../releases)** page:

| Platform | Distributions / Architecture | Files |
| --- | --- | --- |
| **Windows** | Windows 10 / 11 (x64, ARM64) | `Lumin-*-Windows-x64-Portable.exe`, `Lumin-*-Windows-x64-nsis.exe` (installer), `Lumin-*-Windows-x64.zip` |
| **Linux (universal)** | Any distribution (x64, ARM64) | `Lumin-*-Linux-*.AppImage`, `Lumin-*-Linux-*.tar.gz` |
| **Arch Linux** | Arch, Manjaro, EndeavourOS, CachyOS, SteamOS | `Lumin-*-Linux-*.pacman` (or `packaging/arch/PKGBUILD`) |
| **Debian / Ubuntu / Mint** | Linux Mint, Ubuntu, Debian, Pop!_OS, Kali | `Lumin-*-Linux-*.deb` |
| **Fedora / RHEL / SUSE** | Fedora, RHEL, CentOS, openSUSE | `Lumin-*-Linux-*.rpm` |
| **macOS** | Apple Silicon (M1–M4) and Intel | `Lumin-*-macOS-arm64.dmg`, `Lumin-*-macOS-x64.dmg` |

### Quick Install on Linux

- **Arch / Manjaro / EndeavourOS:**
  ```bash
  sudo pacman -U Lumin-1.0.1-Linux-x64.pacman
