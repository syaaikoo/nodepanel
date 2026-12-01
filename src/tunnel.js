'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { ensureDir } = require('./util');
const { cloudflaredAsset, unsupportedMessage } = require('./platform');

function createTunnel({ dataDir, port, broadcast, audit, getSetting, setSetting }) {
  const binDir = ensureDir(path.join(dataDir, 'bin'));
  const binFile = path.join(binDir, 'cloudflared');
  const logFile = path.join(dataDir, 'cloudflared.log');
  let child = null;
  let retryTimer = null;
  let intentional = false;
  let state = { status: 'stopped', url: '', error: '', pid: null, startedAt: null };

  function update(patch) {
    state = { ...state, ...patch };
    broadcast({ type: 'tunnel', tunnel: publicState() });
  }

  function publicState() {
    return {
      status: state.status,
      url: state.url,
      error: state.error,
      pid: state.pid,
      startedAt: state.startedAt,
      auto: !!getSetting('tunnel_auto', true),
    };
  }

  function systemBinary() {
    try {
      return execFileSync('which', ['cloudflared'], { encoding: 'utf8' }).trim() || null;
    } catch {
      return null;
    }
  }

  async function ensureBinary() {
    if (fs.existsSync(binFile)) return binFile;
    const sys = systemBinary();
    if (sys) return sys;
    update({ status: 'downloading', error: '' });
    const asset = cloudflaredAsset(process.arch);
    if (!asset) throw new Error(`Cloudflare Tunnel: ${unsupportedMessage(process.arch)}`);
    const url = `https://github.com/cloudflare/cloudflared/releases/latest/download/${asset}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Unduhan cloudflared gagal (${res.status})`);
    const tmp = `${binFile}.part`;
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(tmp, buf);
    fs.chmodSync(tmp, 0o755);
    fs.renameSync(tmp, binFile);
    return binFile;
  }

  function writeLog(text) {
    try {
      fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${text}\n`);
    } catch {}
  }

  async function start({ manual = false } = {}) {
    if (child) return publicState();
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    intentional = false;
    update({ status: 'starting', error: '', url: '' });
    let bin;
    try {
      bin = await ensureBinary();
    } catch (err) {
      update({ status: 'error', error: err.message });
      return publicState();
    }
    update({ status: 'starting' });
    child = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    update({ pid: child.pid, startedAt: Date.now(), status: 'starting' });

    const handle = (buf) => {
      const text = buf.toString();
      writeLog(text.trim());
      const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if (match && match[0] !== state.url) {
        update({ url: match[0], status: 'running', error: '' });
        setSetting('tunnel_url', match[0]);
        audit.log({ action: 'tunnel.connect', detail: match[0] });
      }
    };
    child.stdout.on('data', handle);
    child.stderr.on('data', handle);
    child.on('error', (err) => {
      writeLog(`error: ${err.message}`);
      update({ status: 'error', error: err.message });
    });
    child.on('exit', (code, signal) => {
      child = null;
      if (intentional) {
        update({ status: 'stopped', pid: null });
        return;
      }
      update({
        status: 'error',
        pid: null,
        error: `Tunnel berhenti (kode ${code}${signal ? `, ${signal}` : ''}). Mencoba lagi…`,
      });
      audit.log({ action: 'tunnel.disconnect', detail: `kode ${code}` });
      retryTimer = setTimeout(() => start(), 5000);
      retryTimer.unref?.();
    });
    if (manual) audit.log({ action: 'tunnel.start', detail: 'Quick Tunnel' });
    return publicState();
  }

  function stop({ manual = false } = {}) {
    intentional = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (child) {
      try {
        child.kill('SIGTERM');
      } catch {}
      setTimeout(() => {
        if (child) {
          try {
            child.kill('SIGKILL');
          } catch {}
        }
      }, 4000).unref?.();
    }
    update({ status: 'stopped', url: '', pid: null, error: '' });
    if (manual) audit.log({ action: 'tunnel.stop', detail: 'Quick Tunnel' });
    return publicState();
  }

  function restart() {
    stop({ manual: true });
    setTimeout(() => start({ manual: true }), 800);
    return publicState();
  }

  function getUrl() {
    return state.status === 'running' ? state.url : state.url || '';
  }

  function autoStart() {
    const enabled = getSetting('tunnel_auto', true);
    if (enabled) start().catch(() => {});
  }

  return { start, stop, restart, getUrl, autoStart, publicState, ensureBinary };
}

module.exports = { createTunnel };
