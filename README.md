# Lumin

<p align="center">
  <strong>Минималистичный кроссплатформенный VPN-клиент на базе <code>sing-box</code></strong><br/>
  Подписки с обходом <code>App is not supported</code> (Incy / Happ / v2rayN / Hiddify) · Расширенная поддержка Hysteria2 · Полный VPN (TUN) & Прокси · Исключения приложений
</p>

---

## Возможности

- **Умная работа с подписками и обход «App is not supported»**
  - Автоматическая маскировка клиента (`Incy → Happ → v2rayN → HiddifyNext → Clash`) + отправка `x-hwid` и заголовков устройства.
  - Парсинг **Base64**, обычных ссылок, **Clash / Mihomo YAML** и **sing-box JSON**.
  - Инфо-баннер подписки (объявления `announce`, остаток трафика, срок действия, кнопки **Поддержка** и **Продлить**), автоматическая фильтрация служебных заглушек (`0.0.0.0:1`) из списка серверов.
- **Максимальная поддержка Hysteria2 (и Hysteria v1)**
  - Встроенный **Конструктор / редактор Hysteria2**: обфускация **Salamander**, **Port Hopping (`mport` + `hop_interval`)**, **Brutal `up_mbps` / `down_mbps`**, **SNI**, **ALPN**, **Allow Insecure**.
  - Глобальный тюнинг скорости Hysteria2 в настройках.
- **Все современные протоколы**
  - `Hysteria2`, `Hysteria v1`, `VLESS` (Reality, XTLS-Vision, WS, gRPC, HTTPUpgrade), `VMess`, `Trojan`, `Shadowsocks`, `TUIC`.
- **Два режима работы**
  - **Полный VPN (TUN)** — виртуальный сетевой адаптер, весь трафик ПК, игр и программ.
  - **Системный Прокси (HTTP + SOCKS5)** — работает без прав администратора с автоматическим сбросом прокси при отключении.
- **Раздельное туннелирование (Split Tunneling)**
  - **Исключения приложений**: «Все приложения», «Исключить выбранные» или «Только выбранные» — выбор из списка запущенных процессов, через `.exe` или вручную.
  - **Правила доменов и IP**: быстрые переключатели *Сайты РФ напрямую*, *Локальная сеть напрямую (LAN)*, *Блокировка рекламы* + собственные списки Direct / Proxy / Block.
- **Удобный плоский интерфейс**
  - Минималистичный тёмный дизайн без неона и визуального шума.
  - Настоящие цветные SVG-флаги стран, пинг всех локаций и автовыбор самого быстрого сервера.
  - График скорости в реальном времени, проверка внешнего IP, системный трей, автозапуск, сохранение логов.

---

## Установка (готовые релизы)

Скачай готовую сборку для своей системы на странице **[Releases](../../releases)**:

| Платформа | Дистрибутивы / Архитектура | Файлы |
| --- | --- | --- |
| **Windows** | Windows 10 / 11 (x64, ARM64) | `Lumin-*-Windows-x64-Portable.exe`, `Lumin-*-Windows-x64-nsis.exe` (установщик), `Lumin-*-Windows-x64.zip` |
| **Linux (универсальный)** | Любой дистрибутив (x64, ARM64) | `Lumin-*-Linux-*.AppImage`, `Lumin-*-Linux-*.tar.gz` |
| **Arch Linux** | Arch, Manjaro, EndeavourOS, CachyOS, SteamOS | `Lumin-*-Linux-*.pacman` (или `packaging/arch/PKGBUILD`) |
| **Debian / Ubuntu / Mint** | Linux Mint, Ubuntu, Debian, Pop!_OS, Kali | `Lumin-*-Linux-*.deb` |
| **Fedora / RHEL / SUSE** | Fedora, RHEL, CentOS, openSUSE | `Lumin-*-Linux-*.rpm` |
| **macOS** | Apple Silicon (M1–M4) и Intel | `Lumin-*-macOS-arm64.dmg`, `Lumin-*-macOS-x64.dmg` |

### Быстрая установка на Linux

- **Arch / Manjaro / EndeavourOS:**
  ```bash
  sudo pacman -U Lumin-1.0.1-Linux-x64.pacman
  ```
- **Linux Mint / Ubuntu / Debian:**
  ```bash
  sudo apt install ./Lumin-1.0.1-Linux-x64.deb
  ```
- **Fedora / openSUSE:**
  ```bash
  sudo dnf install ./Lumin-1.0.1-Linux-x64.rpm
  ```
- **Любой Linux (AppImage):**
  ```bash
  chmod +x Lumin-1.0.1-Linux-x64.AppImage
  ./Lumin-1.0.1-Linux-x64.AppImage
  ```

> **Подсказка для Windows:** для режима **Системный Прокси** права администратора не нужны. Для **Полного VPN (TUN)** нажми кнопку **«Запустить от админа (TUN)»** в правом верхнем углу приложения.

---

## Автоматическая сборка релизов для всех платформ (GitHub Actions)

Репозиторий включает готовый workflow [`.github/workflows/release.yml`](.github/workflows/release.yml).

Чтобы GitHub автоматически собрал и опубликовал релизы сразу для **Windows (x64/arm64)**, **macOS (Apple Silicon / Intel)** и **Linux (x64/arm64)**:

```bash
git init
git add .
git commit -m "Initial release: Lumin v1.0.1"
git tag v1.0.1
git push origin main --tags
```

GitHub Actions сам скачает `sing-box` для каждой ОС, соберёт все пакеты и прикрепит их к новому Release!

---

## Локальная сборка из исходников

Требуется **Node.js 20+**.

```bash
# 1. Установить зависимости
npm install

# 2. Скачать ядро sing-box для текущей ОС
npm run download-core

# 3. Запустить в режиме разработки
npm run dev

# 4. Собрать релиз под текущую ОС
npm run dist:win    # Windows (.exe portable + installer + zip)
npm run dist:mac    # macOS (.dmg + .zip)
npm run dist:linux  # Linux (.AppImage + .deb)
```

---

## Стек технологий

- **Core:** [sing-box](https://github.com/SagerNet/sing-box)
- **Desktop:** Electron + TypeScript
- **UI:** React 19 + Vite + Tailwind CSS v4 + Lucide Icons

---

## Лицензия

[MIT](LICENSE)
