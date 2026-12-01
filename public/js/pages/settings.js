import { api, state, loadSession } from '../api.js';
import {
  icon,
  esc,
  fmtBytes,
  fmtUptime,
  toast,
  confirmDialog,
  formModal,
} from '../ui.js';
import { pageHead } from './common.js';

const TZ = [
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Singapore',
  'Asia/Tokyo',
  'UTC',
  'Europe/London',
  'America/New_York',
];

export async function mount(root) {
  let settings = { ...(state.settings || {}) };
  let system = null;
  let versions = state.versions || ['18', '20', '22', '24'];
  let installed = state.installed || [];

  async function load() {
    try {
      const data = await api('/api/settings');
      settings = data.settings || settings;
      state.settings = settings;
      system = data.system;
      versions = data.versions || versions;
      installed = data.installed || installed;
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  function render() {
    root.innerHTML = `
      ${pageHead({
        title: 'Pengaturan',
        desc: 'Preferensi panel, keamanan akun, dan pemeliharaan sistem.',
        pill: `<span class="tag">${esc(state.user?.role === 'admin' ? 'Administrator' : 'Operator')}</span>`,
        actions: `<button class="btn" id="btnReload">${icon('refresh')} Muat ulang</button><button class="btn dk" id="btnSave">${icon('check')} Simpan preferensi</button>`,
      })}
      <section class="grid2">
        <div class="card">
          <div class="ch"><h2>Preferensi panel</h2>${icon('settings')}</div>
          <label class="fld"><span class="fl">Nama panel</span><input class="in" id="sName" value="${esc(settings.panel_name || 'NodePanel')}" maxlength="40"></label>
          <div class="grid2" style="gap:14px">
            <label class="fld"><span class="fl">Zona waktu</span>
              <select class="in" id="sTz">
                ${TZ.map((t) => `<option value="${t}"${t === (settings.timezone || 'Asia/Jakarta') ? ' selected' : ''}>${t}</option>`).join('')}
                ${!TZ.includes(settings.timezone) ? `<option value="${esc(settings.timezone)}" selected>${esc(settings.timezone)}</option>` : ''}
              </select>
            </label>
            <label class="fld"><span class="fl">Node default</span>
              <select class="in" id="sNode">
                ${versions.map((v) => `<option value="${v}"${String(v) === String(settings.default_node) ? ' selected' : ''}>Node.js ${v} LTS</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="grid3" style="gap:12px">
            <label class="fld"><span class="fl">Maks backup / server</span><input class="in mono" id="sMaxBackup" type="number" min="1" max="200" value="${Number(settings.max_backups) || 5}"></label>
            <label class="fld"><span class="fl">Retensi (hari)</span><input class="in mono" id="sRetention" type="number" min="1" max="3650" value="${Number(settings.backup_retention) || 30}"></label>
            <label class="fld"><span class="fl">Maks upload (MiB)</span><input class="in mono" id="sUpload" type="number" min="1" max="4096" value="${Number(settings.max_upload_mb) || 100}"></label>
          </div>
          <div class="grid3" style="gap:12px">
            <label class="fld"><span class="fl">Maks arsip import (MiB)</span><input class="in mono" id="sZipMb" type="number" min="1" max="8192" value="${Number(settings.max_zip_mb) || 512}"></label>
            <label class="fld"><span class="fl">Maks entri arsip</span><input class="in mono" id="sZipEntries" type="number" min="1" max="200000" value="${Number(settings.max_zip_entries) || 5000}"></label>
            <label class="fld"><span class="fl">Maks hasil ekstrak (MiB)</span><input class="in mono" id="sExtractMb" type="number" min="1" max="65536" value="${Number(settings.max_extract_mb) || 2048}"></label>
          </div>
          <label class="sw" style="margin:2px 0 6px"><span>Aktifkan tunnel otomatis saat panel mulai</span><button class="tg ${settings.tunnel_auto ? 'on' : ''}" id="sTunnelAuto" role="switch" aria-checked="${settings.tunnel_auto ? 'true' : 'false'}"><i></i></button></label>
          <p class="tiny muted" style="margin:8px 0 0">Pengaturan berlaku untuk seluruh panel dan disimpan di database lokal.</p>
        </div>
        <div>
          <div class="card" style="margin-bottom:20px">
            <div class="ch"><h2>Keamanan akun</h2>${icon('shield')}</div>
            <div class="kvline"><span>Nama pengguna</span><b class="mono">${esc(state.user?.username || '')}</b></div>
            <div class="kvline"><span>Peran</span><b>${state.user?.role === 'admin' ? 'Administrator' : 'Operator'}</b></div>
            <div class="kvline"><span>Proteksi</span><b>CSRF + rate limit login</b></div>
            <div class="kvline"><span>Hash kata sandi</span><b>scrypt + salt</b></div>
            <button class="btn" id="btnPassword" style="margin-top:14px">${icon('key')} Ganti kata sandi</button>
          </div>
          <div class="card">
            <div class="ch"><h2>Host panel</h2>${icon('servers')}</div>
            <div class="kvline"><span>Hostname</span><b class="mono">${esc(system?.hostname || '—')}</b></div>
            <div class="kvline"><span>Platform</span><b>${esc(system?.platform || '—')} · ${esc(system?.arch || '—')}</b></div>
            <div class="kvline"><span>Arsitektur runtime</span><b class="mono">${esc(system?.runtime_arch || 'tidak didukung')}</b></div>
            <div class="kvline"><span>Node.js panel</span><b class="mono">${esc(system?.node || '')}</b></div>
            <div class="kvline"><span>Uptime panel</span><b>${fmtUptime((system?.panel_uptime || 0) * 1000)}</b></div>
            <div class="kvline"><span>RAM host</span><b>${fmtBytes(system?.memory?.total || 0)}</b></div>
          </div>
        </div>
      </section>
      <section class="card">
        <div class="ch"><h2>Runtime Node.js</h2><span class="tiny muted">${installed.length} dari ${versions.length} terpasang</span></div>
        <div class="grid2" style="gap:12px">
          ${versions
            .map((v) => {
              const inst = installed.find((x) => String(x).startsWith(`${v}.`));
              return `<div class="row between" style="padding:10px 12px;border:1px solid #B9B28A;border-radius:10px;background:#F8F3D9">
                <div><b class="small">Node.js ${v} LTS</b><div class="tiny muted mono">${inst ? esc(inst) : 'belum terpasang'}</div></div>
                ${inst ? '<span class="tag on">Siap</span>' : system?.runtime_supported === false ? '<span class="tag off">Tidak didukung</span>' : `<button class="btn bs" data-install="${v}">${icon('download')} Unduh</button>`}
              </div>`;
            })
            .join('')}
        </div>
        <p class="tiny muted" style="margin:12px 0 0">Runtime resmi dari nodejs.org, diverifikasi dengan SHA-256, disimpan di folder data panel.</p>
        ${system?.runtime_supported === false ? `<p class="tiny" style="margin:8px 0 0;color:#8A3B2E">Arsitektur ${esc(system?.arch || '')} belum didukung untuk unduhan otomatis. Gunakan Linux x64 atau ARM64 (64-bit).</p>` : ''}
      </section>
      <section class="card">
        <div class="ch"><h2>Pemeliharaan</h2><span class="tiny muted">Hati-hati</span></div>
        <div class="grid2" style="gap:16px">
          <div class="row between" style="gap:12px;flex-wrap:wrap">
            <div><b class="small">Bersihkan log aktivitas</b><p class="tiny muted" style="margin:4px 0 0">Menghapus seluruh riwayat audit dari database.</p></div>
            <button class="btn" id="btnClearAudit">${icon('trash')} Bersihkan</button>
          </div>
          <div class="row between" style="gap:12px;flex-wrap:wrap">
            <div><b class="small">Restart panel</b><p class="tiny muted" style="margin:4px 0 0">Proses server aplikasi tetap berjalan dan disambung ulang.</p></div>
            <button class="btn danger" id="btnRestartPanel">${icon('power')} Restart panel</button>
          </div>
        </div>
      </section>`;
    bind();
  }

  function bind() {
    root.querySelector('#btnReload')?.addEventListener('click', load);
    root.querySelector('#btnSave')?.addEventListener('click', save);
    root.querySelector('#sTunnelAuto')?.addEventListener('click', (e) => {
      const enabled = !e.currentTarget.classList.contains('on');
      e.currentTarget.classList.toggle('on', enabled);
      e.currentTarget.setAttribute('aria-checked', enabled ? 'true' : 'false');
    });
    root.querySelectorAll('[data-install]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          b.disabled = true;
          b.textContent = 'Mengunduh…';
          await api(`/api/runtimes/${b.dataset.install}/install`, { method: 'POST', body: {} });
          toast(`Node.js ${b.dataset.install} sedang diunduh di latar belakang`, 'ok');
        } catch (err) {
          toast(err.message, 'err');
          b.disabled = false;
          b.textContent = 'Unduh';
        }
      });
    });
    root.querySelector('#btnPassword')?.addEventListener('click', changePassword);
    root.querySelector('#btnClearAudit')?.addEventListener('click', async () => {
      const ok = await confirmDialog('Hapus seluruh riwayat aktivitas panel?', {
        title: 'Bersihkan log',
        danger: true,
        okLabel: 'Bersihkan',
      });
      if (!ok) return;
      try {
        await api('/api/system/audit/clear', { method: 'POST', body: {} });
        toast('Log aktivitas dibersihkan', 'ok');
      } catch (err) {
        toast(err.message, 'err');
      }
    });
    root.querySelector('#btnRestartPanel')?.addEventListener('click', async () => {
      const ok = await confirmDialog('Restart panel sekarang? Halaman akan terputus sebentar.', {
        title: 'Restart panel',
        danger: true,
        okLabel: 'Restart',
      });
      if (!ok) return;
      try {
        await api('/api/system/restart', { method: 'POST', body: {} });
        toast('Panel sedang restart…', 'ok');
        setTimeout(() => window.location.reload(), 2500);
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  }

  async function save() {
    const body = {
      panel_name: root.querySelector('#sName').value.trim() || 'NodePanel',
      timezone: root.querySelector('#sTz').value,
      default_node: root.querySelector('#sNode').value,
      max_backups: Number(root.querySelector('#sMaxBackup').value) || 5,
      backup_retention: Number(root.querySelector('#sRetention').value) || 30,
      max_upload_mb: Number(root.querySelector('#sUpload').value) || 100,
      max_zip_mb: Number(root.querySelector('#sZipMb').value) || 512,
      max_zip_entries: Number(root.querySelector('#sZipEntries').value) || 5000,
      max_extract_mb: Number(root.querySelector('#sExtractMb').value) || 2048,
      tunnel_auto: root.querySelector('#sTunnelAuto').classList.contains('on'),
    };
    try {
      const res = await api('/api/settings', { method: 'PATCH', body });
      settings = res.settings;
      state.settings = settings;
      document.title = `NodePanel – ${settings.panel_name}`;
      toast('Preferensi disimpan', 'ok');
      await load();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function changePassword() {
    const values = await formModal({
      title: 'Ganti kata sandi',
      fields: [
        { name: 'oldPassword', label: 'Kata sandi saat ini', type: 'password' },
        { name: 'newPassword', label: 'Kata sandi baru', type: 'password', hint: 'Minimal 8 karakter.' },
        { name: 'confirm', label: 'Ulangi kata sandi baru', type: 'password' },
      ],
      submitLabel: 'Simpan kata sandi',
      onSubmit: async (v) => {
        if (v.newPassword !== v.confirm) throw new Error('Konfirmasi kata sandi tidak sama.');
        await api('/api/account/password', {
          method: 'POST',
          body: { oldPassword: v.oldPassword, newPassword: v.newPassword },
        });
      },
    });
    if (values) {
      toast('Kata sandi diperbarui', 'ok');
      await loadSession().catch(() => {});
    }
  }

  await load();
  return null;
}
