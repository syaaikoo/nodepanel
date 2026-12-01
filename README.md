<div align="center">

<a href="#mulai-cepat-dan-konfigurasi">
  <img src="docs/assets/banner.svg" alt="NodePanel — Dashboard Hosting Node.js Local-First" width="100%">
</a>

<br><br>

<p>
  <strong>Dashboard hosting Node.js <em>local-first</em> yang berjalan sepenuhnya di mesin Anda.</strong><br>
  Proses nyata, konsol log real-time, <strong>terminal interaktif berbasis PTY</strong>, file manager ber-sandbox, import ZIP/TAR.GZ, SQLite explorer, backup otomatis, cron job, dan akses publik instan via Cloudflare Quick Tunnel.
</p>

<p>
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-%E2%89%A520-3C873A?style=flat-square&logo=node.js&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-4.21-504B38?style=flat-square&logo=express&logoColor=F8F3D9">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-node%3Asqlite%20(WAL)-003B57?style=flat-square&logo=sqlite&logoColor=white">
  <img alt="WebSocket" src="https://img.shields.io/badge/Realtime-ws%20%2B%20%2Fproc-5F5A45?style=flat-square">
  <img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-Quick%20Tunnel-F38020?style=flat-square&logo=cloudflare&logoColor=white">
  <img alt="Frontend" src="https://img.shields.io/badge/Frontend-Vanilla%20JS%20SPA-B9B28A?style=flat-square">
</p>

<p>
  <a href="https://github.com/syaaikoo/nodepanel/blob/main/LICENSE"><img alt="License MIT" src="https://img.shields.io/github/license/syaaikoo/nodepanel?style=flat-square&color=504B38"></a>
  <a href="https://github.com/syaaikoo/nodepanel/commits/main"><img alt="Last Commit" src="https://img.shields.io/github/last-commit/syaaikoo/nodepanel?style=flat-square&color=5F5A45"></a>
  <a href="https://github.com/syaaikoo/nodepanel/stargazers"><img alt="GitHub Stars" src="https://img.shields.io/github/stars/syaaikoo/nodepanel?style=flat-square&color=B9B28A"></a>
</p>

<p>
  <a href="#tentang-dan-perbandingan">Tentang</a> ·
  <a href="#galeri-antarmuka">Galeri</a> ·
  <a href="#fitur-dan-kapabilitas">Fitur</a> ·
  <a href="#arsitektur-sistem">Arsitektur</a> ·
  <a href="#mulai-cepat-dan-konfigurasi">Mulai Cepat</a> ·
  <a href="#panduan-operasional-dan-produksi">Operasional</a> ·
  <a href="#referensi-teknis-mendalam">Referensi API &amp; DB</a> ·
  <a href="#troubleshooting">Troubleshooting</a>
</p>

</div>

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Tentang dan Perbandingan

**NodePanel** adalah panel manajemen hosting Node.js bertipe *local-first*: seluruh runtime, proses aplikasi, database, file manager, dan tunnel publik dikelola dari satu proses kontrol yang ringan — tanpa Docker daemon wajib, tanpa langkah kompilasi frontend, dan tanpa ketergantungan layanan cloud berbayar.

Antarmuka SPA dibangun menggunakan vanilla JavaScript & CSS yang mengikuti mockup desain **NodePanel – Dashboard Hosting Node.js** secara presisi dengan palet krem-olive (`#F8F3D9`, `#EBE5C2`, `#B9B28A`, `#504B38`, `#5F5A45`) serta tipografi offline **Inter**, **Space Grotesk**, dan **JetBrains Mono**.

### Posisi NodePanel

| Aspek | NodePanel | PM2 / CLI Manual | Panel Multi-Tenant (Pterodactyl / aaPanel) |
| :--- | :--- | :--- | :--- |
| **Kebutuhan Setup** | 1 perintah (`./start.sh`), tanpa Docker | Manual via terminal & skrip terpisah | Daemon, container, DB eksternal, & setup kompleks |
| **Konsol & Telemetri** | WebSocket real-time, stdin, **terminal PTY + xterm**, `/proc` live chart | Log file / `pm2 monit` di SSH | Web console berbasis container |
| **Manajemen File & DB** | File editor, Upload, Import ZIP/TAR.GZ, SQLite UI | SCP/SFTP & CLI terpisah | SFTP / File Manager + DB terpisah |
| **Multi-Versi Node.js** | Unduh otomatis Node 18/20/22/24 + SHA-256 | NVM / instalasi manual per versi | Perlu image Docker terpisah |
| **Akses Publik Instan** | Cloudflare Quick Tunnel + reverse proxy `/s/<slug>/` | Setup Nginx/Caddy/ngrok manual | Wajib domain + Nginx/Traefik |
| **Cocok Untuk** | Homelab, demo klien, workshop, prototipe, dev lokal | Server headless minimalis | Hosting komersial multi-pengguna |

> [!NOTE]
> **Batasan Desain:** NodePanel dirancang untuk satu host Linux dengan kontrol penuh lokal (*single-node / trusted team*). Aplikasi ini bukan pengganti orkestrator container multi-tenant berisolasi kernel seperti Kubernetes atau Pterodactyl Wings.

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Galeri Antarmuka

<div align="center">
  <img src="docs/screenshots/konsol.png" alt="NodePanel — Halaman Konsol Real-Time" width="96%">
  <p><sub><b>Konsol Server</b> — Streaming log real-time via WebSocket, kirim input <code>stdin</code>, grafik CPU/RAM/disk/jaringan, serta ringkasan file, backup, dan jadwal.</sub></p>
</div>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/file.png" alt="Halaman File Manager" width="100%">
      <br><sub><b>File Manager &amp; Arsip</b> — Jelajah direktori ber-sandbox, editor teks, pencarian file, multi-upload, serta preview &amp; ekstrak arsip ZIP/TAR.GZ.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/database.png" alt="Halaman Database SQLite" width="100%">
      <br><sub><b>SQLite Explorer</b> — Deteksi otomatis file <code>.db</code>/<code>.sqlite</code>/<code>.sqlite3</code>, inspeksi skema tabel, dan eksekusi query SQL langsung.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jaringan.png" alt="Halaman Jaringan & Tunnel" width="100%">
      <br><sub><b>Jaringan &amp; Tunnel</b> — Manajemen port lokal (<code>127.0.0.1</code>), kontrol Cloudflare Quick Tunnel, dan reverse proxy <code>/s/&lt;slug&gt;/</code>.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/backup.png" alt="Halaman Backup" width="100%">
      <br><sub><b>Backup &amp; Restore</b> — Arsip <code>tar.gz</code> (tanpa <code>node_modules</code>), retensi otomatis, kunci anti-hapus, unduh, dan pulihkan.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/template.png" alt="Halaman Template Egg" width="100%">
      <br><sub><b>Katalog Template (Egg)</b> — Inisialisasi cepat dari template <i>Discord Bot</i>, <i>Express API</i>, <i>Telegram Bot</i>, <i>Import ZIP</i>, atau <i>Blank</i>.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/server.png" alt="Halaman Semua Server" width="100%">
      <br><sub><b>Semua Server</b> — Daftar seluruh aplikasi aktif/berhenti, runtime Node yang dipakai, alokasi port, dan kontrol cepat.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/admin.png" alt="Halaman Admin" width="100%">
      <br><sub><b>Administrasi &amp; Audit</b> — Log aktivitas sistem, informasi host Linux, manajemen akun admin/operator, dan restart panel.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/login.png" alt="Halaman Login" width="100%">
      <br><sub><b>Autentikasi Aman</b> — Cookie sesi <code>HttpOnly</code>, hash <code>scrypt</code>, proteksi CSRF per sesi, dan pembatasan percobaan login.</sub>
    </td>
  </tr>
