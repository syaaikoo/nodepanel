import { api, state, onWS } from '../api.js';
import {
  icon,
  esc,
  fmtBytes,
  fmtNum,
  fmtRate,
  fmtUptime,
  toast,
  formModal,
} from '../ui.js';
import { pageHead, statusTag } from './common.js';

export async function mount(root) {
  let nodes = [];
  let system = null;
  let installed = state.installed || [];
  let versions = state.versions || ['18', '20', '22', '24'];
  let host = state.stats?.host || {};

  async function load() {
    try {
      const data = await api('/api/nodes');
      nodes = data.nodes || [];
      system = data.system;
      installed = data.installed || installed;
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  function render() {
    const node = nodes[0] || { name: 'sg-01', location: 'Singapura', apps: 0 };
    const memTotal = system?.memory?.total || 0;
    const memFree = system?.memory?.free || 0;
    const memUsed = Math.max(0, memTotal - memFree);
    const memPct = memTotal ? (memUsed / memTotal) * 100 : 0;
    const diskTotal = system?.disk?.total || 0;
    const diskFree = system?.disk?.free || 0;
    const diskUsed = Math.max(0, diskTotal - diskFree);
    const diskPct = diskTotal ? (diskUsed / diskTotal) * 100 : 0;
    const load1 = system?.cpu?.load?.[0] || 0;
    const cores = system?.cpu?.cores || 1;
    const loadPct = Math.min(100, (load1 / cores) * 100);
    const rx = fmtRate(host.rxRate || 0);
    const tx = fmtRate(host.txRate || 0);
    root.innerHTML = `
      ${pageHead({
        title: 'Node',
        desc: 'Node tempat seluruh server berjalan. Panel ini mengelola satu node lokal dengan sumber daya nyata dari host.',
        pill: '<span class="tag on"><span class="dot"></span>Online</span>',
        actions: `<button class="btn" id="btnRefresh">${icon('refresh')} Muat ulang</button><button class="btn dk" id="btnEditNode">${icon('edit')} Edit node</button>`,
      })}
      <section class="grid2">
        <div class="card">
          <div class="ch"><h2>${esc(node.name)}</h2>${statusTag('running')}</div>
          <div class="kvline"><span>Lokasi</span><b>${esc(node.location)}</b></div>
          <div class="kvline"><span>Server</span><b>${node.apps} server</b></div>
          <div class="kvline"><span>Hostname</span><b class="mono">${esc(system?.hostname || '—')}</b></div>
          <div class="kvline"><span>Platform</span><b>${esc(system?.platform || '—')} · ${esc(system?.arch || '—')}</b></div>
          <div class="kvline"><span>CPU</span><b>${cores} core · ${esc(system?.cpu?.model || '—')}</b></div>
          <div class="kvline"><span>Uptime host</span><b>${fmtUptime((system?.system_uptime || 0) * 1000)}</b></div>
          <div class="kvline"><span>Node.js panel</span><b class="mono">${esc(system?.node || '')}</b></div>
        </div>
        <div class="card">
          <div class="ch"><h2>Penggunaan sumber daya</h2>${icon('activity')}</div>
          <div class="sh" style="margin-top:4px"><span>CPU load</span><span id="nLoadTxt">${fmtNum(load1, 2)} / ${cores}</span></div>
          <b class="v" style="margin:6px 0 8px" id="nLoad">${Math.round(loadPct)}%</b>
          <div class="bar"><i id="nLoadBar" style="width:${loadPct}%"></i></div>
          <div class="sh" style="margin-top:18px"><span>Memori</span><span id="nMemTxt">${fmtBytes(memUsed)} / ${fmtBytes(memTotal)}</span></div>
          <b class="v" style="margin:6px 0 8px" id="nMem">${Math.round(memPct)}%</b>
          <div class="bar"><i id="nMemBar" style="width:${memPct}%"></i></div>
          <div class="sh" style="margin-top:18px"><span>Penyimpanan data</span><span>${fmtBytes(diskUsed)} / ${fmtBytes(diskTotal)}</span></div>
          <b class="v" style="margin:6px 0 8px">${Math.round(diskPct)}%</b>
          <div class="bar"><i style="width:${diskPct}%"></i></div>
          <div class="row wrap" style="margin-top:16px;font-size:13px;color:#5F5A45">
            <span>${icon('arrows')} Masuk ${rx}</span>
            <span>Keluar ${tx}</span>
            <span>Total ${fmtBytes((host.rxTotal || 0) + (host.txTotal || 0))}</span>
          </div>
        </div>
      </section>
      <section class="card">
        <div class="ch"><h2>Runtime Node.js</h2><span class="tiny muted">${installed.length} terpasang · ${versions.length} didukung</span></div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>Versi</th><th>Status</th><th>Arsitektur</th><th>Terpasang</th><th></th></tr></thead>
          <tbody>${versions
            .map((v) => {
              const inst = installed.find((x) => String(x).startsWith(`${v}.`));
              return `<tr>
                <td><div class="namecell">${icon('hexagon')}<b style="font-weight:600">Node.js ${v} LTS</b></div></td>
                <td>${inst ? '<span class="tag on">Siap</span>' : '<span class="tag off">Belum</span>'}</td>
                <td class="muted">${esc(system?.runtime_arch || 'linux-x64')}</td>
                <td class="mono muted">${inst ? esc(inst) : '—'}</td>
                <td class="right-align">${
                  inst
                    ? `<button class="btn bs" disabled>Terpasang</button>`
                    : system?.runtime_supported === false
                      ? '<span class="tag off">Tidak didukung</span>'
                      : `<button class="btn bs dk" data-install="${v}">${icon('download')} Unduh</button>`
                }</td>
              </tr>`;
            })
            .join('')}</tbody>
        </table></div>
        <p class="tiny muted" style="margin:12px 0 0">Runtime diunduh dari nodejs.org, diekstrak ke folder data, dan diverifikasi SHA-256 sebelum dipakai.</p>
        ${system?.runtime_supported === false ? `<p class="tiny" style="margin:8px 0 0;color:#8A3B2E">Arsitektur ${esc(system?.arch || '')} belum didukung untuk unduhan otomatis. Gunakan Linux x64 atau ARM64 (64-bit).</p>` : ''}
      </section>`;
    bind();
  }

  function bind() {
    root.querySelector('#btnRefresh')?.addEventListener('click', load);
    root.querySelector('#btnEditNode')?.addEventListener('click', async () => {
      const node = nodes[0];
      if (!node) return;
      const values = await formModal({
        title: 'Edit node',
        fields: [
          { name: 'name', label: 'Nama node', value: node.name, placeholder: 'sg-01' },
          { name: 'location', label: 'Lokasi', value: node.location, placeholder: 'Singapura' },
        ],
        submitLabel: 'Simpan',
        onSubmit: async (v) => {
          await api(`/api/nodes/${node.id}`, { method: 'PATCH', body: v });
        },
      });
      if (values) {
        toast('Node diperbarui', 'ok');
        await load();
        state.nodes = nodes;
        window.dispatchEvent(new CustomEvent('np:apps'));
      }
    });
    root.querySelectorAll('[data-install]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          b.disabled = true;
          b.textContent = 'Mengunduh…';
          await api(`/api/runtimes/${b.dataset.install}/install`, { method: 'POST', body: {} });
          toast(`Node.js ${b.dataset.install} sedang diunduh`, 'ok');
        } catch (err) {
          toast(err.message, 'err');
          b.disabled = false;
          b.textContent = 'Unduh';
        }
      });
    });
  }

  const off = onWS((msg) => {
    if (msg.type !== 'stats') return;
    host = msg.host || host;
    if (!system) return;
    const cores = system.cpu?.cores || 1;
    const load1 = system.cpu?.load?.[0] || 0;
    const loadPct = Math.min(100, (load1 / cores) * 100);
    const memTotal = system.memory?.total || 0;
    const memFree = system.memory?.free || 0;
    const memPct = memTotal ? ((memTotal - memFree) / memTotal) * 100 : 0;
    const set = (sel, text) => {
      const el = root.querySelector(sel);
      if (el) el.textContent = text;
    };
    set('#nLoad', `${Math.round(loadPct)}%`);
    set('#nLoadTxt', `${fmtNum(load1, 2)} / ${cores}`);
    const lb = root.querySelector('#nLoadBar');
    if (lb) lb.style.width = `${loadPct}%`;
    set('#nMem', `${Math.round(memPct)}%`);
    set('#nMemTxt', `${fmtBytes(memTotal - memFree)} / ${fmtBytes(memTotal)}`);
    const mb = root.querySelector('#nMemBar');
    if (mb) mb.style.width = `${memPct}%`;
  });

  await load();
  return () => off();
}
