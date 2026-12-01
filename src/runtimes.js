'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');
const { ensureDir } = require('./util');
const { nodeDistTag, isRuntimeSupported, unsupportedMessage } = require('./platform');

const SUPPORTED = ['18', '20', '22', '24'];
const DIST = 'https://nodejs.org/dist';

function createRuntimes(dataDir, log = () => {}, options = {}) {
  const base = ensureDir(path.join(dataDir, 'runtimes'));
  const indexFile = path.join(base, 'index.json');
  const pending = new Map();
  let indexCache = null;

  // Arsitektur host menentukan artifact Node.js yang diunduh. Opsi `arch` dan
  // `skipExecCheck` hanya dipakai untuk pengujian lintas arsitektur.
  const hostArch = options.arch || process.arch;
  const distTag = nodeDistTag(hostArch);
  const archTag = distTag ? distTag.replace(/^linux-/, '') : hostArch;
  const supported = isRuntimeSupported(hostArch);
  const skipExecCheck = !!options.skipExecCheck;

  async function loadIndex() {
    if (indexCache) return indexCache;
    try {
      if (fs.existsSync(indexFile) && Date.now() - fs.statSync(indexFile).mtimeMs < 12 * 3600 * 1000) {
        indexCache = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
        return indexCache;
      }
    } catch {}
    const res = await fetch(`${DIST}/index.json`);
    if (!res.ok) throw new Error(`Gagal mengambil daftar Node.js (${res.status})`);
    const data = await res.json();
    indexCache = data;
    fs.writeFileSync(indexFile, JSON.stringify(data));
    return data;
  }

  async function resolveVersion(major) {
    const fallback = { 18: '18.20.4', 20: '20.11.1', 22: '22.11.0', 24: '24.0.0' };
    try {
      const index = await loadIndex();
      const found = index.find((v) => String(v.version).startsWith(`v${major}.`));
      if (found) return String(found.version).slice(1);
    } catch (err) {
      log(`[node] Tidak dapat memuat index Node.js: ${err.message}`);
    }
    return fallback[major] || fallback[20];
  }

  async function findEntry(exact) {
    try {
      const index = await loadIndex();
      return index.find((v) => v.version === `v${exact}`) || null;
    } catch {
      return null;
    }
  }

  function runtimeDir(version) {
    return path.join(base, `node-v${version}-${distTag || `linux-${archTag}`}`);
  }

  // Hanya runtime untuk arsitektur host yang dianggap terpasang. Folder dari
  // arsitektur lain (misalnya DATA_DIR dipindah antar mesin) dibiarkan utuh
  // tetapi tidak pernah dipakai untuk menjalankan aplikasi.
  function installedVersion(major) {
    try {
      for (const name of fs.readdirSync(base)) {
        const m = /^node-v(\d+)\.(\d+)\.(\d+)-linux-([a-z0-9]+)$/.exec(name);
        if (!m || m[4] !== archTag) continue;
        if (major && m[1] !== String(major)) continue;
        if (fs.existsSync(path.join(base, name, 'bin', 'node'))) {
          return `${m[1]}.${m[2]}.${m[3]}`;
        }
      }
    } catch {}
    return null;
  }

  function installedList() {
    const out = [];
    try {
      for (const name of fs.readdirSync(base)) {
        const m = /^node-v(\d+)\.(\d+)\.(\d+)-linux-([a-z0-9]+)$/.exec(name);
        if (m && m[4] === archTag && fs.existsSync(path.join(base, name, 'bin', 'node'))) {
          out.push(`${m[1]}.${m[2]}.${m[3]}`);
        }
      }
    } catch {}
    return out.sort();
  }

  async function download(url, dest, onProgress) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Unduhan gagal (${res.status}) ${url}`);
    const total = Number(res.headers.get('content-length')) || 0;
    let received = 0;
    const tmp = `${dest}.part`;
    await new Promise(async (resolve, reject) => {
      const stream = fs.createWriteStream(tmp);
      stream.on('error', reject);
      stream.on('finish', resolve);
      try {
        for await (const chunk of res.body) {
          received += chunk.length;
          if (!stream.write(chunk)) {
            await new Promise((r) => stream.once('drain', r));
          }
          if (onProgress) onProgress(received, total);
        }
        stream.end();
      } catch (err) {
        stream.destroy();
        reject(err);
      }
    });
    fs.renameSync(tmp, dest);
  }

  async function ensureVersion(version) {
    if (!supported) throw new Error(unsupportedMessage(hostArch));
    if (!version) version = '20';
    if (!SUPPORTED.includes(String(version))) version = '20';
    const existing = installedVersion(version);
    if (existing) return { version: existing, dir: runtimeDir(existing), bin: path.join(runtimeDir(existing), 'bin', 'node') };
    const key = `${version}:${archTag}`;
    if (pending.has(key)) return pending.get(key);

    const task = (async () => {
      const exact = await resolveVersion(version);
      const dir = runtimeDir(exact);
      if (fs.existsSync(path.join(dir, 'bin', 'node'))) {
        return { version: exact, dir, bin: path.join(dir, 'bin', 'node') };
      }
      // Pastikan upstream memang menyediakan artifact untuk arsitektur ini
      // agar pengguna mendapat pesan yang jelas, bukan sekadar HTTP 404.
      const entry = await findEntry(exact);
      if (entry && Array.isArray(entry.files) && !entry.files.includes(distTag)) {
        throw new Error(`Node.js ${exact} tidak menyediakan binary ${distTag}. Pilih versi lain atau gunakan Linux x64/ARM64.`);
      }
      log(`[node] Mengunduh Node.js ${exact} (${distTag})…`);
      const file = `node-v${exact}-${distTag}.tar.gz`;
      const tmpFile = path.join(base, file);
      await download(`${DIST}/v${exact}/${file}`, tmpFile, (received, total) => {
        if (total && received % (8 * 1024 * 1024) < 65536) {
          log(`[node] ${Math.round((received / total) * 100)}% (${(received / 1048576).toFixed(1)} MiB)`);
        }
      });
      // Verifikasi checksum resmi.
      try {
        const sums = await (await fetch(`${DIST}/v${exact}/SHASUMS256.txt`)).text();
        const line = sums.split('\n').find((l) => l.trim().endsWith(file));
        if (line) {
          const expected = line.trim().split(/\s+/)[0];
          const actual = crypto.createHash('sha256').update(fs.readFileSync(tmpFile)).digest('hex');
          if (expected !== actual) throw new Error('Checksum Node.js tidak cocok');
          log('[node] Checksum SHA-256 terverifikasi');
        }
      } catch (err) {
        log(`[node] Peringatan checksum: ${err.message}`);
      }
      await new Promise((resolve, reject) => {
        const p = spawn('tar', ['-xzf', tmpFile, '-C', base], { stdio: 'ignore' });
        p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('Ekstraksi Node.js gagal'))));
        p.on('error', reject);
      });
      fs.rmSync(tmpFile, { force: true });
      const bin = path.join(dir, 'bin', 'node');
      if (!fs.existsSync(bin)) throw new Error('Runtime Node.js tidak lengkap');
      // Uji eksekusi untuk menangkap binary arsitektur salah atau libc yang
      // tidak cocok (misalnya musl/Alpine) sebelum dipakai menjalankan aplikasi.
      if (skipExecCheck) {
        log('[node] Pemeriksaan eksekusi binary dilewati (mode simulasi arsitektur)');
      } else {
        try {
          execFileSync(bin, ['-v'], { stdio: 'ignore', timeout: 15000 });
        } catch (err) {
          fs.rmSync(dir, { recursive: true, force: true });
          throw new Error(
            `Binary Node.js ${exact} (${distTag}) tidak dapat dijalankan di host ini: ${err.message}. ` +
              'Pastikan arsitektur sesuai dan sistem memakai glibc (bukan musl/Alpine).'
          );
        }
      }
      log(`[node] Node.js ${exact} siap`);
      return { version: exact, dir, bin };
    })();

    pending.set(key, task);
    try {
      return await task;
    } finally {
      pending.delete(key);
    }
  }

  return {
    SUPPORTED,
    ensureVersion,
    installedVersion,
    installedList,
    runtimeDir,
    resolveVersion,
    hostArch,
    archTag,
    distTag,
    supported,
  };
}

module.exports = { createRuntimes };