</table>

<sub>*Data yang tampil pada tangkapan layar merupakan data demonstrasi. Seluruh UI dirender dari aset CSS dan font lokal tanpa framework eksternal.*</sub>

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Fitur dan Kapabilitas

### 1. Runtime & Process Engine
- **Proses Nyata Terisolasi (`src/processes.js`):** Menjalankan aplikasi via `/bin/sh -c "exec ..."` dengan grup proses terpisah (`detached: true`), binding default `HOST=127.0.0.1`, serta injeksi variabel `PORT`, `NODEPANEL_APP`, dan `NODEPANEL_DATA`.
- **Graceful Shutdown & Auto-Restart:** Mengirim `SIGTERM` dengan masa tunggu hingga **8 detik** sebelum `SIGKILL`. Jika proses berhenti tak terduga dan `auto_restart` aktif, panel menjadwalkan restart dengan *exponential backoff* (`3 detik × percobaan`, maksimal `30 detik`).
- **Manajer Runtime Node.js (`src/runtimes.js`):** Mengunduh binary resmi **Node.js 18 / 20 / 22 / 24** (`linux-x64` atau `linux-arm64`, mengikuti arsitektur host) langsung dari `nodejs.org/dist`, memverifikasi integritas **SHA-256** (`SHASUMS256.txt`), menguji eksekusi binary, dan menyimpannya per versi di `DATA_DIR/runtimes/`.
- **Streaming Log & Telemetri `/proc` (`src/stats.js`):** Buffer memori **3.000 baris** + persistensi disk (`DATA_DIR/logs/<slug>.log`), flush batch setiap **120 ms** melalui WebSocket, serta sampling pohon proses `/proc` (CPU, RSS memory, disk, dan jaringan) setiap **2 detik**.

### 2. Terminal Interaktif (PTY)
- **Shell penuh di browser (`src/pty.js`, `public/js/pages/terminal.js`):** Terminal berbasis **xterm.js** + **`node-pty`** dengan TTY sungguhan — mendukung `Ctrl+C`, job control, tab completion, arrow history, warna 256-bit, `vim`, `top`, `less`, dan resize dinamis melalui `FitAddon`.
- **Dua scope terminal:** **Aplikasi** membuka shell di `DATA_DIR/apps/<slug>` dengan `PATH` runtime Node aplikasi; **Host** membuka shell di direktori home server dan hanya tersedia untuk role `admin`.
- **Fallback engine:** Jika native `node-pty` gagal dimuat, panel otomatis memakai bridge **`python3` pty** (`src/pty-helper.py`). Engine dapat dipaksa lewat `NODEPANEL_PTY_ENGINE=node-pty|python3-pty`.
- **Kontrol sesi:** Maksimal **12 sesi** global dan **4 sesi per akun**, idle timeout default **30 menit**, audit `terminal.open` / `terminal.close`, serta pembersihan otomatis saat WebSocket ditutup atau panel dimatikan.
- **Bukan sandbox:** Shell aplikasi berjalan sebagai user proses panel. Operator dapat mengakses file host yang dapat dibaca user tersebut; isolasi kernel tetap memerlukan container/user terpisah.

### 3. Pengelolaan Aplikasi, File & Arsip
- **5 Template (Egg) Siap Pakai (`src/templates.js`):** *Discord Bot*, *Express API*, *Telegram Bot*, *Import ZIP*, dan *Blank (Node.js)*.
- **Wizard Import ZIP / TAR.GZ (`src/archive.js`):** Unggah arsip proyek hingga **512 MiB** (dapat dikonfigurasi via `max_zip_mb`), deteksi otomatis `package.json`, deteksi folder root tunggal (*strip root*), opsi `merge` atau `replace`, backup otomatis sebelum menimpa file, serta progres real-time via WebSocket.
- **File Manager Ber-Sandbox (`src/files.js`):** Jelajah direktori, buat folder, edit file teks, rename, hapus, pencarian isi/nama file, dan multi-upload dengan validasi path traversal (`safeJoin`).
- **SQLite Explorer:** Pemindaian otomatis database `.db` / `.sqlite` / `.sqlite3` hingga kedalaman 5 direktori di folder aplikasi, inspeksi skema tabel, dan eksekusi query SQL langsung dari browser.
- **Backup & Cron Scheduler (`src/backups.js`, `src/schedules.js`):**
  - Arsip `tar.gz` otomatis mengecualikan `node_modules`, `.git`, dan `.cache`; mendukung kunci anti-hapus (`locked`) dan kebijakan retensi (`max_backups` default `5`).
  - Penjadwal berbasis `node-cron` mendukung 6 jenis tugas: `restart`, `start`, `stop`, `backup`, `clearlog`, dan `command` (`/bin/sh`), lengkap dengan tombol uji jalan manual.

### 4. Jaringan, Reverse Proxy & Akses Publik
- **Reverse Proxy HTTP + WebSocket (`src/proxy.js`):** Setiap aplikasi dapat diakses pada `/s/<slug>/` dengan penerusan HTTP maupun WebSocket `upgrade`, penulisan ulang header redirect `Location` absolut agar tetap berada di dalam prefix `/s/<slug>/`, serta pengaturan akses `public` atau wajib login panel.
- **Cloudflare Quick Tunnel (`src/tunnel.js`):** Mengunduh otomatis binary `cloudflared` sesuai arsitektur host (`cloudflared-linux-amd64` atau `cloudflared-linux-arm64`) ke `DATA_DIR/bin/cloudflared`, menerbitkan URL publik `https://*.trycloudflare.com` tanpa perlu akun Cloudflare, dan memulihkan koneksi bila tunnel terputus.

