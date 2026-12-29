(function (global) {
  'use strict';

  const DRIVE_IMAGE_MAP = Object.freeze({
    'hero-vehicle.webp': '10WH5logTik_KshIQlAyirINkpWyVd4uV',
    'demolition/building-demolition.jpg': '1MT6Z_0mbCa2DGDZKZQt85lRHFq4FzObm',
    'demolition/industrial-dismantling.jpg': '19V4svEJcBBxt8Y5IEdWgetOZ1o0PCTED',
    'demolition/debris-clearance.jpg': '16VH1KOgpYwyLMnmey8NZXDYWlGskemE4',
    'items/newspaper.jpg': '1MeMaYtwhzSVhDQG1wmvHrSfyNtpiI6XE',
    'items/books-office-paper.jpg': '1K8usBqg4keSzlM5LSmcfhvxS0hvp2gVz',
    'items/cardboard-boxes.jpg': '18PinWJqhXScW2GHyfkbZWogmZkXs_cRu',
    'items/magazines.jpg': '1aUc4CSwEjPGdn2AFHzm4ehzBRct1vXMI',
    'items/iron-scrap.jpg': '1OIWuBWQcPmfyamiZta8Dv0AcoihOf8bz',
    'items/steel-utensils.jpg': '1lKn-XLZqnbE1ZIKMYzYz_vnqgJR6D_m8',
    'items/copper-wire.jpg': '1w0MYbZMMyt8SHSfemZIBFWCCN5-BRpgL',
    'items/brass-items.jpg': '1_EtiZZuyt9LF57ZsqjKb22xcm35E1m1w',
    'items/aluminium-scrap.jpg': '1bUMDVsins9BY3nN3jo4Ut7UjrtHwo1Vl',
    'items/hard-plastic.jpg': '1Jc678oJRD8zVlKVVqtiN7DQUyhDyq2x-',
    'items/pet-bottles.jpg': '1_y6FXiGcTxqocBHiJ-IhFPUdCD2OKV05',
    'items/mixed-plastic.jpg': '19BYliVFZn8azJLAjpFI9amEczqPPzlSL',
    'items/old-laptop.jpg': '15pnQ5J-MZWHKLbjGDBPiRsQV_lz7zC13',
    'items/desktop-cpu.jpg': '1UsdcAT_Ce20TUgmfDkDSXJryc8rBVbMP',
    'items/old-monitor.jpg': '1HA0PKwiWhQjL19v3mB_WSjTeek7Uim-l',
    'items/washing-machine.jpg': '1HalOhdu-LPf3_6A-O6JNyA0iHrYFroEU',
    'items/refrigerator.jpg': '113MbkGjTlDRatX_g2Id_zkAjWBBfHrcz',
    'items/split-ac.jpg': '10cxkYDN-LmOa4J4Ybfc1NNA_6OTjjpdQ',
    'items/old-tv.jpg': '1lVSGhay-gAb4KJpH1X1vZAn7ph_z3tpt',
    'items/ups-battery.jpg': '1aqAuZeUgApzvJ9OrvvFXWzK5DIP3BQ-p',
  });

  function extractDriveFileId(value) {
    const input = String(value || '').trim();
    if (/^[A-Za-z0-9_-]{20,}$/.test(input)) return input;

    let url;
    try {
      url = new URL(input);
    } catch (error) {
      return '';
    }

    const host = url.hostname.toLowerCase();
    if (host !== 'drive.google.com' && host !== 'docs.google.com') return '';

    const pathMatch = url.pathname.match(/\/(?:file\/)?d\/([A-Za-z0-9_-]+)/);
    return (pathMatch && pathMatch[1]) || url.searchParams.get('id') || '';
  }

  function keyForDriveId(fileId) {
    return Object.keys(DRIVE_IMAGE_MAP).find((key) => DRIVE_IMAGE_MAP[key] === fileId) || '';
  }

  function normalizeAssetKey(value) {
    const input = String(value || '').trim();
    if (!input) return '';

    const fileId = extractDriveFileId(input);
    if (fileId) return keyForDriveId(fileId);

    let path = input.split(/[?#]/, 1)[0].replace(/\\/g, '/');
    try {
      path = decodeURIComponent(path);
    } catch (error) {
      return '';
    }
    path = path.replace(/^\/+/, '');
    if (path.indexOf('images/') === 0) path = path.slice('images/'.length);
    if (DRIVE_IMAGE_MAP[path]) return path;

    const filename = path.slice(path.lastIndexOf('/') + 1);
    if (DRIVE_IMAGE_MAP[filename]) return filename;
    return Object.keys(DRIVE_IMAGE_MAP).find((key) => key.endsWith('/' + filename)) || '';
  }

  function toDriveThumbnailUrl(fileIdOrUrl, width) {
    const input = String(fileIdOrUrl || '').trim();
    const assetKey = normalizeAssetKey(input);
    const fileId = extractDriveFileId(input) || DRIVE_IMAGE_MAP[assetKey];
    if (!fileId) return '';

    const requestedWidth = Number(width == null ? 800 : width);
    const thumbnailWidth = Number.isFinite(requestedWidth) && requestedWidth > 0
      ? Math.min(Math.round(requestedWidth), 2000)
      : 800;
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${thumbnailWidth}`;
  }

  function normalizeLocalPath(value) {
    const path = String(value || '').trim().replace(/\\/g, '/');
    if (path.indexOf('/images/') === 0) return path.slice(1);
    return path.indexOf('images/') === 0 ? path : '';
  }

  function getLocalFallbacks(assetKey, fallbackValue) {
    if (assetKey === 'hero-vehicle.webp') {
      return ['images/hero-vehicle.webp', 'images/hero-vehicle.png'];
    }
    if (assetKey) return [`images/${assetKey}`];

    const fallbackPath = normalizeLocalPath(fallbackValue);
    return fallbackPath ? [fallbackPath] : [];
  }

  function getHttpsUrl(value) {
    try {
      const url = new URL(String(value || '').trim());
      const host = url.hostname.toLowerCase();
      if (url.protocol !== 'https:' || host === 'drive.google.com' || host === 'docs.google.com') return '';
      return url.href;
    } catch (error) {
      return '';
    }
  }

  function resolveRateImage(imageValue, fallbackValue, width) {
    const input = String(imageValue || '').trim();
    const fallbackInput = String(fallbackValue || '').trim();
    const assetKey = normalizeAssetKey(input) || normalizeAssetKey(fallbackInput);
    const fallbacks = getLocalFallbacks(assetKey, fallbackInput || input);
    const driveUrl = toDriveThumbnailUrl(input, width);
    if (driveUrl) return { src: driveUrl, fallbacks };

    const httpsUrl = getHttpsUrl(input);
    if (httpsUrl) return { src: httpsUrl, fallbacks };

    const mappedUrl = toDriveThumbnailUrl(DRIVE_IMAGE_MAP[assetKey], width);
    if (mappedUrl) return { src: mappedUrl, fallbacks };

    return {
      src: normalizeLocalPath(input) || normalizeLocalPath(fallbackInput),
      fallbacks: [],
    };
  }

  function handleImageError(image) {
    const fallbacks = String(image.dataset.imageFallbacks || '').split('|').filter(Boolean);
    const fallbackIndex = Number(image.dataset.fallbackIndex) || 0;
    if (fallbackIndex < fallbacks.length) {
      image.dataset.fallbackIndex = String(fallbackIndex + 1);
      image.hidden = false;
      image.src = fallbacks[fallbackIndex];
      return;
    }

    image.hidden = true;
    const wrapper = image.closest('.hero-media, .demolition-image');
    if (wrapper) wrapper.classList.add('img-missing');
  }

  function initializeStaticImages() {
    document.querySelectorAll('img[data-drive-image]').forEach((image) => {
      const key = normalizeAssetKey(image.dataset.driveImage);
      const fallbacks = getLocalFallbacks(key, image.dataset.imageFallbacks);
      image.dataset.imageFallbacks = fallbacks.join('|');
      image.dataset.fallbackIndex = '0';

      const driveUrl = toDriveThumbnailUrl(DRIVE_IMAGE_MAP[key], image.dataset.driveWidth || 1200);
      if (driveUrl) image.src = driveUrl;
      else if (fallbacks.length) image.src = fallbacks[0];
    });
  }

  global.DriveImages = Object.freeze({
    IMAGE_MAP: DRIVE_IMAGE_MAP,
    toDriveThumbnailUrl,
    resolveRateImage,
    handleImageError,
    initializeStaticImages,
  });
})(window);
