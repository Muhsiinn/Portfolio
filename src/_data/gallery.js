const fs = require('node:fs');
const path = require('node:path');

const GALLERY_DIR = path.join(__dirname, '..', 'gallery');
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv']);

function humanize(name) {
  return String(name || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function toSlug(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'album';
}

function encodeUrlSegment(segment) {
  return encodeURIComponent(segment).replace(/%2F/g, '/');
}

function readMeta(folderPath) {
  for (const name of ['folder.json', 'meta.json']) {
    const metaPath = path.join(folderPath, name);
    if (!fs.existsSync(metaPath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // Ignore malformed optional metadata files
    }
  }
  return {};
}

function readGallery() {
  if (!fs.existsSync(GALLERY_DIR)) {
    return { folders: [], totalItems: 0, totalPhotos: 0, totalVideos: 0 };
  }

  const entries = fs.readdirSync(GALLERY_DIR, { withFileTypes: true });
  const folders = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) {
      continue;
    }

    const dirName = entry.name;
    const folderPath = path.join(GALLERY_DIR, dirName);
    const meta = readMeta(folderPath);
    const files = fs.readdirSync(folderPath, { withFileTypes: true });
    const items = [];

    for (const file of files) {
      if (!file.isFile() || file.name.startsWith('.')) continue;
      const ext = path.extname(file.name).toLowerCase();
      const isImage = IMAGE_EXTS.has(ext);
      const isVideo = VIDEO_EXTS.has(ext);
      if (!isImage && !isVideo) continue;

      const filePath = path.join(folderPath, file.name);
      let mtime = null;
      let sizeBytes = 0;
      try {
        const stat = fs.statSync(filePath);
        mtime = stat.mtime.toISOString();
        sizeBytes = stat.size;
      } catch {}

      items.push({
        name: file.name,
        label: humanize(file.name),
        src: `/gallery/${encodeUrlSegment(dirName)}/${encodeUrlSegment(file.name)}`,
        type: isVideo ? 'video' : 'image',
        ext: ext.slice(1).toUpperCase(),
        mtime,
        sizeBytes
      });
    }

    items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

    const photoCount = items.filter((item) => item.type === 'image').length;
    const videoCount = items.filter((item) => item.type === 'video').length;
    const slug = toSlug(meta.slug || dirName);

    let cover = null;
    if (meta.cover) {
      cover = items.find((item) => item.name === meta.cover) || null;
    }
    if (!cover) {
      cover = items.find((item) => item.type === 'image') || items[0] || null;
    }

    const latestMtime = items
      .map((item) => (item.mtime ? Date.parse(item.mtime) : 0))
      .reduce((max, t) => Math.max(max, t), 0);

    folders.push({
      dirName,
      slug,
      title: meta.title || humanize(dirName),
      description: meta.description || '',
      url: `/gallery/${slug}/`,
      cover,
      items,
      count: items.length,
      photoCount,
      videoCount,
      latestMtime
    });
  }

  folders.sort((a, b) => b.latestMtime - a.latestMtime || a.title.localeCompare(b.title));

  const totalPhotos = folders.reduce((sum, f) => sum + f.photoCount, 0);
  const totalVideos = folders.reduce((sum, f) => sum + f.videoCount, 0);

  return {
    folders,
    totalItems: totalPhotos + totalVideos,
    totalPhotos,
    totalVideos
  };
}

module.exports = readGallery;