### 5. Keamanan & Kontrol Akses
- **Autentikasi & Kriptografi (`src/auth.js`, `src/util.js`):** Kata sandi di-hash menggunakan **`crypto.scryptSync`** (salt acak 16-byte, turunan kunci 64-byte) dan diverifikasi dengan **`crypto.timingSafeEqual`**.
- **Sesi, CSRF & RBAC:** Cookie `np_session` (`HttpOnly`, `SameSite=Lax`, `Secure` otomatis di balik HTTPS/`X-Forwarded-Proto`, masa berlaku 7 hari), validasi `x-csrf-token` pada seluruh mutasi API, pembatasan role (`admin` vs `operator`), dan rate limiter login (**10 percobaan / 10 menit / IP**).
- **Audit Trail (`src/audit.js`):** Mencatat login, perubahan aplikasi, eksekusi backup, jadwal, koneksi tunnel, hingga tindakan administratif ke database dengan siaran langsung ke UI.

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Arsitektur Sistem

```mermaid
flowchart TB
    Browser["Browser SPA<br/>Vanilla JS + CSS (No Build Step)"]
    Ext["Klien Eksternal / Webhook"]
    CF["Cloudflare Quick Tunnel<br/>https://*.trycloudflare.com"]

    subgraph Core["NodePanel Core · server.js (:7000)"]
        direction TB
        HTTP["Express 4 HTTP Server<br/>Cookie Session + CSRF + Rate Limit"]
        WS["WebSocket Server (/ws + /ws/pty)<br/>Log · Stats · Tunnel · Audit · Terminal PTY"]
        Proxy["Reverse Proxy (/s/:slug/*)<br/>HTTP + WS Upgrade + Rewrite Location"]
        API["REST API (/api/*)<br/>Auth · Apps · Files · Archive · DB · Backup · Cron"]
        HTTP --> Proxy
        HTTP --> API
    end

    subgraph Storage["DATA_DIR (./data)"]
        DB[("panel.db<br/>SQLite WAL + FK")]
        AppsDir["apps/&lt;slug&gt;/<br/>Kode &amp; File Aplikasi"]
        Backups["backups/<br/>Arsip tar.gz"]
        Logs["logs/<br/>Log Proses"]
        Runtimes["runtimes/<br/>Node 18 / 20 / 22 / 24"]
        Bin["bin/cloudflared"]
    end

    subgraph Workers["Child Processes (127.0.0.1)"]
        App1["App #1 (:3001)<br/>Detached Node Process"]
        App2["App #2 (:3002)<br/>Detached Node Process"]
    end

    Browser -->|HTTPS / HTTP| CF
    Browser -->|Lokal / Direct| HTTP
    Ext -->|HTTPS| CF
    CF -->|http://127.0.0.1:7000| HTTP
    Browser <-->|WS| WS
    API --> DB
    API --> AppsDir
    API --> Backups
    API --> Runtimes
    API --> Bin
    Proxy <-->|HTTP / WS| App1
    Proxy <-->|HTTP / WS| App2
    Core -->|spawn + /proc stats| App1
    Core -->|spawn + /proc stats| App2
    App1 -.-> Logs
    App2 -.-> Logs
```

