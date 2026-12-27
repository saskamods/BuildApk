/**
 * Universal Download Interceptor injected into generated Android APKs (both
 * direct browser/Python APKs via runtimeCfg.injectedJs and Kotlin MainActivity.kt).
 *
 * Fixes real-world Android WebView download failures:
 * - Detached `<a download>` created via JS (`a.click()`) where document click listeners never fire
 * - Immediate `URL.revokeObjectURL(url)` race conditions before `fetch(blobUrl)` finishes
 * - `blob:` and `data:` links without `download` attribute
 * - `http(s):` links with `download` attribute or `window.open()` pointing to downloadable files
 * - Filename sanitization so `DownloadManager.setDestinationInExternalPublicDir` never throws
 */
export const UNIVERSAL_DOWNLOADER_JS = `(function(){
  if (window.__aedUniDlV2) return;
  window.__aedUniDlV2 = true;

  var blobMap = new Map();
  var extRegex = /\\.(apk|aab|zip|rar|7z|tar|gz|pdf|doc|docx|xls|xlsx|ppt|pptx|csv|txt|json|xml|mp3|wav|ogg|m4a|flac|mp4|mkv|webm|mov|avi|jpg|jpeg|png|webp|gif|svg|bmp|epub|bin)(\\?|#|$)/i;

  function cleanName(name, fallback) {
    var base = String(name || fallback || 'unduhan_file').trim();
    try { base = decodeURIComponent(base); } catch (e) {}
    base = base.replace(/[\\\\/:*?"<>|\\r\\n\\t]+/g, '_').replace(/^\\.+/, '').trim();
    if (!base || base === '.' || base === '..') base = fallback || 'unduhan_file';
    if (base.length > 120) {
      var dot = base.lastIndexOf('.');
      if (dot > 0 && base.length - dot <= 10) {
        base = base.slice(0, 120 - (base.length - dot)) + base.slice(dot);
      } else {
        base = base.slice(0, 120);
      }
    }
    return base;
  }

  function guessNameFromUrl(url) {
    try {
      var u = new URL(url, window.location.href);
      var seg = (u.pathname || '').split('/').pop() || '';
      if (seg && seg.indexOf('.') > 0) return cleanName(seg, 'unduhan_file');
    } catch (e) {}
    return '';
  }

  function hasBridge() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.saveBase64File === 'function');
  }

  function hasHttpBridge() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.downloadFile === 'function');
  }

  function sendBlob(blob, rawName) {
    if (!blob || !hasBridge()) return false;
    var mime = blob.type || 'application/octet-stream';
    var name = cleanName(rawName, 'unduhan_file');
    try {
      var fr = new FileReader();
      fr.onloadend = function() {
        if (fr.result) {
          try {
            window.AndroidBridge.saveBase64File(String(fr.result), name, mime);
          } catch (err) {}
        }
      };
      fr.readAsDataURL(blob);
      return true;
    } catch (err) {
      return false;
    }
  }

  function handleBlobUrl(url, rawName) {
    if (!hasBridge()) return false;
    var cached = blobMap.get(url);
    if (cached) {
      return sendBlob(cached, rawName);
    }
    try {
      fetch(url)
        .then(function(r) { return r.blob(); })
        .then(function(b) { sendBlob(b, rawName); })
        .catch(function() {});
      return true;
    } catch (err) {
      return false;
    }
  }

  function handleDataUrl(url, rawName) {
    if (!hasBridge()) return false;
    var mime = 'application/octet-stream';
    var semi = url.indexOf(';');
    var comma = url.indexOf(',');
    if (semi > 5 && (comma < 0 || semi < comma)) {
      mime = url.slice(5, semi).trim() || mime;
    } else if (comma > 5) {
      mime = url.slice(5, comma).trim() || mime;
    }
    try {
      window.AndroidBridge.saveBase64File(url, cleanName(rawName, 'unduhan_file'), mime);
      return true;
    } catch (err) {
      return false;
    }
  }

  function handleAnchor(a, evt) {
    if (!a) return false;
    var rawHref = a.getAttribute('href') || a.href || '';
    if (!rawHref) return false;
    var absHref = '';
    try {
      absHref = new URL(rawHref, window.location.href).href;
    } catch (e) {
      absHref = rawHref;
    }
    var dlAttr = a.getAttribute('download');
    var hasDl = a.hasAttribute('download');
    var name = dlAttr || guessNameFromUrl(absHref) || 'unduhan_file';

    if (absHref.indexOf('blob:') === 0) {
      if (handleBlobUrl(absHref, name)) {
        if (evt && evt.preventDefault) evt.preventDefault();
        return true;
      }
      return false;
    }

    if (absHref.indexOf('data:') === 0) {
      if (handleDataUrl(absHref, name)) {
        if (evt && evt.preventDefault) evt.preventDefault();
        return true;
      }
      return false;
    }

    if ((absHref.indexOf('http://') === 0 || absHref.indexOf('https://') === 0) && hasDl) {
      if (hasHttpBridge()) {
        try {
          window.AndroidBridge.downloadFile(absHref, dlAttr ? cleanName(dlAttr, '') : guessNameFromUrl(absHref));
          if (evt && evt.preventDefault) evt.preventDefault();
          return true;
        } catch (err) {}
      }
    }
    return false;
  }

  if (window.URL && typeof window.URL.createObjectURL === 'function') {
    var origCreate = window.URL.createObjectURL.bind(window.URL);
    window.URL.createObjectURL = function(obj) {
      var u = origCreate(obj);
      try {
        if (typeof Blob !== 'undefined' && obj instanceof Blob) {
          blobMap.set(u, obj);
          if (blobMap.size > 40) {
            var firstKey = blobMap.keys().next().value;
            blobMap.delete(firstKey);
          }
        }
      } catch (e) {}
      return u;
    };
  }

  if (window.URL && typeof window.URL.revokeObjectURL === 'function') {
    var origRevoke = window.URL.revokeObjectURL.bind(window.URL);
    window.URL.revokeObjectURL = function(u) {
      setTimeout(function() {
        try { blobMap.delete(u); } catch (e) {}
        try { origRevoke(u); } catch (e) {}
      }, 4000);
    };
  }

  if (typeof HTMLAnchorElement !== 'undefined' && HTMLAnchorElement.prototype && HTMLAnchorElement.prototype.click) {
    var origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() {
      if (handleAnchor(this, null)) return;
      return origClick.apply(this, arguments);
    };
  }

  document.addEventListener('click', function(e) {
    var t = e.target;
    var a = t && t.closest ? t.closest('a') : null;
    if (a) handleAnchor(a, e);
  }, true);

  if (typeof window.open === 'function') {
    var origOpen = window.open;
    window.open = function(url, target, features) {
      try {
        var raw = String(url || '');
        if (raw.indexOf('blob:') === 0 && handleBlobUrl(raw, 'unduhan_file')) return null;
        if (raw.indexOf('data:') === 0 && handleDataUrl(raw, 'unduhan_file')) return null;
        if ((raw.indexOf('http://') === 0 || raw.indexOf('https://') === 0) && extRegex.test(raw) && hasHttpBridge()) {
          window.AndroidBridge.downloadFile(raw, guessNameFromUrl(raw));
          return null;
        }
      } catch (e) {}
      return origOpen.apply(this, arguments);
    };
  }
})();`.replace(/\s*\n\s*/g, ' ').trim();

export function buildEffectiveInjectedJs(
  userJs: string,
  enableUniversalDownloader: boolean
): string {
  const parts: string[] = [];
  if (enableUniversalDownloader) {
    parts.push(UNIVERSAL_DOWNLOADER_JS);
  }
  const trimmedUser = (userJs || '').trim();
  if (trimmedUser) {
    parts.push(trimmedUser);
  }
  return parts.join('\n');
}
