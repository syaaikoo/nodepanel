'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const busboy = require('busboy');
const { safeJoin, isPortFree, randomId } = require('./util');
const { TEMPLATES } = require('./templates');
const { createArchive } = require('./archive');

function createRoutes(ctx) {
  const {
    app,
    db,
    auth,
    audit,
    apps,
    manager,
    files,
    backups,
    schedules,
    stats,
    tunnel,
    runtimes,
    ptyManager,
    settingsHelpers,
    broadcast,
    dataDir,
    serverPath,
    getSetting,
    setSetting,
  } = ctx;

  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

  const archive = createArchive({ dataDir, getSetting });
  archive.cleanupTmp(0);

  // Arsip yang sudah diunggah untuk wizard import (berlaku 15 menit).
  const importTokens = new Map();
  const importLocks = new Set();
  const tokenTtl = 15 * 60 * 1000;
  const tokenTimer = setInterval(() => {
    const now = Date.now();
    for (const [token, entry] of importTokens) {
      if (now - entry.createdAt > tokenTtl) {
        importTokens.delete(token);
        archive.cleanupFile(entry.file);
      }
    }
  }, 60 * 1000);
  tokenTimer.unref?.();

  function withImportLock(key, fn) {
    if (importLocks.has(key)) {
      const err = new Error('Import lain sedang berjalan untuk server ini.');
      err.status = 409;
      throw err;
    }
    importLocks.add(key);
    return Promise.resolve()
      .then(fn)
      .finally(() => importLocks.delete(key));
  }

  function takeToken(token, user) {
    const entry = importTokens.get(String(token || ''));
    if (!entry) {
      const err = new Error('Sesi upload kedaluwarsa. Unggah ulang arsipnya.');
      err.status = 410;
      throw err;
    }
    if (entry.userId && user?.id && entry.userId !== user.id) {
      const err = new Error('Arsip ini bukan milik sesi Anda.');
      err.status = 403;
      throw err;
    }
    importTokens.delete(String(token));
    if (Date.now() - entry.createdAt > tokenTtl) {
      archive.cleanupFile(entry.file);
      const err = new Error('Sesi upload kedaluwarsa. Unggah ulang arsipnya.');
      err.status = 410;
      throw err;
    }
    return entry;
  }

  function importOptions(info, fields = {}) {
    const pkg = info.package && !info.package.invalid ? info.package : null;
    const stripRoot =
      fields.strip_root === undefined ? !!info.stripRoot : String(fields.strip_root) !== '0' && fields.strip_root !== false;
    const excludeNodeModules =
      fields.exclude_node_modules === undefined
        ? true
        : String(fields.exclude_node_modules) !== '0' && fields.exclude_node_modules !== false;
    return { pkg, stripRoot, excludeNodeModules };
  }

  function flag(value, fallback = true) {
    if (value === undefined || value === null || value === '') return fallback;
    return !(value === false || value === '0' || value === 0);
  }

  function quoteArg(value) {
    const text = String(value || '');
    if (/^[\w./@-]+$/.test(text)) return text;
    return `'${text.replace(/'/g, `'\\''`)}'`;
  }

  async function extractIntoApp({
    appData,
    file,
    info,
    dest,
    mode = 'merge',
    stripRoot = true,
    excludeNodeModules = true,
    user,
    backup = false,
    restart,
  }) {
    const slug = appData.slug;
    const wasRunning = !!(manager.states.get(slug)?.child);
    let backupRecord = null;
    if (backup) {
      backupRecord = await backups.create(appData, {
        name: `pre-import-${new Date().toISOString().replace(/[:.]/g, '').slice(0, 15)}`,
        user,
      });
    }
    manager.status(slug);
    manager.append(slug, `[import] Mengekstrak ${info.entries} entri ke ${dest}…`, 'daemon');
    if (wasRunning) await manager.stop(slug, { force: true });
    let stats;
    try {
      stats = await archive.extract(file, {
        info,
        dest,
        mode,
        stripRoot,
        excludeNodeModules,
        onProgress: (stage) => broadcast({ type: 'import', slug, stage }),
      });
    } catch (err) {
      manager.append(slug, `[import] Gagal: ${err.message}`, 'daemon');
      if (wasRunning) await manager.start(slug).catch(() => {});
      throw err;
    }
    const shouldRestart = restart === undefined ? wasRunning : !!restart;
    let restarted = false;
    if (shouldRestart) {
      await manager.start(slug).catch(() => {});
      restarted = !!(manager.states.get(slug)?.child);
    }
    manager.append(
      slug,
      `[import] Selesai · ${stats.files} file · ${(stats.bytes / 1048576).toFixed(1)} MiB${
        stats.overwritten ? ` · ${stats.overwritten} file ditimpa` : ''
      }`,
      'daemon'
    );
    return { stats, backup: backupRecord, restarted };
  }

  // ---------- Auth ----------
  app.post(
    '/api/auth/login',
    wrap(async (req, res) => {
      const { username, password } = req.body || {};
      try {
        const result = auth.login(req, username, password);
        res.setHeader('Set-Cookie', result.cookie);
        audit.log({ userId: result.user.id, action: 'auth.login', detail: result.user.username });
        res.json({ user: result.user });
      } catch (err) {
        audit.log({ action: 'auth.failed', detail: String(username || '').slice(0, 40) });
        res.status(err.status || 401).json({ error: err.message });
      }
    })
  );

  // ---------- Health (publik, untuk tunnel/monitoring) ----------
  app.get('/api/health', (req, res) => {
    res.json({ ok: true, name: getSetting('panel_name', 'NodePanel'), time: new Date().toISOString() });
  });

  // Semua endpoint di bawah ini wajib login + token CSRF.
  app.use('/api', auth.requireAuth);
  app.use('/api', auth.requireCsrf);

  app.post('/api/auth/logout', (req, res) => {
    if (req.user) audit.log({ userId: req.user.id, action: 'auth.logout', detail: req.user.username });
    res.setHeader('Set-Cookie', auth.logout(req));
    res.json({ ok: true });
  });

  app.get('/api/me', (req, res) => {
    res.json({
      user: req.user,
      csrf: req.user.csrf,
      settings: settingsHelpers.publicSettings(),
      tunnel: tunnel.publicState(),
      stats: stats.snapshot(),
      nodes: db.prepare('SELECT * FROM nodes').all(),
      versions: runtimes.SUPPORTED,
      installed: runtimes.installedList(),
      kinds: schedules.KINDS,
    });
  });

  app.post(
    '/api/account/password',
    wrap(async (req, res) => {
      const { oldPassword, newPassword } = req.body || {};
      auth.changePassword(req.user.id, oldPassword, newPassword);
      audit.log({ userId: req.user.id, action: 'account.password', detail: req.user.username });
      res.json({ ok: true });
    })
  );

  // ---------- Settings / sistem ----------
  app.get('/api/settings', (req, res) => {
    res.json({
      settings: settingsHelpers.publicSettings(),
      tunnel: tunnel.publicState(),
      system: systemInfo(),
      versions: runtimes.SUPPORTED,
      installed: runtimes.installedList(),
    });
  });

  app.patch(
    '/api/settings',
    wrap(async (req, res) => {
      const allowed = [
        'panel_name',
        'timezone',
        'tunnel_auto',
        'backup_retention',
        'max_backups',
        'max_upload_mb',
        'max_zip_mb',
        'max_zip_entries',
        'max_extract_mb',
        'default_node',
      ];
      for (const key of allowed) {
        if (req.body[key] === undefined) continue;
        let value = req.body[key];
        if (['backup_retention', 'max_backups', 'max_upload_mb', 'max_zip_mb', 'max_zip_entries', 'max_extract_mb'].includes(key)) {
          value = Math.max(1, Number(value) || 1);
        }
        if (key === 'timezone') {
          try {
            new Intl.DateTimeFormat('id-ID', { timeZone: value });
          } catch {
            continue;
          }
        }
        if (key === 'default_node' && !runtimes.SUPPORTED.includes(String(value))) continue;
        setSetting(key, value);
      }
      if (req.body.panel_name) setSetting('panel_name', String(req.body.panel_name).slice(0, 40));
      audit.log({ userId: req.user.id, action: 'settings.update', detail: Object.keys(req.body).join(', ') });
      broadcast({ type: 'settings', settings: settingsHelpers.publicSettings() });
      res.json({ settings: settingsHelpers.publicSettings() });
    })
  );

  app.get('/api/system', (req, res) => res.json(systemInfo()));

  app.post(
    '/api/system/restart',
    wrap(async (req, res) => {
      audit.log({ userId: req.user.id, action: 'system.restart', detail: 'Panel' });
      res.json({ ok: true });
      setTimeout(() => {
        try {
          const child = spawn(
            '/bin/sh',
            ['-c', 'sleep 1; exec "$0" "$1"', process.execPath, serverPath],
            { cwd: path.dirname(serverPath), env: process.env, detached: true, stdio: 'ignore' }
          );
          child.unref();
        } catch {}
        gracefulExit();
      }, 250);
    })
  );

  app.post(
    '/api/system/audit/clear',
    wrap(async (req, res) => {
      audit.clear();
      audit.log({ userId: req.user.id, action: 'audit.clear', detail: 'Semua aktivitas dibersihkan' });
      res.json({ ok: true });
    })
  );

  // ---------- Tunnel ----------
  app.get('/api/tunnel', (req, res) => res.json(tunnel.publicState()));
  app.post(
    '/api/tunnel/:action(start|stop|restart)',
    wrap(async (req, res) => {
      const action = req.params.action;
      if (action === 'start') await tunnel.start({ manual: true });
      else if (action === 'stop') tunnel.stop({ manual: true });
      else tunnel.restart();
      res.json(tunnel.publicState());
    })
  );

  // ---------- Aplikasi ----------
  app.get(
    '/api/apps',
    wrap(async (req, res) => {
      res.json({ apps: apps.list(), stats: stats.snapshot(), tunnel: tunnel.publicState() });
    })
  );

  app.post(
    '/api/apps',
    wrap(async (req, res) => {
      const created = await apps.create(req.body || {}, req.user);
      setSetting('onboarded', true);
      broadcast({ type: 'apps-changed' });
      res.status(201).json({ app: created });
    })
  );

  app.get(
    '/api/apps/:slug',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      res.json({
        app: appData,
        backups: backups.list(appData),
        schedules: schedules.list(appData.id),
        files: files.list(req.params.slug, req.query.path || ''),
        activity: audit.list({ appId: appData.id, limit: 40 }),
        stats: stats.snapshot(),
        tunnel: tunnel.publicState(),
      });
    })
  );

  app.patch(
    '/api/apps/:slug',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      if (req.body.port !== undefined && Number(req.body.port) !== appData.port) {
        const port = await apps.choosePort(req.body.port, req.params.slug);
        req.body.port = port;
      }
      const updated = apps.update(req.params.slug, req.body || {}, req.user);
      broadcast({ type: 'apps-changed' });
      res.json({ app: updated });
    })
  );

  app.delete(
    '/api/apps/:slug',
    wrap(async (req, res) => {
      await apps.remove(req.params.slug, req.user);
      broadcast({ type: 'apps-changed' });
      res.json({ ok: true });
    })
  );

  for (const action of ['start', 'stop', 'restart', 'kill']) {
    app.post(
      `/api/apps/:slug/${action}`,
      wrap(async (req, res) => {
        apps.requireApp(req.params.slug);
        if (action === 'start') await manager.start(req.params.slug);
        else if (action === 'stop') await manager.stop(req.params.slug);
        else if (action === 'restart') await manager.restart(req.params.slug);
        else await manager.stop(req.params.slug, { force: true });
        res.json({ status: manager.status(req.params.slug) });
      })
    );
  }

  app.post(
    '/api/apps/:slug/install',
    wrap(async (req, res) => {
      apps.requireApp(req.params.slug);
      res.json({ started: true });
      apps.install(req.params.slug, req.user).catch(() => {});
    })
  );

  app.get(
    '/api/apps/:slug/logs',
    wrap(async (req, res) => {
      res.json({ lines: manager.history(req.params.slug, Math.min(3000, Number(req.query.limit) || 1500)) });
    })
  );

  app.delete(
    '/api/apps/:slug/logs',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      manager.clearLogs(req.params.slug);
      audit.log({ appId: appData.id, userId: req.user.id, action: 'log.clear', detail: appData.name });
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/apps/:slug/logs/download',
    wrap(async (req, res) => {
      apps.requireApp(req.params.slug);
      const file = manager.logFile(req.params.slug);
      if (!fs.existsSync(file)) return res.status(404).json({ error: 'Log belum tersedia.' });
      res.download(file, `${req.params.slug}.log`);
    })
  );

  app.post(
    '/api/apps/:slug/input',
    wrap(async (req, res) => {
      const line = String((req.body || {}).line || '');
      if (!line.trim()) return res.status(400).json({ error: 'Perintah kosong.' });
      manager.sendInput(req.params.slug, line);
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/apps/:slug/activity',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      res.json({ activity: audit.list({ appId: appData.id, limit: Number(req.query.limit) || 100 }) });
    })
  );

  app.get(
    '/api/apps/:slug/stats',
    wrap(async (req, res) => {
      const snapshot = stats.snapshot();
      res.json({
        stats: snapshot.apps[req.params.slug] || null,
        history: snapshot.history[req.params.slug] || [],
        host: snapshot.host,
      });
    })
  );

  // ---------- Import arsip (ZIP / TAR.GZ) ----------
  app.post(
    '/api/import/inspect',
    wrap(async (req, res) => {
      const maxMb = archive.maxZipMb();
      const upload = await archive.saveUpload(req, { maxMb, label: 'inspect' });
      try {
        const info = await archive.inspect(upload.file, { filename: upload.filename });
        const token = randomId(16);
        importTokens.set(token, {
          file: upload.file,
          filename: upload.filename,
          info,
          userId: req.user.id,
          createdAt: Date.now(),
        });
        res.json({ token, filename: upload.filename, size: upload.size, info, max_zip_mb: maxMb });
      } catch (err) {
        archive.cleanupFile(upload.file);
        throw err;
      }
    })
  );

  app.delete('/api/import/:token', (req, res) => {
    const entry = importTokens.get(String(req.params.token || ''));
    if (entry) {
      importTokens.delete(String(req.params.token));
      archive.cleanupFile(entry.file);
    }
    res.json({ ok: true });
  });

  app.post(
    '/api/apps/import',
    wrap(async (req, res) => {
      const entry = takeToken((req.body || {}).token, req.user);
      const info = entry.info;
      const pkg = info.package && !info.package.invalid ? info.package : null;
      const { stripRoot, excludeNodeModules } = importOptions(info, req.body || {});
      const providedName = String((req.body || {}).name || '').trim();
      const fallbackName = String(pkg?.name || '')
        .replace(/[^a-zA-Z0-9 ._-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 41);
      const name = providedName || (fallbackName.length >= 2 ? fallbackName : 'imported-app');
      const pm = ['npm', 'pnpm', 'yarn'].includes((req.body || {}).package_manager)
        ? (req.body || {}).package_manager
        : 'npm';
      const mainFile = String((req.body || {}).main_file || pkg?.main || 'index.js').trim() || 'index.js';
      const startCommand =
        String((req.body || {}).start_command || '').trim() ||
        (pkg?.start ? `${pm} start` : `node ${quoteArg(mainFile)}`);
      const installFlag = flag((req.body || {}).install, true);
      const startFlag = flag((req.body || {}).start, true);
      let created = null;
      try {
        created = await apps.create(
          {
            name,
            template: 'zip',
            node_version: (req.body || {}).node_version,
            package_manager: pm,
            port: (req.body || {}).port || undefined,
            main_file: mainFile,
            start_command: startCommand,
            env: (req.body || {}).env !== undefined ? String((req.body || {}).env) : undefined,
            auto_start: startFlag,
            install: false,
            start: false,
          },
          req.user
        );
        const dest = path.join(apps.appsDir, created.slug);
        const stats = await archive.extract(entry.file, {
          info,
          dest,
          mode: 'merge',
          stripRoot,
          excludeNodeModules,
          onProgress: (stage) => broadcast({ type: 'import', slug: created.slug, stage }),
        });
        manager.status(created.slug);
        manager.append(
          created.slug,
          `[import] ${stats.files} file diekstrak · ${(stats.bytes / 1048576).toFixed(1)} MiB`,
          'daemon'
        );
        audit.log({
          appId: created.id,
          userId: req.user.id,
          action: 'app.import',
          detail: `${created.name} · ${entry.filename} · ${stats.files} file`,
        });
        broadcast({ type: 'apps-changed' });
        res.status(201).json({
          app: apps.get(created.slug),
          imported: stats,
          detected: {
            package: pkg,
            strip_root: stripRoot,
            start_command: startCommand,
            main_file: mainFile,
          },
          preparing: installFlag || startFlag,
        });
        if (installFlag || startFlag) {
          (async () => {
            try {
              if (installFlag) await apps.install(created.slug, req.user);
              if (startFlag) await manager.start(created.slug);
            } catch (err) {
              manager.append(created.slug, `[import] Persiapan gagal: ${err.message}`, 'daemon');
            }
          })();
        }
      } catch (err) {
        if (created) await apps.remove(created.slug, req.user).catch(() => {});
        throw err;
      } finally {
        archive.cleanupFile(entry.file);
      }
    })
  );

  app.post(
    '/api/apps/:slug/files/import',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const entry = takeToken((req.body || {}).token, req.user);
      const info = entry.info;
      const body = req.body || {};
      try {
        await withImportLock(appData.slug, async () => {
          const { stripRoot, excludeNodeModules } = importOptions(info, body);
          const dest = files.resolve(appData.slug, String(body.path || ''));
          if (fs.existsSync(dest) && !fs.statSync(dest).isDirectory()) {
            const err = new Error('Tujuan harus berupa direktori.');
            err.status = 400;
            throw err;
          }
          fs.mkdirSync(dest, { recursive: true });
          const mode = body.mode === 'replace' ? 'replace' : 'merge';
          const wantBackup =
            body.backup === true || body.backup === '1' || (body.backup === undefined && mode === 'replace');
          const result = await extractIntoApp({
            appData,
            file: entry.file,
            info,
            dest,
            mode,
            stripRoot,
            excludeNodeModules,
            user: req.user,
            backup: wantBackup,
            restart: body.restart === undefined ? undefined : flag(body.restart, false),
          });
          audit.log({
            appId: appData.id,
            userId: req.user.id,
            action: 'file.import',
            detail: `${path.posix.join(String(body.path || ''), entry.filename)} · ${mode} · ${result.stats.files} file`,
          });
          broadcast({ type: 'apps-changed' });
          res.json({ imported: result.stats, backup: result.backup, restarted: result.restarted });
        });
      } finally {
        archive.cleanupFile(entry.file);
      }
    })
  );

  app.get(
    '/api/apps/:slug/files/archive',
    wrap(async (req, res) => {
      apps.requireApp(req.params.slug);
      const rel = String(req.query.path || '');
      if (!rel) return res.status(400).json({ error: 'Path arsip wajib diisi.' });
      const target = files.resolve(req.params.slug, rel);
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        return res.status(404).json({ error: 'Arsip tidak ditemukan.' });
      }
      res.json({ path: rel, archive: await archive.inspect(target, { filename: rel }) });
    })
  );

  app.post(
    '/api/apps/:slug/files/extract',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const body = req.body || {};
      const rel = String(body.path || '');
      if (!rel) return res.status(400).json({ error: 'Path arsip wajib diisi.' });
      const file = files.resolve(appData.slug, rel);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        return res.status(404).json({ error: 'Arsip tidak ditemukan.' });
      }
      const info = await archive.inspect(file, { filename: rel });
      const destRel = body.dest !== undefined ? String(body.dest) : path.posix.dirname(rel);
      const dest = files.resolve(appData.slug, destRel === '.' ? '' : destRel);
      if (fs.existsSync(dest) && !fs.statSync(dest).isDirectory()) {
        return res.status(400).json({ error: 'Tujuan harus berupa direktori.' });
      }
      fs.mkdirSync(dest, { recursive: true });
      const mode = body.mode === 'replace' ? 'replace' : 'merge';
      const { stripRoot } = importOptions(info, body);
      const wantBackup = body.backup === undefined ? mode === 'replace' : flag(body.backup, false);
      await withImportLock(appData.slug, async () => {
        const result = await extractIntoApp({
          appData,
          file,
          info,
          dest,
          mode,
          stripRoot,
          excludeNodeModules: flag(body.exclude_node_modules, true),
          user: req.user,
          backup: wantBackup,
          restart: body.restart === undefined ? undefined : flag(body.restart, false),
        });
        audit.log({
          appId: appData.id,
          userId: req.user.id,
          action: 'file.extract',
          detail: `${rel} → ${destRel || '/'} · ${mode}`,
        });
        broadcast({ type: 'apps-changed' });
        res.json({ imported: result.stats, backup: result.backup, restarted: result.restarted, archive: info });
      });
    })
  );

  // ---------- File manager ----------
  app.get(
    '/api/apps/:slug/files',
    wrap(async (req, res) => {
      res.json(files.list(req.params.slug, req.query.path || ''));
    })
  );

  app.get(
    '/api/apps/:slug/files/read',
    wrap(async (req, res) => {
      res.json(files.read(req.params.slug, req.query.path || ''));
    })
  );

  app.put(
    '/api/apps/:slug/files',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const { path: rel, content } = req.body || {};
      if (!rel) return res.status(400).json({ error: 'Path wajib diisi.' });
      const result = files.write(req.params.slug, rel, content);
      audit.log({ appId: appData.id, userId: req.user.id, action: 'file.write', detail: rel });
      res.json(result);
    })
  );

  app.post(
    '/api/apps/:slug/files/mkdir',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const rel = String((req.body || {}).path || '').replace(/\/+$/, '');
      if (!rel) return res.status(400).json({ error: 'Nama folder wajib diisi.' });
      files.mkdir(req.params.slug, rel);
      audit.log({ appId: appData.id, userId: req.user.id, action: 'file.mkdir', detail: rel });
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/apps/:slug/files/rename',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const { from, to } = req.body || {};
      if (!from || !to) return res.status(400).json({ error: 'Path asal dan tujuan wajib diisi.' });
      files.rename(req.params.slug, from, to);
      audit.log({ appId: appData.id, userId: req.user.id, action: 'file.rename', detail: `${from} → ${to}` });
      res.json({ ok: true });
    })
  );

  app.delete(
    '/api/apps/:slug/files',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const rel = String(req.query.path || '');
      files.remove(req.params.slug, rel);
      audit.log({ appId: appData.id, userId: req.user.id, action: 'file.delete', detail: rel });
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/apps/:slug/files/download',
    wrap(async (req, res) => {
      const rel = String(req.query.path || '');
      const target = files.resolve(req.params.slug, rel);
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        return res.status(404).json({ error: 'File tidak ditemukan.' });
      }
      res.download(target, path.basename(target));
    })
  );

  app.get(
    '/api/apps/:slug/files/search',
    wrap(async (req, res) => {
      res.json({ results: files.search(req.params.slug, req.query.q || '') });
    })
  );

  app.post(
    '/api/apps/:slug/files/upload',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const dir = String(req.query.path || '');
      const maxMb = Number(getSetting('max_upload_mb', 100)) || 100;
      const uploaded = [];
      await new Promise((resolve, reject) => {
        const bb = busboy({ headers: req.headers, limits: { fileSize: maxMb * 1024 * 1024, files: 20 } });
        const writes = [];
        bb.on('file', (_name, file, info) => {
          const filename = path.basename(info.filename || 'upload.bin');
          const rel = dir ? `${dir}/${filename}` : filename;
          const target = files.resolve(req.params.slug, rel);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          const ws = fs.createWriteStream(target);
          const done = new Promise((resolveWrite, rejectWrite) => {
            file.on('limit', () => {
              ws.destroy();
              rejectWrite(new Error(`Ukuran file melebihi ${maxMb} MiB.`));
            });
            ws.on('finish', () => {
              uploaded.push({ name: filename, path: rel, size: fs.statSync(target).size });
              resolveWrite();
            });
            ws.on('error', rejectWrite);
          });
          writes.push(done);
          file.pipe(ws);
        });
        bb.on('error', reject);
        bb.on('finish', () => {
          Promise.all(writes).then(() => resolve(), reject);
        });
        req.pipe(bb);
      });
      audit.log({
        appId: appData.id,
        userId: req.user.id,
        action: 'file.upload',
        detail: uploaded.map((u) => u.path).join(', ').slice(0, 300),
      });
      res.json({ uploaded });
    })
  );

  // ---------- Backup ----------
  app.get(
    '/api/apps/:slug/backups',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      res.json({ backups: backups.list(appData), max: Number(getSetting('max_backups', 5)) });
    })
  );

  app.post(
    '/api/apps/:slug/backups',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const record = await backups.create(appData, {
        name: (req.body || {}).name,
        lock: !!(req.body || {}).lock,
        user: req.user,
      });
      res.status(201).json({ backup: record });
    })
  );

  app.post(
    '/api/backups/:id/restore',
    wrap(async (req, res) => {
      await backups.restore(req.params.id, { restart: true, user: req.user });
      broadcast({ type: 'apps-changed' });
      res.json({ ok: true });
    })
  );

  app.patch(
    '/api/backups/:id',
    wrap(async (req, res) => {
      res.json({ backup: backups.setLock(req.params.id, !!(req.body || {}).locked, req.user) });
    })
  );

  app.delete(
    '/api/backups/:id',
    wrap(async (req, res) => {
      await backups.remove(req.params.id, req.user);
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/backups/:id/download',
    wrap(async (req, res) => {
      const row = backups.get(req.params.id);
      if (!fs.existsSync(row.file)) return res.status(404).json({ error: 'File backup hilang.' });
      res.download(row.file, `${row.name}.tar.gz`);
    })
  );

  // ---------- Jadwal ----------
  app.get(
    '/api/schedules',
    wrap(async (req, res) => {
      res.json({ schedules: schedules.list(req.query.app || null), kinds: schedules.KINDS });
    })
  );

  app.post(
    '/api/schedules',
    wrap(async (req, res) => {
      const row = schedules.create(req.body || {}, req.user);
      res.status(201).json({ schedule: row });
    })
  );

  app.patch(
    '/api/schedules/:id',
    wrap(async (req, res) => {
      res.json({ schedule: schedules.update(req.params.id, req.body || {}, req.user) });
    })
  );

  app.delete(
    '/api/schedules/:id',
    wrap(async (req, res) => {
      schedules.remove(req.params.id, req.user);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/schedules/:id/run',
    wrap(async (req, res) => {
      res.json({ result: await schedules.run(req.params.id, { manual: true, user: req.user }) });
    })
  );

  // ---------- Pengguna ----------
  app.get(
    '/api/users',
    wrap(async (req, res) => {
      res.json({ users: auth.listUsers() });
    })
  );

  app.post(
    '/api/users',
    wrap(async (req, res) => {
      const user = auth.createUser(req.body || {});
      audit.log({ userId: req.user.id, action: 'user.create', detail: user.username });
      res.status(201).json({ user });
    })
  );

  app.patch(
    '/api/users/:id',
    wrap(async (req, res) => {
      const user = auth.updateUser(req.params.id, req.body || {});
      audit.log({ userId: req.user.id, action: 'user.update', detail: user.username });
      res.json({ user });
    })
  );

  app.delete(
    '/api/users/:id',
    wrap(async (req, res) => {
      auth.deleteUser(req.params.id, req.user.id);
      audit.log({ userId: req.user.id, action: 'user.delete', detail: req.params.id });
      res.json({ ok: true });
    })
  );

  // ---------- Node ----------
  app.get(
    '/api/nodes',
    wrap(async (req, res) => {
      const nodes = db.prepare('SELECT * FROM nodes').all().map((n) => {
        const count = db.prepare('SELECT COUNT(*) AS n FROM apps WHERE node_id = ?').get(n.id).n;
        return { ...n, apps: count, online: true };
      });
      res.json({ nodes, system: systemInfo(), installed: runtimes.installedList() });
    })
  );

  app.patch(
    '/api/nodes/:id',
    wrap(async (req, res) => {
      const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(req.params.id);
      if (!node) return res.status(404).json({ error: 'Node tidak ditemukan.' });
      const name = String(req.body.name || node.name).slice(0, 40);
      const location = String(req.body.location || node.location).slice(0, 60);
      db.prepare('UPDATE nodes SET name = ?, location = ? WHERE id = ?').run(name, location, node.id);
      audit.log({ userId: req.user.id, action: 'node.update', detail: `${name} · ${location}` });
      res.json({ node: db.prepare('SELECT * FROM nodes WHERE id = ?').get(node.id) });
    })
  );

  // ---------- Template / runtime ----------
  app.get(
    '/api/templates',
    wrap(async (req, res) => {
      res.json({
        templates: TEMPLATES.filter((t) => t.id !== 'zip').map((t) => ({
          id: t.id,
          label: t.label,
          short: t.short,
          description: t.description,
          icon: t.icon,
          mainFile: t.mainFile,
          startCommand: t.startCommand,
        })),
        versions: runtimes.SUPPORTED,
        installed: runtimes.installedList(),
      });
    })
  );

  app.post(
    '/api/runtimes/:version/install',
    wrap(async (req, res) => {
      if (!runtimes.supported) {
        return res.status(400).json({
          error: `Unduhan runtime tidak tersedia untuk arsitektur ${runtimes.hostArch}. Gunakan Linux x64 atau ARM64 (64-bit).`,
        });
      }
      res.json({ started: true });
      runtimes
        .ensureVersion(req.params.version)
        .then((r) => broadcast({ type: 'runtime', version: r.version, status: 'installed' }))
        .catch((err) => broadcast({ type: 'runtime', version: req.params.version, status: 'error', error: err.message }));
    })
  );

  // ---------- Database ----------
  app.get(
    '/api/apps/:slug/databases',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const base = path.join(dataDir, 'apps', appData.slug);
      const out = [];
      const walk = (dir, depth) => {
        if (depth > 5 || out.length > 60) return;
        let entries = [];
        try {
          entries = fs.readdirSync(dir, { withFileTypes: true });
        } catch {
          return;
        }
        for (const d of entries) {
          if (d.name === 'node_modules' || d.name === '.git') continue;
          const full = path.join(dir, d.name);
          if (d.isDirectory()) walk(full, depth + 1);
          else if (/\.(db|sqlite|sqlite3)$/i.test(d.name)) {
            const st = fs.statSync(full);
            out.push({
              path: path.relative(base, full).split(path.sep).join('/'),
              name: d.name,
              size: st.size,
              mtime: st.mtime.toISOString(),
            });
          }
        }
      };
      walk(base, 0);
      res.json({ databases: out });
    })
  );

  app.post(
    '/api/apps/:slug/databases/query',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const { file, sql } = req.body || {};
      if (!file || !sql) return res.status(400).json({ error: 'File dan SQL wajib diisi.' });
      const root = files.root(appData.slug);
      const target = safeJoin(root, file);
      if (!/\.(db|sqlite|sqlite3)$/i.test(target)) {
        return res.status(400).json({ error: 'Bukan file database SQLite.' });
      }
      if (!fs.existsSync(target)) return res.status(404).json({ error: 'Database tidak ditemukan.' });
      const dbh = new DatabaseSync(target);
      try {
        const isRead = /^\s*(select|pragma|with|explain)\b/i.test(sql);
        if (isRead) {
          const stmt = dbh.prepare(sql);
          const rows = stmt.all();
          const columns = rows.length ? Object.keys(rows[0]) : [];
          res.json({
            columns,
            rows: rows.map((r) => columns.map((c) => (typeof r[c] === 'bigint' ? String(r[c]) : r[c]))),
            read: true,
          });
        } else {
          const trimmed = sql.trim().replace(/;\s*$/, '');
          if (sql.includes(';')) {
            dbh.exec(sql);
            res.json({ read: false, changes: null, message: 'Perintah dieksekusi.' });
          } else {
            const info = dbh.prepare(trimmed).run();
            res.json({ read: false, changes: Number(info.changes), message: 'Perintah dieksekusi.' });
          }
          audit.log({ appId: appData.id, userId: req.user.id, action: 'db.write', detail: `${file}: ${sql.slice(0, 120)}` });
        }
      } finally {
        dbh.close();
      }
    })
  );

  app.get(
    '/api/apps/:slug/databases/schema',
    wrap(async (req, res) => {
      const appData = apps.requireApp(req.params.slug);
      const root = files.root(appData.slug);
      const target = safeJoin(root, String(req.query.file || ''));
      if (!/\.(db|sqlite|sqlite3)$/i.test(target) || !fs.existsSync(target)) {
        return res.status(404).json({ error: 'Database tidak ditemukan.' });
      }
      const dbh = new DatabaseSync(target);
      try {
        const tables = dbh
          .prepare("SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name")
          .all();
        res.json({ tables });
      } finally {
        dbh.close();
      }
    })
  );

  // ---------- Audit ----------
  app.get(
    '/api/audit',
    wrap(async (req, res) => {
      res.json({ audit: audit.list({ appId: req.query.app || null, limit: Math.min(500, Number(req.query.limit) || 100) }) });
    })
  );

  // ---------- Utilitas ----------
  app.get('/api/terminal/info', (req, res) => {
    res.json(ptyManager.info(req.user));
  });

  app.get(
    '/api/ports',
    wrap(async (req, res) => {
      const list = apps.list().map((a) => ({ slug: a.slug, name: a.name, port: a.port, public: a.public, running: a.running }));
      const suggested = [];
      for (let p = 3001; p <= 3020; p += 1) {
        if (!list.some((a) => a.port === p) && (await isPortFree(p))) suggested.push(p);
      }
      res.json({ ports: list, suggested });
    })
  );

  app.get(
    '/api/search',
    wrap(async (req, res) => {
      const q = String(req.query.q || '').toLowerCase().trim();
      if (!q) return res.json({ apps: [], files: [] });
      const appList = apps
        .list()
        .filter((a) => a.name.toLowerCase().includes(q) || a.slug.includes(q))
        .slice(0, 8)
        .map((a) => ({ slug: a.slug, name: a.name, status: a.status, port: a.port }));
      let fileHits = [];
      const slug = req.query.app;
      if (slug) {
        try {
          fileHits = files.search(slug, q, 15);
        } catch {}
      }
      res.json({ apps: appList, files: fileHits });
    })
  );

  function systemInfo() {
    let disk = { total: 0, free: 0 };
    try {
      const st = fs.statfsSync(dataDir);
      disk = { total: st.blocks * st.bsize, free: st.bavail * st.bsize };
    } catch {}
    let cpuModel = 'CPU';
    try {
      const line = fs.readFileSync('/proc/cpuinfo', 'utf8').split('\n').find((l) => l.startsWith('model name'));
      if (line) cpuModel = line.split(':')[1].trim();
    } catch {}
    const load = os.loadavg();
    return {
      platform: `${os.type()} ${os.release()}`,
      arch: os.arch(),
      runtime_arch: runtimes.distTag || null,
      runtime_supported: runtimes.supported,
      hostname: os.hostname(),
      node: process.version,
      panel_uptime: process.uptime(),
      system_uptime: os.uptime(),
      memory: { total: os.totalmem(), free: os.freemem() },
      disk,
      cpu: { model: cpuModel, cores: os.cpus().length, load },
      data_dir: dataDir,
      timezone: getSetting('timezone', 'Asia/Jakarta'),
    };
  }

  return { wrap, systemInfo };
}

// Diisi oleh server.js agar endpoint restart bisa mematikan proses dengan rapi.
let gracefulExit = () => process.exit(0);
function setGracefulExit(fn) {
  gracefulExit = fn;
}

module.exports = { createRoutes, setGracefulExit };