<details>
<summary><strong>Lihat Diagram Alur Siklus Hidup Proses, Telemetri &amp; Reverse Proxy</strong></summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna (Browser SPA)
    participant API as Express API (/api)
    participant RT as Runtimes (SHA-256)
    participant PM as Process Manager
    participant Proc as Node App (127.0.0.1:3001)
    participant Stats as /proc Sampler (2s)
    participant WS as WebSocket (/ws)

    User->>API: POST /api/apps/:slug/start (x-csrf-token)
    API->>PM: start(slug)
    PM-->>WS: broadcast { type: "app-status", status: "starting" }
    PM->>RT: ensureVersion(node_version)
    RT-->>PM: Binary Node terverifikasi SHA-256
    PM->>Proc: spawn(/bin/sh -c "exec ...", detached: true)
    PM-->>WS: broadcast { type: "app-status", status: "running", pid }

    loop Setiap 120ms (jika ada log baru)
        Proc-->>PM: stdout / stderr
        PM-->>WS: broadcast { type: "log", slug, lines }
    end

    loop Setiap 2 detik
        Stats->>Proc: Baca /proc/<pid>/stat & statm + /proc/net/dev
        Stats-->>WS: broadcast { type: "stats", apps, host, sample }
    end

    User->>API: HTTP/WS ke /s/:slug/*
    API->>Proc: Proxy ke 127.0.0.1:3001 (rewrite Location)
```

</details>

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Mulai Cepat dan Konfigurasi

### Prasyarat Sistem

| Komponen | Persyaratan | Keterangan |
| :--- | :--- | :--- |
| **Node.js** | `>= 20` (disarankan **22** / **24**) | Diperlukan untuk modul bawaan `node:sqlite` (`DatabaseSync`) |
| **Sistem Operasi** | **Linux x64** atau **Linux ARM64 (64-bit)** | Sampling telemetri memakai `/proc`; binary runtime & `cloudflared` dipilih otomatis sesuai arsitektur host |
| **Utilitas CLI** | `bash`, `tar`, dan `unzip` / `7z` *(opsional)* | `tar` wajib untuk backup/ekstrak; `unzip` atau `7z` untuk fitur import arsip `.zip` |
| **Jaringan** | Akses internet pada start awal | Untuk unduh runtime Node.js (`nodejs.org`) dan `cloudflared` (`github.com`) |

### Dukungan ARM64 (Raspberry Pi / VPS ARM)

Panel berjalan di host **ARM64 64-bit** seperti Raspberry Pi 4/5 (Raspberry Pi OS 64-bit), VPS ARM (Oracle Ampere, AWS Graviton, Hetzner CAX), dan sebagainya — tanpa konfigurasi tambahan.

- **Deteksi otomatis:** `src/platform.js` memetakan `process.arch` (`x64`, `arm64`) ke artifact resmi; `uname -m` (`x86_64`, `aarch64`) dilaporkan oleh `start.sh`.
- **Runtime Node.js:** diunduh sebagai `node-v<versi>-linux-arm64.tar.gz`, diverifikasi SHA-256, lalu diuji dengan `node -v` sebelum dipakai.
- **Cloudflare Tunnel:** memakai `cloudflared-linux-arm64` secara otomatis.
- **Isolasi arsitektur:** hanya runtime untuk arsitektur host yang dianggap terpasang. Jika `DATA_DIR` dipindah dari mesin x64 ke ARM (atau sebaliknya), binary arsitektur lama diabaikan, bukan dijalankan.
- **ARM 32-bit tidak didukung:** Raspberry Pi OS 32-bit (`armv7l`) ditolak dengan pesan yang jelas karena Node.js 24 tidak lagi menyediakan binary `linux-armv7l`. Gunakan OS 64-bit.
- **glibc, bukan musl:** binary resmi Node.js menargetkan glibc. Pada Alpine/musl atau sistem dengan glibc terlalu tua, uji eksekusi akan gagal dan panel menampilkan penyebabnya alih-alih menjalankan binary yang rusak.

### Instalasi Satu Perintah

```bash
git clone https://github.com/syaaikoo/nodepanel.git
cd nodepanel
./start.sh
```

Script [`start.sh`](start.sh) secara otomatis memverifikasi versi Node.js `>= 20`, menjalankan `npm install` bila `node_modules` belum ada, mengekstrak font offline mockup bila diperlukan, dan menjalankan panel di **`http://localhost:7000`**.

<details>
<summary><strong>Opsi Instalasi Manual &amp; Daftar Skrip NPM</strong></summary>

```bash
# Instalasi manual
npm install
node server.js

# Skrip NPM yang tersedia di package.json
npm start        # Menjalankan panel produksi (node server.js)
npm run dev      # Mode pengembangan dengan auto-reload (node --watch server.js)
npm run fonts    # Mengekstrak ulang font .woff2 dari file HTML mockup ke public/fonts/
```

</details>

### Variabel Lingkungan & Pengaturan Default

| Variabel ENV | Default | Keterangan |
| :--- | :--- | :--- |
| `PANEL_PORT` | `7000` | Port HTTP/WebSocket panel sekaligus target forwarding Cloudflare Tunnel |
| `DATA_DIR` | `./data` | Direktori penyimpanan database SQLite, aplikasi, log, backup, runtime Node, dan `cloudflared` |
| `NODEPANEL_PTY_ENGINE` | *(otomatis)* | Paksa engine terminal: `node-pty` atau `python3-pty` |
| `NODEPANEL_PTY_IDLE_MS` | `1800000` | Idle timeout sesi terminal dalam milidetik; `0` menonaktifkan timeout |
| `NODEPANEL_PTY_MAX_SESSIONS` | `12` | Batas total sesi terminal aktif di seluruh panel |
| `NODEPANEL_PTY_MAX_PER_USER` | `4` | Batas sesi terminal aktif per akun |

Contoh menjalankan pada port dan direktori data kustom:

```bash
PANEL_PORT=8080 DATA_DIR="$HOME/nodepanel-data" ./start.sh
```

<details>
<summary><strong>Pengaturan Default di Database (<code>settings</code>)</strong></summary>

| Kunci | Nilai Default | Fungsi |
| :--- | :--- | :--- |
| `panel_name` | `NodePanel` | Nama panel yang tampil di header & endpoint `/api/health` |
| `timezone` | `Asia/Jakarta` | Zona waktu tampilan tanggal dan jadwal |
| `tunnel_auto` | `true` | Otomatis menjalankan Cloudflare Quick Tunnel saat panel dimulai |
| `backup_retention` | `30` | Referensi retensi hari backup pada pengaturan panel |
| `max_backups` | `5` | Jumlah maksimal backup tidak terkunci per aplikasi sebelum dirotasi |
| `max_upload_mb` | `100` | Batas unggahan file di File Manager (MiB) |
| `max_zip_mb` | `512` | Batas unggahan arsip pada wizard import ZIP/TAR.GZ (MiB) |
| `max_zip_entries` | `5000` | Jumlah maksimum entri file dalam arsip impor |
| `max_extract_mb` | `2048` | Batas total ukuran hasil ekstraksi arsip (MiB) |
| `default_node` | `'20'` | Versi mayor Node.js default saat membuat server baru |
| `panel_port` | `7000` | Port panel yang tercatat pada konfigurasi |

</details>

### Login Pertama

| Username | Password | Role |
| :--- | :--- | :--- |
| `admin` | `admin` | `admin` |

1. Buka `http://localhost:7000` dan masuk menggunakan kredensial di atas.
2. Segera buka **Admin → Akun** (atau ganti kata sandi) sebelum menyalakan akses publik.
3. Klik **Buat server**, pilih salah satu dari **5 Template (Egg)** atau unggah proyek melalui **Import ZIP**, lalu jalankan server pertama Anda.

> [!WARNING]
> **Keamanan Kredensial Awal:** Petunjuk kredensial `admin / admin` hanya ditampilkan di halaman login apabila diakses melalui `localhost`. Jangan pernah membagikan URL Quick Tunnel sebelum mengganti kata sandi default!

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Panduan Operasional dan Produksi

Bagian ini ditujukan bagi Anda yang ingin menjalankan NodePanel secara persisten di VPS, homelab, atau server lokal di balik domain sendiri.

### 1. Menjalankan sebagai Service (`systemd`)

Buat unit file `/etc/systemd/system/nodepanel.service` (sesuaikan `User`, `WorkingDirectory`, dan path binary `node`):

```ini
[Unit]
Description=NodePanel — Dashboard Hosting Node.js Local-First
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=nodepanel
Group=nodepanel
WorkingDirectory=/opt/nodepanel
Environment=NODE_ENV=production
Environment=PANEL_PORT=7000
Environment=DATA_DIR=/var/lib/nodepanel
ExecStart=/usr/bin/node /opt/nodepanel/server.js
Restart=on-failure
RestartSec=5
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

Aktifkan dan pantau log layanan:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now nodepanel
sudo journalctl -u nodepanel -f
```

### 2. Reverse Proxy dengan Domain Sendiri (Caddy & Nginx)

Karena NodePanel memanfaatkan **WebSocket** (`/ws` untuk panel dan `/s/<slug>/*` untuk aplikasi) serta **streaming upload arsip besar**, pastikan reverse proxy meneruskan header `Upgrade`, `Connection`, `X-Forwarded-Proto`, dan memiliki batas body yang cukup.

<details>
<summary><strong>Konfigurasi Caddyfile (HTTPS Otomatis Let's Encrypt)</strong></summary>

```caddyfile
panel.domainanda.com {
    reverse_proxy 127.0.0.1:7000 {
        header_up X-Forwarded-Proto {scheme}
        header_up X-Real-IP {remote_host}
    }
}
```

</details>

<details>
<summary><strong>Konfigurasi Nginx (Lengkap dengan WebSocket &amp; Upload Limit)</strong></summary>

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    server_name panel.domainanda.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name panel.domainanda.com;

    # Sesuaikan path sertifikat TLS Anda (Certbot / Cloudflare Origin)
    ssl_certificate     /etc/letsencrypt/live/panel.domainanda.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/panel.domainanda.com/privkey.pem;

    # Selaraskan dengan pengaturan max_upload_mb / max_zip_mb (default import 512 MiB)
    client_max_body_size 512m;
    proxy_read_timeout 300s;
    proxy_send_timeout 300s;

    location / {
        proxy_pass http://127.0.0.1:7000;
        proxy_http_version 1.1;

        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Wajib untuk WebSocket (/ws dan /s/<slug>/*)
        proxy_set_header Upgrade           $http_upgrade;
        proxy_set_header Connection        $connection_upgrade;
    }
}
```

</details>

### 3. Cloudflare Quick Tunnel vs Named Tunnel

- **Quick Tunnel (Bawaan Panel):** Ideal untuk demo cepat tanpa akun. URL `https://<acak>.trycloudflare.com` bersifat *ephemeral* (berubah setiap restart). Bila tidak digunakan, matikan tunnel di halaman **Jaringan** atau set `tunnel_auto` ke nonaktif.
- **Named Tunnel (Domain Tetap):** Untuk produksi dengan domain tetap di Cloudflare tanpa membuka port VPS, nonaktifkan `tunnel_auto` di panel lalu jalankan `cloudflared tunnel run --token <TOKEN>` yang diarahkan ke `http://127.0.0.1:7000`.

### 4. Checklist Security Hardening

- [ ] **Ganti kata sandi `admin`** segera setelah login pertama, dan gunakan akun role `operator` untuk pengguna non-administrator.
- [ ] **Batasi Terminal Host:** Scope `host` hanya tersedia untuk `admin` dan memberikan akses shell setara user proses panel. Pastikan akun admin tepercaya, dan periksa audit `terminal.open` / `terminal.close`.
- [ ] **Pahami Batas Terminal Aplikasi:** Shell aplikasi berjalan sebagai user yang sama dengan panel, bukan sandbox. Operator dapat membaca file host yang dapat diakses user tersebut. Isolasi nyata memerlukan container atau system user terpisah.
- [ ] **Teruskan WebSocket dengan Benar:** Reverse proxy harus meneruskan header `Upgrade`/`Connection` untuk `/ws` dan `/ws/pty`, serta mengirim `X-Forwarded-Proto` dan `X-Forwarded-Host` agar validasi origin tetap akurat.
- [ ] **Batasi port di Firewall (`ufw`):** Aplikasi di dalam NodePanel mendengarkan `127.0.0.1:<port>`. Tutup akses publik langsung ke rentang port aplikasi (`3001+`) dan port `7000` bila sudah berada di balik Nginx/Caddy/Cloudflare Tunnel.
- [ ] **Lindungi Aplikasi Internal:** Matikan opsi **Publik** pada pengaturan aplikasi bila aplikasi di `/s/<slug>/` hanya boleh diakses setelah login ke NodePanel.
- [ ] **Kunci Backup Kritis:** Aktifkan fitur **Lock** pada snapshot backup penting agar tidak ikut terhapus oleh rotasi otomatis `max_backups`.
- [ ] **Cadangkan `DATA_DIR` Secara Berkala:** File `DATA_DIR/panel.db` (SQLite WAL) bersama `DATA_DIR/apps/` dan `DATA_DIR/backups/` memuat seluruh state panel Anda.

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Referensi Teknis Mendalam

Buka setiap bagian di bawah ini untuk melihat detail arsitektural langsung dari implementasi kode aktual.

<details>
<summary><strong>1. Katalog 14 Halaman SPA &amp; Navigasi</strong></summary>

| Grup | Halaman | Route Hash | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| **Server** | **Konsol** | `#/konsol` | Log real-time, input `stdin`, kontrol start/stop/restart/kill, grafik CPU/RAM/disk/net, ringkasan |
| **Server** | **Terminal** | `#/terminal` | Shell interaktif PTY + xterm: scope aplikasi/host, resize, copy/paste, reconnect, dan layar penuh |
| **Server** | **File** | `#/file` | File manager ber-sandbox, editor kode/teks, multi-upload, pencarian, ekstrak & import arsip |
| **Server** | **Database** | `#/database` | Pemindai file SQLite aplikasi, penampil skema tabel, dan konsol query SQL |
| **Server** | **Jadwal** | `#/jadwal` | CRUD cron job (`node-cron`), 6 jenis aksi, toggle aktif/nonaktif, dan eksekusi manual |
| **Server** | **Pengguna** | `#/pengguna` | Kelola akun panel (`admin` / `operator`), ubah peran, reset kata sandi |
| **Server** | **Backup** | `#/backup` | Buat arsip `tar.gz`, kunci anti-hapus, unduh, pulihkan (*restore*), dan hapus |
| **Server** | **Jaringan** | `#/jaringan` | Port lokal, URL publik `/s/<slug>/`, dan kontrol Cloudflare Quick Tunnel |
| **Server** | **Startup** | `#/startup` | Pilih versi Node (`18`/`20`/`22`/`24`), file utama, command startup, env vars, auto-start/restart |
| **Server** | **Pengaturan** | `#/pengaturan` | Nama panel, timezone, batas unggah (`max_upload_mb`), retensi backup, dan Node default |
| **Administrasi** | **Semua Server** | `#/server` | Ikhtisar seluruh aplikasi, status live, port, node, serta pembuatan & import aplikasi |
| **Administrasi** | **Node** | `#/node` | Informasi node lokal (`sg-01`) serta pengelolaan instalasi runtime Node.js |
| **Administrasi** | **Template (Egg)** | `#/template` | Katalog template aplikasi siap pakai dan instalasi cepat |
| **Administrasi** | **Admin** | `#/admin` | Audit log global, info OS/CPU/memori host, akun pengguna, dan restart proses panel |

</details>

<details>
<summary><strong>2. Referensi Lengkap REST API &amp; Contoh <code>curl</code></strong></summary>

Seluruh endpoint mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) mewajibkan header **`x-csrf-token`** (diambil dari `GET /api/me`) dan cookie sesi **`np_session`**.

| Kategori | Metode | Endpoint | Keterangan |
| :--- | :--- | :--- | :--- |
| **Kesehatan & Auth** | `GET` | `/api/health` | Status kesehatan panel (publik) |
| **Kesehatan & Auth** | `POST` | `/api/auth/login`, `/api/auth/logout` | Masuk (rate limit 10/10m) & keluar sesi |
| **Kesehatan & Auth** | `GET` | `/api/me` | Profil pengguna aktif, sesi, & token CSRF |
| **Kesehatan & Auth** | `POST` | `/api/account/password` | Ganti kata sandi akun sendiri |
| **Aplikasi & Proses** | `GET` / `POST` | `/api/apps` | Daftar aplikasi / buat aplikasi dari template |
| **Aplikasi & Proses** | `GET` / `PATCH` / `DELETE` | `/api/apps/:slug` | Detail / ubah konfigurasi startup & env / hapus |
| **Aplikasi & Proses** | `POST` | `/api/apps/:slug/start` · `stop` · `restart` · `kill` | Kontrol siklus hidup proses |
| **Aplikasi & Proses** | `POST` | `/api/apps/:slug/install` | Jalankan instalasi dependency (`npm`/`pnpm`/`yarn`) |
| **Aplikasi & Proses** | `POST` | `/api/apps/:slug/input` | Kirim baris teks ke `stdin` proses berjalan |
| **Terminal PTY** | `GET` | `/api/terminal/info` | Ketersediaan engine, shell, scope, dan batas sesi terminal |
| **Terminal PTY** | `WS` | `/ws/pty?scope=app\|host&slug=<slug>&cols=80&rows=24` | Shell interaktif PTY (cookie sesi; host hanya admin) |
| **Aplikasi & Proses** | `GET` / `DELETE` | `/api/apps/:slug/logs`, `/api/apps/:slug/logs/download` | Baca, hapus, & unduh log aplikasi |
| **Aplikasi & Proses** | `GET` | `/api/apps/:slug/stats`, `/api/apps/:slug/activity` | Telemetri resource & riwayat audit per aplikasi |
| **Import & Arsip** | `POST` / `DELETE` | `/api/import/inspect`, `/api/import/:token` | Unggah & inspeksi ZIP/TAR.GZ, atau batalkan sesi |
| **Import & Arsip** | `POST` | `/api/apps/import` | Buat aplikasi baru langsung dari arsip terinspeksi |
| **Import & Arsip** | `POST` | `/api/apps/:slug/files/import` | Ekstrak arsip unggahan ke aplikasi yang ada |
| **Import & Arsip** | `GET` / `POST` | `/api/apps/:slug/files/archive`, `/api/apps/:slug/files/extract` | Pratinjau & ekstrak arsip yang sudah ada di file manager |
| **File Manager** | `GET` / `PUT` / `POST` / `DELETE` | `/api/apps/:slug/files`, `/files/read`, `/mkdir`, `/rename`, `/download`, `/search`, `/upload` | Operasi file & direktori ber-sandbox |
| **Database SQLite** | `GET` / `POST` | `/api/apps/:slug/databases`, `/databases/schema`, `/databases/query` | Daftar file DB, skema tabel, & eksekusi SQL |
| **Backup** | `GET` / `POST` | `/api/apps/:slug/backups` | Daftar & buat backup `tar.gz` |
| **Backup** | `POST` / `PATCH` / `DELETE` / `GET` | `/api/backups/:id/restore`, `/api/backups/:id`, `/download` | Restore, toggle lock, hapus, & unduh backup |
| **Jadwal** | `GET` / `POST` / `PATCH` / `DELETE` | `/api/schedules`, `/api/schedules/:id`, `/api/schedules/:id/run` | Kelola cron job & uji eksekusi manual |
| **Sistem & Admin** | `GET` / `PATCH` | `/api/settings`, `/api/nodes`, `/api/nodes/:id` | Pengaturan global & node *(admin untuk mutasi)* |
| **Sistem & Admin** | `GET` / `POST` / `PATCH` / `DELETE` | `/api/users`, `/api/users/:id` | Manajemen pengguna & peran *(admin)* |
| **Sistem & Admin** | `GET` / `POST` | `/api/tunnel`, `/api/tunnel/:action(start\|stop\|restart)` | Status & kontrol Cloudflare Quick Tunnel |
| **Sistem & Admin** | `GET` / `POST` | `/api/templates`, `/api/runtimes/:version/install` | Katalog Egg & pasang runtime Node.js |
| **Sistem & Admin** | `GET` / `POST` | `/api/system`, `/api/system/restart`, `/api/system/audit/clear` | Info host, restart panel, & bersihkan audit *(admin)* |
| **Sistem & Admin** | `GET` | `/api/audit`, `/api/ports`, `/api/search` | Audit log, daftar port terpakai, & pencarian global |

**Contoh otomasi dengan `curl` & `jq`:**

```bash
# 1. Login dan simpan cookie sesi
curl -c cookies.txt -H 'content-type: application/json' \
  -d '{"username":"admin","password":"admin"}' \
  http://localhost:7000/api/auth/login

# 2. Ambil token CSRF dari /api/me
CSRF=$(curl -s -b cookies.txt http://localhost:7000/api/me | jq -r .csrf)

# 3. Buat dan langsung jalankan server dari template Express API
curl -b cookies.txt -H "x-csrf-token: $CSRF" -H 'content-type: application/json' \
  -d '{"name":"api-demo","template":"express-api","node_version":"22","install":true,"start":true}' \
  http://localhost:7000/api/apps
```

</details>

<details>
<summary><strong>3. Protokol WebSocket Real-Time (<code>/ws</code> &amp; <code>/ws/pty</code>)</strong></summary>

Koneksi WebSocket pada `/ws` dan `/ws/pty` diautentikasi menggunakan cookie `np_session` saat handshake HTTP `upgrade`, divalidasi terhadap header `Origin`, dan dijaga dengan heartbeat `ping`/`pong`.

| Tipe Pesan (`type`) | Arah | Deskripsi Payload |
| :--- | :--- | :--- |
| `hello` | Server → Client | Snapshot awal saat koneksi terbuka (`apps`, `tunnel`, `stats`, `at`) |
| `ping` / `pong` | Dua arah | Keep-alive aplikasi (`{ type: "ping" }` → `{ type: "pong", t }`) |
| `log` | Server → Client | Batch baris log baru (`slug`, `lines[]` dengan timestamp & sumber `stdout`/`stderr`/`daemon`/`job`) |
| `stats` | Server → Client | Telemetri 2-detik (`apps`, metrik `host`, dan riwayat `sample`) |
| `app-status` | Server → Client | Perubahan status proses (`starting`, `running`, `stopped`, `crashed`, `pid`, `exitCode`, `retries`) |
| `tunnel` | Server → Client | Perubahan status & URL Cloudflare Quick Tunnel (`status`, `url`, `pid`, `error`) |
| `import` | Server → Client | Progres ekstraksi & import arsip per `slug` (`stage`) |
| `runtime` | Server → Client | Status instalasi runtime Node.js (`version`, `status: installed \| error`) |
| `schedule-run` | Server → Client | Hasil eksekusi jadwal cron (`id`, `status`, `at`) |
| `apps-changed` | Server → Client | Sinyal sinkronisasi ulang daftar aplikasi di seluruh tab terbuka |
| `settings` | Server → Client | Pembaruan pengaturan global panel |
| `audit` | Server → Client | Entri audit log terbaru secara real-time |

**Protokol terminal `/ws/pty`:**

| Tipe / Format | Arah | Deskripsi |
| :--- | :--- | :--- |
| `ready` | Server → Client | Shell siap (`id`, `engine`, `shell`, `cwd`, `cols`, `rows`) |
| binary frame | Server → Client | Output PTY mentah (UTF-8) untuk ditulis langsung ke xterm.js |
| binary frame | Client → Server | Input mentah opsional; server meneruskannya ke PTY |
| `input` | Client → Server | `{ type: "input", data: "..." }` — ketikan, paste, atau control sequence |
| `resize` | Client → Server | `{ type: "resize", cols, rows }` — sinkronisasi ukuran TTY |
| `ping` / `pong` | Dua arah | Keep-alive terminal (`{ type: "ping" }` → `{ type: "pong", t }`) |
| `exit` | Server → Client | Shell selesai (`code`, `signal`, opsional `error`) |
| `error` | Server → Client | Gagal membuka sesi (misalnya limit tercapai atau engine tidak tersedia) |

Sesi bersifat **ephemeral**: menutup WebSocket atau berpindah halaman menghentikan shell. Reconnect membuka shell baru.

</details>

<details>
<summary><strong>4. Skema Database SQLite (<code>panel.db</code>) &amp; Tata Letak <code>DATA_DIR</code></strong></summary>

Database menggunakan modul native **`node:sqlite`** (`DatabaseSync`) dengan `PRAGMA journal_mode = WAL;` dan `PRAGMA foreign_keys = ON;`.

| Tabel | Kolom Kunci &amp; Relasi | Kegunaan |
| :--- | :--- | :--- |
| `users` | `id`, `username` (UNIQUE), `name`, `password` (scrypt), `role`, `created_at` | Akun administrator & operator |
| `sessions` | `id`, `user_id`, `csrf`, `created_at`, `expires_at` | Sesi cookie aktif & token CSRF (TTL 7 hari) |
| `settings` | `key` (PK), `value` (JSON) | Pengaturan panel & status onboarding |
| `nodes` | `id`, `name`, `location`, `address`, `created_at` | Metadata node lokal (default `sg-01`) |
| `apps` | `id`, `slug` (UNIQUE), `template`, `node_version`, `port`, `start_command`, `env`, `auto_start`, `auto_restart`, `public` | Definisi setiap server aplikasi |
| `backups` | `id`, `app_id` → `apps(id) ON DELETE CASCADE`, `file`, `size`, `locked` | Metadata arsip backup `tar.gz` |
| `schedules` | `id`, `app_id` → `apps(id) ON DELETE CASCADE`, `kind`, `cron`, `payload`, `enabled`, `last_run`, `last_status` | Tugas terjadwal `node-cron` |
| `audit` | `id`, `app_id`, `user_id`, `action`, `detail`, `created_at` | Riwayat aktivitas (indeks `idx_audit_created`) |

**Tata Letak Direktori Penyimpanan (`DATA_DIR`):**

| Path | Isi |
| :--- | :--- |
| `DATA_DIR/panel.db` | Database SQLite utama (beserta file `-wal` dan `-shm`) |
| `DATA_DIR/apps/<slug>/` | Direktori kerja dan seluruh kode aplikasi |
| `DATA_DIR/logs/` | Log persisten setiap aplikasi (`<slug>.log`) |
| `DATA_DIR/backups/<slug>/` | Arsip backup `tar.gz` per aplikasi |
| `DATA_DIR/runtimes/` | Binary runtime resmi Node.js (`node-v*-linux-x64` atau `node-v*-linux-arm64`) & cache `index.json` |
| `DATA_DIR/bin/cloudflared` | Binary Cloudflare Tunnel yang diunduh otomatis |
| `DATA_DIR/cloudflared.log` | Log proses `cloudflared` |
| `DATA_DIR/tmp/` | Area unggahan sementara untuk proses inspeksi & staging import arsip |

Menghapus `DATA_DIR` saat panel berhenti akan mengosongkan seluruh data panel ke kondisi awal.

</details>

<details>
<summary><strong>5. Arsitektur Keamanan &amp; Guardrail Import Arsip (<code>src/archive.js</code>)</strong></summary>

1. **Perlindungan Jalur File (`safeJoin`):** Seluruh operasi File Manager, SQLite Explorer, dan target ekstraksi menormalisasi path dan memverifikasi prefix root aplikasi agar traversal (`../`) ditolak dengan status `400`.
2. **Inspeksi Sebelum Ekstraksi:** Arsip `.zip`, `.tar`, `.tgz`, atau `.tar.gz` diunggah sementara via `busboy` dengan batas ukuran `max_zip_mb` (default `512 MiB`), kemudian didaftar menggunakan `unzip`, `7z`, atau `tar`.
3. **Penolakan Entri Berbahaya:**
   - Menolak null-byte, path absolut (`/` atau `C:\`), komponen `..`, **symlink**, **hardlink**, dan arsip terenkripsi kata sandi.
   - Membatasi jumlah entri (`max_zip_entries`, default `5000`) dan total ukuran tidak terkompresi (`max_extract_mb`, default `2048 MiB`).
   - **Deteksi Zip Bomb:** Menolak arsip dengan ukuran ekstrak `> 64 MiB` apabila rasio kompresi melebihi `150×`.
4. **Staging & Verifikasi `lstat`:** File diekstrak ke direktori staging terisolasi terlebih dahulu, lalu diverifikasi dengan `lstat` sebelum dipindahkan ke folder aplikasi tujuan; mendukung backup pra-ekstraksi otomatis pada mode `replace`.

</details>

<details>
<summary><strong>6. Struktur Proyek Lengkap</strong></summary>

```text
.
├── server.js                      # Entrypoint HTTP + WebSocket + Static + Proxy
├── start.sh                       # Launcher satu perintah (cek Node ≥20, install, font, start)
├── package.json                   # Dependensi minimal (express, ws, http-proxy, node-cron, busboy, xterm, node-pty opsional)
├── src/
│   ├── db.js                      # Inisialisasi SQLite (node:sqlite), skema 8 tabel, seed default
│   ├── auth.js                    # Login, cookie sesi, CSRF, rate limit, RBAC
│   ├── audit.js                   # Pencatatan aktivitas & broadcast real-time
│   ├── apps.js                    # CRUD aplikasi, alokasi port, npm/pnpm/yarn install
│   ├── processes.js               # Spawn/stop/restart/kill, ring buffer log, stdin, backoff
│   ├── pty.js                     # Manajer terminal PTY (node-pty + fallback python, limit & idle)
│   ├── pty-helper.py              # Bridge PTY fallback berbasis modul pty Python 3
│   ├── platform.js                # Pemetaan arsitektur host (x64/ARM64) ke artifact upstream
│   ├── runtimes.js                # Unduh runtime Node 18/20/22/24 + verifikasi SHA-256 & uji eksekusi
│   ├── stats.js                   # Sampling /proc (CPU, RSS memory, disk, jaringan)
│   ├── files.js                   # Sandbox file manager & pencarian
│   ├── archive.js                 # Inspeksi & ekstraksi aman ZIP/TAR.GZ (anti zip-bomb/slip)
│   ├── backups.js                 # Backup tar.gz, retensi, kunci, & restore
│   ├── schedules.js               # Penjadwalan cron (node-cron)
│   ├── templates.js               # Katalog 5 template (Egg)
│   ├── proxy.js                   # Reverse proxy /s/<slug>/ (HTTP + WebSocket + rewrite)
│   ├── tunnel.js                  # Supervisi binary cloudflared Quick Tunnel
│   ├── routes.js                  # Seluruh endpoint REST /api/*
│   └── util.js                    # Helper kripto (scrypt), safeJoin, slugify, env parser
├── public/
│   ├── index.html                 # Shell SPA utama
│   ├── login.html                 # Halaman autentikasi
│   ├── css/
│   │   ├── app.css                # Stylesheet mockup & komponen responsif
│   │   └── fonts.css              # Deklarasi @font-face lokal
│   ├── fonts/*.woff2              # Aset font offline (Inter, Space Grotesk, JetBrains Mono)
│   └── js/
│       ├── app.js                 # Router hash, sidebar, pencarian global, notifikasi
│       ├── api.js                 # Klien REST, state global, & pengelola WebSocket
│       ├── ui.js                  # Ikon SVG, formatter, modal, toast
│       ├── create.js              # Wizard pembuatan server baru
│       ├── import.js              # Wizard import arsip ZIP/TAR.GZ
│       └── pages/*.js             # 14 modul halaman + helper common.js
├── scripts/
│   └── extract-mockup-fonts.js    # Ekstraktor font dari file HTML mockup
├── docs/
│   ├── assets/                    # Banner & divider SVG bertema krem-olive
│   └── screenshots/               # 9 tangkapan layar antarmuka untuk dokumentasi
└── data/                          # Dibuat otomatis saat runtime (tidak di-commit)
```

</details>

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Troubleshooting

| Gejala | Penyebab Umum | Solusi |
| :--- | :--- | :--- |
| `EADDRINUSE` saat menjalankan panel | Port `7000` sudah dipakai proses lain | Jalankan dengan port lain: `PANEL_PORT=8080 ./start.sh` |
| `./start.sh: Permission denied` | Bit eksekusi script belum aktif | Jalankan `chmod +x start.sh` lalu `./start.sh` |
| Tunnel gagal / `cloudflared` gagal diunduh | Koneksi terblokir atau arsitektur di luar x64/ARM64 | Unduh manual binary `cloudflared` yang sesuai arsitektur ke `DATA_DIR/bin/cloudflared`, beri `chmod +x`, lalu start dari halaman **Jaringan** |
| Pesan `ARM 32-bit tidak didukung` | Host memakai OS 32-bit (`armv7l`) | Pasang OS 64-bit (ARM64), misalnya Raspberry Pi OS 64-bit, lalu jalankan ulang `./start.sh` |
| Binary runtime `tidak dapat dijalankan di host ini` | `DATA_DIR` berisi binary arsitektur lain, atau libc tidak cocok (musl/Alpine) | Hapus folder runtime yang salah di `DATA_DIR/runtimes/`, gunakan distribusi berbasis glibc, lalu unduh ulang dari halaman **Pengaturan** |
| Unduhan runtime Node gagal | Gangguan DNS/jaringan ke `nodejs.org` | Cek koneksi internet & DNS; unduhan hanya dilakukan sekali per versi ke `DATA_DIR/runtimes/` |
| Login berhasil lalu kembali ke `/login` | Cookie diblokir atau mismatch HTTPS/hostname | Akses lewat hostname konsisten (`localhost` vs IP) dan pastikan reverse proxy mengirim `X-Forwarded-Proto: https` |
| Error `502` saat membuka `/s/<slug>/` | Proses app mati atau listen bukan di `PORT` / `127.0.0.1` | Pastikan server berstatus *Running* dan menggunakan `process.env.PORT` pada `127.0.0.1` atau `0.0.0.0` |
| WebSocket konsol/statistik/terminal terputus di balik Nginx | Header `Upgrade` tidak diteruskan | Tambahkan `proxy_set_header Upgrade` & `Connection` pada blok Nginx (lihat panduan operasional), termasuk lokasi `/ws/pty` |
| Terminal menampilkan “Engine PTY tidak tersedia” | `node-pty` gagal dimuat dan `python3` tidak tersedia | Pasang build tools + `npm rebuild node-pty`, atau pasang `python3` agar fallback `pty-helper.py` aktif |
| Terminal terputus saat pindah halaman | Sesi memang ephemeral | Buka kembali halaman Terminal; shell baru akan dibuat. Untuk sesi persisten, gunakan `tmux`/`screen` di dalam shell |
| Tombol Tempel gagal / clipboard ditolak | Browser membatasi Clipboard API pada HTTP non-localhost | Gunakan HTTPS (tunnel/reverse proxy) atau shortcut `Ctrl+Shift+V` |
| Import ZIP gagal `413` atau tool tidak ada | Ukuran melewati `max_zip_mb` atau belum ada `unzip`/`7z` | Sesuaikan `max_zip_mb` atau pasang `unzip` / `p7zip-full` di host Linux |
| Ingin reset panel ke kondisi bersih | Ingin menghapus seluruh state & akun | Hentikan panel, hapus direktori `DATA_DIR`, lalu jalankan ulang |

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Roadmap & Kontribusi

### Roadmap
- [ ] **Prioritas Dekat:** Dukungan konfigurasi *Named Cloudflare Tunnel* langsung dari halaman Jaringan
- [x] **Selesai:** Dukungan unduhan runtime **Linux ARM64** (Raspberry Pi / VPS ARM), termasuk binary `cloudflared` ARM64 dan isolasi arsitektur pada `DATA_DIR`
- [x] **Selesai:** Terminal shell interaktif penuh berbasis **PTY** (`node-pty` / xterm) dengan scope aplikasi &amp; host
- [ ] **Menengah:** 2FA (**TOTP**) untuk akun administrator & internasionalisasi (**ID / EN**)
- [ ] **Jangka Panjang:** Sinkronisasi backup terjadwal ke object storage (*S3-compatible*) & agen multi-node jarak jauh

### Panduan Kontribusi

Kontribusi sangat terbuka! Silakan buka *Issue* untuk laporan bug/usul fitur, atau kirim *Pull Request* ke [`syaaikoo/nodepanel`](https://github.com/syaaikoo/nodepanel).

- **Konvensi Backend:** Gunakan JavaScript **CommonJS** (`'use strict';`), modul standar Node.js jika memungkinkan, dan hindari dependensi berat yang tidak perlu.
- **Konvensi Frontend:** Pertahankan pendekatan **Vanilla JS ES Modules** tanpa langkah build, serta jaga konsistensi token visual mockup pada [`public/css/app.css`](public/css/app.css) (`#F8F3D9`, `#EBE5C2`, `#B9B28A`, `#504B38`, `#5F5A45`).

```bash
git checkout -b feat/nama-fitur
# ...lakukan perubahan dan uji melalui npm run dev...
git commit -m "feat: deskripsi singkat perubahan"
git push origin feat/nama-fitur
```

<p align="center"><img src="docs/assets/divider.svg" alt="" width="100%"></p>

## Lisensi & Penghargaan

Dirilis di bawah lisensi **MIT** — lihat berkas [`LICENSE`](LICENSE) untuk detail lengkap.

- **Desain Antarmuka:** Mockup **NodePanel – Dashboard Hosting Node.js** dengan font offline *Inter*, *Space Grotesk*, dan *JetBrains Mono*.
- **Teknologi Inti:** [Node.js](https://nodejs.org) · [Express](https://expressjs.com) · [ws](https://github.com/websockets/ws) · [http-proxy](https://github.com/http-party/node-http-proxy) · [node-cron](https://github.com/node-cron/node-cron) · [busboy](https://github.com/mscdex/busboy) · [Cloudflare Tunnel](https://www.cloudflare.com/products/tunnel/).

<div align="center">
  <br>
  <sub><b>NodePanel</b> — Dibangun untuk belajar, bereksperimen, dan mengelola layanan Node.js secara mandiri tanpa kerumitan.</sub>
</div>
