import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(lower)) {
    return true;
  }
  return false;
}

function sanitizeDnField(val: string, fallback: string): string {
  const cleaned = (val || fallback).replace(/[/=\\,+<>#;"\r\n]/g, ' ').trim().slice(0, 64);
  return cleaned || fallback;
}

function derivePackageId(urlObj: URL): string {
  const hostParts = urlObj.hostname
    .toLowerCase()
    .replace(/^www\./, '')
    .split('.')
    .filter(Boolean)
    .map((part) => {
      const sanitized = part.replace(/[^a-z0-9]/g, '');
      if (!sanitized) return 'app';
      return /^[0-9]/.test(sanitized) ? `p${sanitized}` : sanitized;
    });

  if (hostParts.length >= 2) {
    const reversed = [...hostParts].reverse();
    if (reversed.length === 2) {
      reversed.push('app');
    }
    return reversed.slice(0, 4).join('.');
  }
  return 'com.aedkacrut.app';
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .trim();
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string {
  const regex1 = new RegExp(
    `<meta[^>]+${attrName}=["']${attrValue}["'][^>]+content=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const match1 = html.match(regex1);
  if (match1?.[1]) return decodeHtmlEntities(match1[1]);

  const regex2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${attrValue}["'][^>]*>`,
    'i'
  );
  const match2 = html.match(regex2);
  if (match2?.[1]) return decodeHtmlEntities(match2[1]);

  return '';
}

function extractLinkHref(html: string, relPattern: string): string {
  const regex1 = new RegExp(
    `<link[^>]+rel=["'][^"']*${relPattern}[^"']*["'][^>]+href=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const match1 = html.match(regex1);
  if (match1?.[1]) return match1[1].trim();

  const regex2 = new RegExp(
    `<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*${relPattern}[^"']*["'][^>]*>`,
    'i'
  );
  const match2 = html.match(regex2);
  if (match2?.[1]) return match2[1].trim();

  return '';
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '35mb' }));

  app.post('/api/inspect-url', async (req: Request, res: Response) => {
    try {
      const rawUrl = String(req.body?.url || '').trim();
      if (!rawUrl) {
        res.status(400).json({ error: 'URL wajib diisi.' });
        return;
      }

      const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(normalizedUrl);
      } catch {
        res.status(400).json({ error: 'Format URL tidak valid.' });
        return;
      }

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        res.status(400).json({ error: 'Hanya protokol HTTP atau HTTPS yang didukung.' });
        return;
      }

      if (isBlockedHost(parsedUrl.hostname)) {
        res.status(400).json({ error: 'Host lokal atau jaringan privat tidak diizinkan untuk inspeksi server.' });
        return;
      }

      const response = await fetch(parsedUrl.toString(), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(9000),
      });

      const finalUrl = new URL(response.url || parsedUrl.toString());
      const html = await response.text();

      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const rawTitle = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ')) : '';
      const appNameMeta =
        extractMetaContent(html, 'name', 'application-name') ||
        extractMetaContent(html, 'name', 'apple-mobile-web-app-title') ||
        extractMetaContent(html, 'property', 'og:site_name');

      const description =
        extractMetaContent(html, 'name', 'description') ||
        extractMetaContent(html, 'property', 'og:description');

      let themeColor = extractMetaContent(html, 'name', 'theme-color');
      const viewport = extractMetaContent(html, 'name', 'viewport');
      const manifestHref = extractLinkHref(html, 'manifest');
      const appleTouchIcon = extractLinkHref(html, 'apple-touch-icon');
      const shortcutIcon = extractLinkHref(html, 'icon');
      const ogImage = extractMetaContent(html, 'property', 'og:image');

      let manifestData: Record<string, unknown> | null = null;
      let manifestIconUrl = '';

      if (manifestHref) {
        try {
          const resolvedManifestUrl = new URL(manifestHref, finalUrl.toString());
          if (!isBlockedHost(resolvedManifestUrl.hostname)) {
            const mRes = await fetch(resolvedManifestUrl.toString(), {
              signal: AbortSignal.timeout(4000),
            });
            if (mRes.ok) {
              const parsedManifest = (await mRes.json()) as Record<string, unknown>;
              manifestData = parsedManifest;
              if (!themeColor && typeof parsedManifest.theme_color === 'string') {
                themeColor = parsedManifest.theme_color;
              }
              if (Array.isArray(parsedManifest.icons) && parsedManifest.icons.length > 0) {
                const sorted = [...parsedManifest.icons].sort((a, b) => {
                  const sizeA = parseInt(String(a?.sizes || '0').split('x')[0] || '0', 10);
                  const sizeB = parseInt(String(b?.sizes || '0').split('x')[0] || '0', 10);
                  return sizeB - sizeA;
                });
                if (sorted[0]?.src) {
                  manifestIconUrl = new URL(String(sorted[0].src), resolvedManifestUrl.toString()).toString();
                }
              }
            }
          }
        } catch {
          // Ignore manifest fetch failure cleanly
        }
      }

      const resolveAsset = (href: string) => {
        if (!href) return '';
        try {
          return new URL(href, finalUrl.toString()).toString();
        } catch {
          return '';
        }
      };

      const detectedIconUrl =
        manifestIconUrl ||
        resolveAsset(appleTouchIcon) ||
        resolveAsset(shortcutIcon) ||
        resolveAsset('/favicon.ico');

      const xFrameOptions = response.headers.get('x-frame-options') || '';
      const csp = response.headers.get('content-security-policy') || '';
      const blocksDesktopIframe =
        /deny|sameorigin/i.test(xFrameOptions) ||
        (/frame-ancestors/i.test(csp) && !/frame-ancestors\s+\*/i.test(csp));

      const hasServiceWorkerHint = /serviceWorker\.register/i.test(html) || Boolean(manifestData);
      const isHttps = finalUrl.protocol === 'https:';
      const hasMobileViewport = /width\s*=\s*device-width/i.test(viewport);

      const cleanShortTitle =
        (typeof manifestData?.short_name === 'string' && manifestData.short_name.trim()) ||
        (typeof manifestData?.name === 'string' && manifestData.name.trim()) ||
        appNameMeta ||
        rawTitle.split(/[|\-—:]/)[0]?.trim() ||
        finalUrl.hostname.replace(/^www\./, '');

      const validHexColor = /^#[0-9a-fA-F]{6}$/.test(themeColor.trim())
        ? themeColor.trim().toUpperCase()
        : '';

      res.json({
        finalUrl: finalUrl.toString(),
        hostname: finalUrl.hostname,
        suggestedAppName: cleanShortTitle.slice(0, 30),
        fullTitle: rawTitle,
        description: description.slice(0, 240),
        suggestedPackageId: derivePackageId(finalUrl),
        themeColor: validHexColor,
        detectedIconUrl,
        ogImageUrl: resolveAsset(ogImage),
        audit: {
          statusCode: response.status,
          isHttps,
          hasMobileViewport,
          hasWebManifest: Boolean(manifestData),
          hasServiceWorkerHint,
          blocksDesktopIframe,
          xFrameOptions: xFrameOptions || 'Tidak dibatasi',
          recommendedEngine:
            isHttps && Boolean(manifestData) ? 'twa' : 'webview',
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengakses situs target.';
      res.status(502).json({
        error: `Tidak dapat menjangkau URL target (${msg}). Pastikan situs aktif dan dapat diakses publik.`,
      });
    }
  });

  app.get('/api/proxy-icon', async (req: Request, res: Response) => {
    try {
      const rawUrl = String(req.query.url || '').trim();
      if (!rawUrl) {
        res.status(400).json({ error: 'Parameter url diperlukan.' });
        return;
      }
      const parsed = new URL(rawUrl);
      if (!['http:', 'https:'].includes(parsed.protocol) || isBlockedHost(parsed.hostname)) {
        res.status(400).json({ error: 'URL ikon tidak diizinkan.' });
        return;
      }

      const iconRes = await fetch(parsed.toString(), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 Chrome/128.0.0.0 Mobile Safari/537.36',
          Accept: 'image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!iconRes.ok) {
        res.status(404).json({ error: 'Ikon tidak ditemukan pada URL tersebut.' });
        return;
      }

      const contentType = iconRes.headers.get('content-type') || 'image/png';
      const arrayBuf = await iconRes.arrayBuffer();
      if (arrayBuf.byteLength > 5 * 1024 * 1024) {
        res.status(413).json({ error: 'Ukuran gambar melebihi batas 5MB.' });
        return;
      }

      const base64 = Buffer.from(arrayBuf).toString('base64');
      res.json({
        dataUrl: `data:${contentType.split(';')[0]};base64,${base64}`,
      });
    } catch {
      res.status(502).json({ error: 'Gagal mengambil gambar ikon dari domain eksternal.' });
    }
  });

  app.post('/api/generate-keystore', async (req: Request, res: Response) => {
    let tmpDir = '';
    try {
      const alias = String(req.body?.alias || 'upload-key')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 32) || 'upload-key';
      const storePassword = String(req.body?.storePassword || '').trim();
      if (storePassword.length < 6) {
        res.status(400).json({ error: 'Kata sandi Keystore minimal 6 karakter sesuai standar Android.' });
        return;
      }

      const rawCn = String(req.body?.commonName || '').trim();
      const rawOu = String(req.body?.organizationalUnit || '').trim();
      const rawOrg = String(req.body?.organization || '').trim();
      const rawLoc = String(req.body?.locality || '').trim();
      const rawSt = String(req.body?.state || '').trim();

      const normCn = !rawCn || rawCn === 'aedkacrut' ? 'Aedkacrut' : rawCn;
      const normOu = !rawOu ? 'Aed Studio Apk' : rawOu;
      const normOrg =
        !rawOrg || rawOrg === 'aedkacrut' || rawOrg === 'AEDKACRUT'
          ? 'Aedkacrut'
          : rawOrg;
      const normLoc =
        !rawLoc || /^jakarta$/i.test(rawLoc) || /dki\s*jakarta/i.test(rawLoc)
          ? 'Malangbong'
          : rawLoc;
      const normSt =
        !rawSt ||
        /dki\s*jakarta/i.test(rawSt) ||
        /^jakarta$/i.test(rawSt) ||
        /^malangbong$/i.test(rawSt)
          ? 'Garut'
          : rawSt;

      const cn = sanitizeDnField(normCn, 'Aedkacrut');
      const ou = sanitizeDnField(normOu, 'Aed Studio Apk');
      const o = sanitizeDnField(normOrg, 'Aedkacrut');
      const l = sanitizeDnField(normLoc, 'Malangbong');
      const st = sanitizeDnField(normSt, 'Garut');
      const c = sanitizeDnField(req.body?.country, 'ID').toUpperCase().slice(0, 2) || 'ID';
      const validityDays = Math.min(Math.max(Number(req.body?.validityYears || 25) * 365, 9125), 18250);
      const packageId = String(req.body?.packageId || 'com.aedkacrut.app').trim();

      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aedstudio-ks-'));
      const keyPath = path.join(tmpDir, 'private.key');
      const certPath = path.join(tmpDir, 'cert.pem');
      const p12Path = path.join(tmpDir, 'release-key.p12');

      // X.500 root-first order so RFC2253 / Android X500Principal outputs:
      // CN=Aedkacrut, OU=Aed Studio Apk, O=Aedkacrut, L=Malangbong, ST=Garut, C=ID
      const subj = `/C=${c}/ST=${st}/L=${l}/O=${o}/OU=${ou}/CN=${cn}`;

      await execFileAsync('/usr/bin/openssl', [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-keyout',
        keyPath,
        '-out',
        certPath,
        '-days',
        String(validityDays),
        '-subj',
        subj,
        '-sha256',
      ]);

      await execFileAsync('/usr/bin/openssl', [
        'pkcs12',
        '-export',
        '-in',
        certPath,
        '-inkey',
        keyPath,
        '-out',
        p12Path,
        '-name',
        alias,
        '-passout',
        `pass:${storePassword}`,
      ]);

      const { stdout: sha256Out } = await execFileAsync('/usr/bin/openssl', [
        'x509',
        '-in',
        certPath,
        '-noout',
        '-fingerprint',
        '-sha256',
      ]);

      const { stdout: sha1Out } = await execFileAsync('/usr/bin/openssl', [
        'x509',
        '-in',
        certPath,
        '-noout',
        '-fingerprint',
        '-sha1',
      ]);

      const p12Buffer = await fs.readFile(p12Path);
      const sha256 = (sha256Out.split('=')[1] || '').trim();
      const sha1 = (sha1Out.split('=')[1] || '').trim();

      const createdAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + validityDays * 86400 * 1000).toISOString();

      const assetLinksJson = JSON.stringify(
        [
          {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: {
              namespace: 'android_app',
              package_name: packageId,
              sha256_cert_fingerprints: [sha256],
            },
          },
        ],
        null,
        2
      );

      res.json({
        alias,
        fileName: `${alias}.p12`,
        format: 'PKCS#12 (RSA-2048 · X.509v3)',
        base64P12: p12Buffer.toString('base64'),
        byteSize: p12Buffer.byteLength,
        sha256Fingerprint: sha256,
        sha1Fingerprint: sha1,
        subjectDn: `CN=${cn}, OU=${ou}, O=${o}, L=${l}, ST=${st}, C=${c}`,
        createdAt,
        expiresAt,
        validityYears: Math.round(validityDays / 365),
        assetLinksJson,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kesalahan kriptografi OpenSSL';
      res.status(500).json({ error: `Gagal membuat Keystore RSA-2048: ${msg}` });
    } finally {
      if (tmpDir) {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
      }
    }
  });

  app.post('/api/build-apk', async (req: Request, res: Response) => {
    let tmpDir = '';
    try {
      const config = req.body?.config;
      const icons = req.body?.icons;
      const offlineHtml = String(req.body?.offlineHtml || '');
      const splashPngBase64 = String(req.body?.splashPngBase64 || '');
      const bundleFiles = Array.isArray(req.body?.bundleFiles) ? req.body.bundleFiles : [];

      if (!config || !config.packageId || !icons || !icons.xxxhdpi) {
        res.status(400).json({ error: 'Payload konfigurasi atau ikon aplikasi tidak lengkap.' });
        return;
      }

      const pkgRegex = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
      if (!pkgRegex.test(String(config.packageId))) {
        res.status(400).json({ error: 'Format Package ID Android tidak valid.' });
        return;
      }

      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aedstudio-direct-apk-'));
      const inputJsonPath = path.join(tmpDir, 'payload.json');
      const outputApkPath = path.join(tmpDir, 'output-release.apk');

      await fs.writeFile(
        inputJsonPath,
        JSON.stringify({
          config,
          icons,
          offlineHtml,
          splashPngBase64,
          bundleFiles,
        }),
        'utf-8'
      );

      const scriptPath = path.join(__dirname, 'server', 'apk-engine', 'build_apk.py');
      await execFileAsync('/usr/bin/python3', [scriptPath, inputJsonPath, outputApkPath], {
        timeout: 30000,
      });

      const apkBuffer = await fs.readFile(outputApkPath);
      const slug =
        String(config.appName || 'aedkacrut')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'aedkacrut';
      const ver = String(config.versionName || '1.0.0').replace(/[^a-zA-Z0-9._-]/g, '');

      res.json({
        fileName: `${slug}-v${ver}.apk`,
        byteSize: apkBuffer.byteLength,
        base64Apk: apkBuffer.toString('base64'),
        signatureScheme: 'APK Signature Scheme v1 + v2 + v3 (RSA-2048)',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kesalahan kompilator APK internal';
      res.status(500).json({ error: `Gagal membangun file APK secara langsung: ${msg}` });
    } finally {
      if (tmpDir) {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aed Studio Apk server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
