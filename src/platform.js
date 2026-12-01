'use strict';

// Pemetaan arsitektur host ke nama artifact resmi upstream.
// Hanya Linux 64-bit (x64 & ARM64) yang didukung untuk unduhan otomatis;
// ARM 32-bit (armv7l) sengaja tidak didukung karena Node.js 24 tidak lagi
// menyediakan binary linux-armv7l.
const NODE_DIST_TAGS = {
  x64: 'linux-x64',
  arm64: 'linux-arm64',
};

const CLOUDFLARED_ASSETS = {
  x64: 'cloudflared-linux-amd64',
  arm64: 'cloudflared-linux-arm64',
};

function normalizeArch(arch) {
  const value = String(arch || process.arch).toLowerCase();
  if (value === 'x86_64' || value === 'amd64') return 'x64';
  if (value === 'aarch64') return 'arm64';
  return value;
}

function nodeDistTag(arch) {
  return NODE_DIST_TAGS[normalizeArch(arch)] || null;
}

function cloudflaredAsset(arch) {
  return CLOUDFLARED_ASSETS[normalizeArch(arch)] || null;
}

function isRuntimeSupported(arch) {
  return !!nodeDistTag(arch);
}

function unsupportedMessage(arch) {
  const value = normalizeArch(arch);
  if (value === 'arm' || value === 'armv7l' || value === 'armv6l') {
    return 'ARM 32-bit tidak didukung. Gunakan OS 64-bit (ARM64) agar runtime Node.js resmi dapat diunduh.';
  }
  return `Arsitektur ${value} tidak didukung untuk unduhan otomatis. Gunakan Linux x64 atau ARM64 (64-bit).`;
}

module.exports = {
  normalizeArch,
  nodeDistTag,
  cloudflaredAsset,
  isRuntimeSupported,
  unsupportedMessage,
};
