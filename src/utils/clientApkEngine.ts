/**
 * Aed Studio Apk | AEDKACRUT
 * Browser-Native Android APK Compiler, AXML Encoder, ZipAligner,
 * RSA-2048 X.509v3 / PKCS#12 Keystore Generator & APK Signature Scheme v1 + v2 + v3 Signer.
 *
 * Runs 100% client-side via Web Crypto API (crypto.subtle) so Aed Studio Apk works
 * seamlessly on Cloudflare Pages, Netlify, static hosts, and offline without Python/OpenSSL.
 */

import type {
  ApkProjectConfig,
  GeneratedKeystore,
  LocalBundleFile,
} from '../types/apk';
import {
  CLASSES_DEX_BASE64,
  RESOURCES_ARSC_TEMPLATE_BASE64,
} from './apkBinaryTemplates';
import type { MipmapIconSet } from './iconGenerator';
import { buildEffectiveInjectedJs } from './universalDownloaderJs';

const ANDROID_NS = 'http://schemas.android.com/apk/res/android';

const TYPE_REFERENCE = 0x01;
const TYPE_STRING = 0x03;
const TYPE_INT_DEC = 0x10;
const TYPE_INT_HEX = 0x11;
const TYPE_INT_BOOLEAN = 0x12;

// Precompute CRC32 table once
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

export function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function encodeUtf16Le(str: string): Uint8Array {
  const out = new Uint8Array(str.length * 2);
  const dv = new DataView(out.buffer);
  for (let i = 0; i < str.length; i++) {
    dv.setUint16(i * 2, str.charCodeAt(i), true);
  }
  return out;
}

function encodeBmpStringBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length * 2);
  const dv = new DataView(out.buffer);
  for (let i = 0; i < str.length; i++) {
    dv.setUint16(i * 2, str.charCodeAt(i), false);
  }
  return out;
}

function toColonHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(':');
}

function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest('SHA-256', toArrayBuffer(data));
  return new Uint8Array(buf);
}

async function sha1(data: Uint8Array): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest('SHA-1', toArrayBuffer(data));
  return new Uint8Array(buf);
}

// ============================================================================
// ASN.1 DER ENCODING UTILITIES (X.509v3, PKCS#7/CMS, PKCS#12)
// ============================================================================

function derLen(len: number): Uint8Array {
  if (len < 0x80) return new Uint8Array([len]);
  const bytes: number[] = [];
  let temp = len;
  while (temp > 0) {
    bytes.unshift(temp & 0xff);
    temp >>>= 8;
  }
  return new Uint8Array([0x80 | bytes.length, ...bytes]);
}

function derTlv(tag: number, content: Uint8Array): Uint8Array {
  return concatBytes(new Uint8Array([tag]), derLen(content.length), content);
}

function derSeq(...items: Uint8Array[]): Uint8Array {
  return derTlv(0x30, concatBytes(...items));
}

function derSet(...items: Uint8Array[]): Uint8Array {
  return derTlv(0x31, concatBytes(...items));
}

function derOctetString(bytes: Uint8Array): Uint8Array {
  return derTlv(0x04, bytes);
}

function derNull(): Uint8Array {
  return new Uint8Array([0x05, 0x00]);
}

function derBitString(bytes: Uint8Array): Uint8Array {
  return derTlv(0x03, concatBytes(new Uint8Array([0x00]), bytes));
}

function derIntSmall(val: number): Uint8Array {
  if (val >= 0 && val < 0x80) {
    return derTlv(0x02, new Uint8Array([val]));
  }
  const bytes: number[] = [];
  let temp = val;
  while (temp > 0) {
    bytes.unshift(temp & 0xff);
    temp >>>= 8;
  }
  if (bytes[0] & 0x80) bytes.unshift(0x00);
  return derTlv(0x02, new Uint8Array(bytes));
}

function derIntPositiveBytes(raw: Uint8Array): Uint8Array {
  let start = 0;
  while (start < raw.length - 1 && raw[start] === 0) start++;
  const trimmed = raw.subarray(start);
  if (trimmed[0] & 0x80) {
    return derTlv(0x02, concatBytes(new Uint8Array([0x00]), trimmed));
  }
  return derTlv(0x02, trimmed);
}

function derOid(dotStr: string): Uint8Array {
  const parts = dotStr.split('.').map((p) => parseInt(p, 10));
  const out: number[] = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let v = parts[i];
    if (v === 0) {
      out.push(0);
      continue;
    }
    const stack: number[] = [];
    while (v > 0) {
      stack.unshift(v & 0x7f);
      v = Math.floor(v / 128);
    }
    for (let j = 0; j < stack.length - 1; j++) {
      stack[j] |= 0x80;
    }
    out.push(...stack);
  }
  return derTlv(0x06, new Uint8Array(out));
}

function derUtf8String(str: string): Uint8Array {
  return derTlv(0x0c, new TextEncoder().encode(str));
}

function derPrintableString(str: string): Uint8Array {
  return derTlv(0x13, new TextEncoder().encode(str));
}

function derBmpString(str: string): Uint8Array {
  return derTlv(0x1e, encodeBmpStringBytes(str));
}

function derTime(date: Date): Uint8Array {
  const y = date.getUTCFullYear();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const rest =
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z';
  if (y >= 1950 && y <= 2049) {
    const yy = pad2(y % 100);
    return derTlv(0x17, new TextEncoder().encode(yy + rest)); // UTCTime
  }
  return derTlv(0x18, new TextEncoder().encode(String(y) + rest)); // GeneralizedTime
}

function sanitizeDnField(val: string, fallback: string): string {
  const cleaned = (val || fallback)
    .replace(/[/=\\,+<>#;"\r\n]/g, ' ')
    .trim()
    .slice(0, 64);
  return cleaned || fallback;
}

function buildX509Name(fields: {
  cn: string;
  ou: string;
  o: string;
  l: string;
  st: string;
  c: string;
}): Uint8Array {
  const rdn = (oid: string, val: string, printable = false) =>
    derSet(
      derSeq(
        derOid(oid),
        printable ? derPrintableString(val) : derUtf8String(val)
      )
    );

  return derSeq(
    rdn('2.5.4.6', fields.c, true), // C
    rdn('2.5.4.8', fields.st), // ST
    rdn('2.5.4.7', fields.l), // L
    rdn('2.5.4.10', fields.o), // O
    rdn('2.5.4.11', fields.ou), // OU
    rdn('2.5.4.3', fields.cn) // CN
  );
}

// RFC 7292 Appendix B PKCS#12 Key Derivation (for PKCS#12 MacData HMAC-SHA256)
async function pkcs12DeriveMacKeySha256(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  // v = 64 bytes (512 bits), u = 32 bytes (256 bits) for SHA-256
  const v = 64;
  const u = 32;
  const D = new Uint8Array(v).fill(3); // ID = 3 for MAC key

  const Slen = v * Math.ceil(salt.length / v);
  const S = new Uint8Array(Slen);
  for (let i = 0; i < Slen; i++) {
    S[i] = salt[i % salt.length];
  }

  let P: Uint8Array;
  if (password.length > 0) {
    const bmp = concatBytes(encodeBmpStringBytes(password), new Uint8Array([0, 0]));
    const Plen = v * Math.ceil(bmp.length / v);
    P = new Uint8Array(Plen);
    for (let i = 0; i < Plen; i++) {
      P[i] = bmp[i % bmp.length];
    }
  } else {
    P = new Uint8Array(0);
  }

  const I = concatBytes(S, P);
  let A = await sha256(concatBytes(D, I));
  for (let iter = 1; iter < iterations; iter++) {
    A = await sha256(A);
  }
  return A.subarray(0, u);
}

async function buildPkcs12Bundle(
  pkcs8Der: Uint8Array,
  certDer: Uint8Array,
  spkiDer: Uint8Array,
  alias: string,
  password: string
): Promise<Uint8Array> {
  const pbkdf2Salt = crypto.getRandomValues(new Uint8Array(16));
  const aesIv = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 2048;

  const pwKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(password)),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(pbkdf2Salt),
      iterations,
      hash: 'SHA-256',
    },
    pwKey,
    { name: 'AES-CBC', length: 256 },
    false,
    ['encrypt']
  );

  const encryptedPkcs8 = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-CBC', iv: toArrayBuffer(aesIv) },
      aesKey,
      toArrayBuffer(pkcs8Der)
    )
  );

  // PBES2-params (1.2.840.113549.1.5.13) -> PBKDF2-HMAC-SHA256 + AES-256-CBC
  const prfHmacSha256 = derSeq(derOid('1.2.840.113549.2.9'), derNull());
  const pbkdf2Params = derSeq(
    derOctetString(pbkdf2Salt),
    derIntSmall(iterations),
    prfHmacSha256
  );
  const keyDerivationFunc = derSeq(derOid('1.2.840.113549.1.5.12'), pbkdf2Params);
  const encryptionScheme = derSeq(
    derOid('2.16.840.1.101.3.4.1.42'), // aes256-CBC
    derOctetString(aesIv)
  );
  const pbes2AlgId = derSeq(
    derOid('1.2.840.113549.1.5.13'),
    derSeq(keyDerivationFunc, encryptionScheme)
  );

  const encryptedPrivateKeyInfo = derSeq(
    pbes2AlgId,
    derOctetString(encryptedPkcs8)
  );

  const localKeyIdVal = await sha1(spkiDer);
  const bagAttrs = derSet(
    derSeq(derOid('1.2.840.113549.1.9.20'), derSet(derBmpString(alias))), // friendlyName
    derSeq(derOid('1.2.840.113549.1.9.21'), derSet(derOctetString(localKeyIdVal))) // localKeyId
  );

  // SafeBag 1: pkcs8ShroudedKeyBag (1.2.840.113549.1.12.10.1.2)
  const keySafeBag = derSeq(
    derOid('1.2.840.113549.1.12.10.1.2'),
    derTlv(0xa0, encryptedPrivateKeyInfo),
    bagAttrs
  );

  // SafeBag 2: certBag (1.2.840.113549.1.12.10.1.3) -> x509Certificate (1.2.840.113549.1.9.22.1)
  const certBagValue = derSeq(
    derOid('1.2.840.113549.1.9.22.1'),
    derTlv(0xa0, derOctetString(certDer))
  );
  const certSafeBag = derSeq(
    derOid('1.2.840.113549.1.12.10.1.3'),
    derTlv(0xa0, certBagValue),
    bagAttrs
  );

  const safeContents = derSeq(keySafeBag, certSafeBag);
  const dataContentInfo = derSeq(
    derOid('1.2.840.113549.1.7.1'), // pkcs7-data
    derTlv(0xa0, derOctetString(safeContents))
  );

  const authSafeBytes = derSeq(dataContentInfo);
  const authSafeContentInfo = derSeq(
    derOid('1.2.840.113549.1.7.1'),
    derTlv(0xa0, derOctetString(authSafeBytes))
  );

  // Compute PKCS#12 MacData (HMAC-SHA256)
  const macSalt = crypto.getRandomValues(new Uint8Array(8));
  const macKeyBytes = await pkcs12DeriveMacKeySha256(password, macSalt, iterations);
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(macKeyBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const macDigest = new Uint8Array(
    await crypto.subtle.sign('HMAC', hmacKey, toArrayBuffer(authSafeBytes))
  );

  const digestInfo = derSeq(
    derSeq(derOid('2.16.840.1.101.3.4.2.1'), derNull()), // sha-256
    derOctetString(macDigest)
  );
  const macData = derSeq(
    digestInfo,
    derOctetString(macSalt),
    derIntSmall(iterations)
  );

  // PFX ::= SEQUENCE { version INTEGER {v3(3)}, authSafe ContentInfo, macData MacData }
  return derSeq(derIntSmall(3), authSafeContentInfo, macData);
}

export async function generateBrowserKeystore(
  keystoreInfo: ApkProjectConfig['keystoreInfo'],
  packageId: string
): Promise<GeneratedKeystore> {
  const alias =
    (keystoreInfo.alias || 'aedkacrut-key')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 32) || 'aedkacrut-key';
  const storePassword = (keystoreInfo.storePassword || '').trim();
  if (storePassword.length < 6) {
    throw new Error(
      'Kata sandi Keystore minimal 6 karakter sesuai standar Android.'
    );
  }

  const rawCn = (keystoreInfo.commonName || '').trim();
  const rawOu = (keystoreInfo.organizationalUnit || '').trim();
  const rawOrg = (keystoreInfo.organization || '').trim();
  const rawLocality = (keystoreInfo.locality || '').trim();
  const rawState = (keystoreInfo.state || '').trim();

  const normalizedCn =
    !rawCn || rawCn === 'aedkacrut' ? 'Aedkacrut' : rawCn;
  const normalizedOu = !rawOu ? 'Aed Studio Apk' : rawOu;
  const normalizedOrg =
    !rawOrg || rawOrg === 'aedkacrut' || rawOrg === 'AEDKACRUT'
      ? 'Aedkacrut'
      : rawOrg;
  const normalizedLocality =
    !rawLocality || /^jakarta$/i.test(rawLocality) || /dki\s*jakarta/i.test(rawLocality)
      ? 'Malangbong'
      : rawLocality;
  const normalizedState =
    !rawState ||
    /dki\s*jakarta/i.test(rawState) ||
    /^jakarta$/i.test(rawState) ||
    /^malangbong$/i.test(rawState)
      ? 'Garut'
      : rawState;

  const cn = sanitizeDnField(normalizedCn, 'Aedkacrut');
  const ou = sanitizeDnField(normalizedOu, 'Aed Studio Apk');
  const o = sanitizeDnField(normalizedOrg, 'Aedkacrut');
  const l = sanitizeDnField(normalizedLocality, 'Malangbong');
  const st = sanitizeDnField(normalizedState, 'Garut');
  const c =
    sanitizeDnField(keystoreInfo.country, 'ID').toUpperCase().slice(0, 2) ||
    'ID';
  const validityDays = Math.min(
    Math.max(Number(keystoreInfo.validityYears || 25) * 365, 9125),
    18250
  );

  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );

  const pkcs8Der = new Uint8Array(
    await crypto.subtle.exportKey('pkcs8', keyPair.privateKey)
  );
  const spkiDer = new Uint8Array(
    await crypto.subtle.exportKey('spki', keyPair.publicKey)
  );

  const rawSerial = crypto.getRandomValues(new Uint8Array(16));
  rawSerial[0] = (rawSerial[0] & 0x7f) | 0x01; // positive non-zero
  const serialDer = derIntPositiveBytes(rawSerial);

  const sigAlgSha256Rsa = derSeq(
    derOid('1.2.840.113549.1.1.11'), // sha256WithRSAEncryption
    derNull()
  );

  const issuerDer = buildX509Name({ cn, ou, o, l, st, c });
  const now = new Date();
  const notBefore = new Date(now.getTime() - 60000);
  const notAfter = new Date(now.getTime() + validityDays * 86400 * 1000);
  const validityDer = derSeq(derTime(notBefore), derTime(notAfter));

  // BasicConstraints CA:FALSE extension
  const basicConstraintsExt = derSeq(
    derOid('2.5.29.19'),
    derOctetString(derSeq())
  );
  const extensionsDer = derTlv(0xa3, derSeq(basicConstraintsExt));

  const tbsCertificate = derSeq(
    derTlv(0xa0, derIntSmall(2)), // version v3 (2)
    serialDer,
    sigAlgSha256Rsa,
    issuerDer,
    validityDer,
    issuerDer,
    spkiDer,
    extensionsDer
  );

  const certSig = new Uint8Array(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      keyPair.privateKey,
      toArrayBuffer(tbsCertificate)
    )
  );

  const certDer = derSeq(
    tbsCertificate,
    sigAlgSha256Rsa,
    derBitString(certSig)
  );

  const p12Der = await buildPkcs12Bundle(
    pkcs8Der,
    certDer,
    spkiDer,
    alias,
    storePassword
  );

  const sha256Hex = toColonHex(await sha256(certDer));
  const sha1Hex = toColonHex(await sha1(certDer));

  const assetLinksJson = JSON.stringify(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageId || 'com.aedkacrut.app',
          sha256_cert_fingerprints: [sha256Hex],
        },
      },
    ],
    null,
    2
  );

  return {
    alias,
    fileName: `${alias}.p12`,
    format: 'PKCS#12 (RSA-2048 · X.509v3)',
    base64P12: uint8ToBase64(p12Der),
    byteSize: p12Der.byteLength,
    sha256Fingerprint: sha256Hex,
    sha1Fingerprint: sha1Hex,
    subjectDn: `CN=${cn}, OU=${ou}, O=${o}, L=${l}, ST=${st}, C=${c}`,
    createdAt: now.toISOString(),
    expiresAt: notAfter.toISOString(),
    validityYears: Math.round(validityDays / 365),
    storePassword,
    assetLinksJson,
    privateKeyPkcs8Base64: uint8ToBase64(pkcs8Der),
    certDerBase64: uint8ToBase64(certDer),
    spkiDerBase64: uint8ToBase64(spkiDer),
    issuerDerBase64: uint8ToBase64(issuerDer),
    serialDerBase64: uint8ToBase64(serialDer),
  };
}

// ============================================================================
// ANDROID BINARY XML (AXML) MANIFEST ENCODER
// ============================================================================

interface AxmlAttr {
  nsIdx: number;
  name: string;
  resId: number;
  valType: number;
  val: string | number;
}

class ClientAxmlBuilder {
  private strings: string[] = [];
  private strIndex = new Map<string, number>();
  private resIds: number[] = [];

  private addString(s: string): number {
    const existing = this.strIndex.get(s);
    if (existing !== undefined) return existing;
    const idx = this.strings.length;
    this.strings.push(s);
    this.strIndex.set(s, idx);
    return idx;
  }

  buildManifest(cfg: ApkProjectConfig): Uint8Array {
    const pkg = cfg.packageId || 'com.aedkacrut.app';
    const appName = cfg.appName || 'AedKacrut';
    const verCode = Math.max(1, Math.floor(Number(cfg.versionCode || 1)));
    const verName = String(cfg.versionName || '1.0.0');
    const minSdk = Number(cfg.minSdk || 24);
    const targetSdk = Number(cfg.targetSdk || 37);
    const androidRelNum = Math.max(14, targetSdk - 20);
    const androidRelStr = String(androidRelNum);
    const cleartext = Boolean(cfg.allowCleartextHttp);
    const orientationVal =
      cfg.orientation === 'portrait'
        ? 1
        : cfg.orientation === 'landscape'
          ? 0
          : -1;

    const needStorageAndDownloads =
      Boolean(cfg.enableUniversalDownloader ?? true) ||
      Boolean(cfg.permissions.storageMedia);

    const perms: Array<{ name: string; maxSdk?: number }> = [
      { name: 'android.permission.INTERNET' },
      { name: 'android.permission.ACCESS_NETWORK_STATE' },
    ];
    if (cfg.permissions.camera || cfg.enableFileUploadCamera) {
      perms.push({ name: 'android.permission.CAMERA' });
    }
    if (cfg.permissions.microphone) {
      perms.push({ name: 'android.permission.RECORD_AUDIO' });
      perms.push({ name: 'android.permission.MODIFY_AUDIO_SETTINGS' });
    }
    if (cfg.permissions.geolocation) {
      perms.push({ name: 'android.permission.ACCESS_FINE_LOCATION' });
      perms.push({ name: 'android.permission.ACCESS_COARSE_LOCATION' });
    }
    if (cfg.permissions.notifications || needStorageAndDownloads) {
      perms.push({ name: 'android.permission.POST_NOTIFICATIONS' });
    }
    if (needStorageAndDownloads) {
      perms.push({ name: 'android.permission.WRITE_EXTERNAL_STORAGE', maxSdk: 29 });
      perms.push({ name: 'android.permission.READ_EXTERNAL_STORAGE', maxSdk: 32 });
      perms.push({ name: 'android.permission.READ_MEDIA_IMAGES' });
      perms.push({ name: 'android.permission.READ_MEDIA_VIDEO' });
      perms.push({ name: 'android.permission.READ_MEDIA_AUDIO' });
    }
    if (cfg.permissions.biometric) {
      perms.push({ name: 'android.permission.USE_BIOMETRIC' });
    }
    if (cfg.permissions.vibrate) {
      perms.push({ name: 'android.permission.VIBRATE' });
    }
    if (cfg.permissions.bluetoothPrint) {
      perms.push({ name: 'android.permission.BLUETOOTH', maxSdk: 30 });
      perms.push({ name: 'android.permission.BLUETOOTH_CONNECT' });
      perms.push({ name: 'android.permission.BLUETOOTH_SCAN' });
    }
    if (cfg.adsConfig?.enableAds) {
      perms.push({ name: 'com.google.android.gms.permission.AD_ID' });
    }

    const attrDefs: Array<[string, number]> = [
      ['theme', 0x01010000],
      ['label', 0x01010001],
      ['icon', 0x01010002],
      ['name', 0x01010003],
      ['exported', 0x01010010],
      ['screenOrientation', 0x0101001e],
      ['configChanges', 0x0101001f],
      ['value', 0x01010024],
      ['scheme', 0x01010027],
      ['host', 0x01010028],
      ['minSdkVersion', 0x0101020c],
      ['versionCode', 0x0101021b],
      ['versionName', 0x0101021c],
      ['targetSdkVersion', 0x01010270],
      ['maxSdkVersion', 0x01010271],
      ['allowBackup', 0x01010280],
      ['hardwareAccelerated', 0x010102d3],
      ['supportsRtl', 0x010103af],
      ['usesCleartextTraffic', 0x010104ec],
      ['autoVerify', 0x010104ee],
      ['roundIcon', 0x0101052c],
      ['compileSdkVersion', 0x01010572],
      ['compileSdkVersionCodename', 0x01010573],
      ['requestLegacyExternalStorage', 0x01010603],
    ];
    for (const [aName, rId] of attrDefs) {
      this.addString(aName);
      this.resIds.push(rId);
    }

    const nsPrefix = this.addString('android');
    const nsUri = this.addString(ANDROID_NS);

    const chunks: Uint8Array[] = [];
    chunks.push(this.encodeNamespace(0x0100, nsPrefix, nsUri, 2));

    chunks.push(
      this.encodeStartElement(
        'manifest',
        [
          { nsIdx: nsUri, name: 'versionCode', resId: 0x0101021b, valType: TYPE_INT_DEC, val: verCode },
          { nsIdx: nsUri, name: 'versionName', resId: 0x0101021c, valType: TYPE_STRING, val: verName },
          { nsIdx: nsUri, name: 'compileSdkVersion', resId: 0x01010572, valType: TYPE_INT_DEC, val: targetSdk },
          { nsIdx: nsUri, name: 'compileSdkVersionCodename', resId: 0x01010573, valType: TYPE_STRING, val: androidRelStr },
          { nsIdx: -1, name: 'package', resId: 0xffffffff, valType: TYPE_STRING, val: pkg },
          { nsIdx: -1, name: 'platformBuildVersionCode', resId: 0xffffffff, valType: TYPE_INT_DEC, val: targetSdk },
          { nsIdx: -1, name: 'platformBuildVersionName', resId: 0xffffffff, valType: TYPE_INT_DEC, val: androidRelNum },
        ],
        2
      )
    );

    chunks.push(
      this.encodeStartElement(
        'uses-sdk',
        [
          { nsIdx: nsUri, name: 'minSdkVersion', resId: 0x0101020c, valType: TYPE_INT_DEC, val: minSdk },
          { nsIdx: nsUri, name: 'targetSdkVersion', resId: 0x01010270, valType: TYPE_INT_DEC, val: targetSdk },
        ],
        5
      ),
      this.encodeEndElement('uses-sdk', 5)
    );

    for (const perm of perms) {
      const permAttrs: AxmlAttr[] = [
        { nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: perm.name },
      ];
      if (perm.maxSdk !== undefined) {
        permAttrs.push({
          nsIdx: nsUri,
          name: 'maxSdkVersion',
          resId: 0x01010271,
          valType: TYPE_INT_DEC,
          val: perm.maxSdk,
        });
      }
      chunks.push(
        this.encodeStartElement('uses-permission', permAttrs, 6),
        this.encodeEndElement('uses-permission', 6)
      );
    }

    // <queries> block (mirrors GitHub Actions AndroidManifest.xml parity)
    chunks.push(
      this.encodeStartElement('queries', [], 8),
      this.encodeStartElement('intent', [], 8),
      this.encodeStartElement(
        'action',
        [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'android.intent.action.VIEW' }],
        8
      ),
      this.encodeEndElement('action', 8),
      this.encodeStartElement(
        'data',
        [{ nsIdx: nsUri, name: 'scheme', resId: 0x01010027, valType: TYPE_STRING, val: 'https' }],
        8
      ),
      this.encodeEndElement('data', 8),
      this.encodeEndElement('intent', 8),
      this.encodeStartElement(
        'package',
        [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'com.whatsapp' }],
        9
      ),
      this.encodeEndElement('package', 9),
      this.encodeStartElement(
        'package',
        [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'com.whatsapp.w4b' }],
        9
      ),
      this.encodeEndElement('package', 9),
      this.encodeEndElement('queries', 8)
    );

    chunks.push(
      this.encodeStartElement(
        'application',
        [
          { nsIdx: nsUri, name: 'theme', resId: 0x01010000, valType: TYPE_REFERENCE, val: 0x01030241 },
          { nsIdx: nsUri, name: 'label', resId: 0x01010001, valType: TYPE_STRING, val: appName },
          { nsIdx: nsUri, name: 'icon', resId: 0x01010002, valType: TYPE_REFERENCE, val: 0x7f010000 },
          { nsIdx: nsUri, name: 'allowBackup', resId: 0x01010280, valType: TYPE_INT_BOOLEAN, val: -1 },
          { nsIdx: nsUri, name: 'hardwareAccelerated', resId: 0x010102d3, valType: TYPE_INT_BOOLEAN, val: -1 },
          { nsIdx: nsUri, name: 'supportsRtl', resId: 0x010103af, valType: TYPE_INT_BOOLEAN, val: -1 },
          { nsIdx: nsUri, name: 'usesCleartextTraffic', resId: 0x010104ec, valType: TYPE_INT_BOOLEAN, val: cleartext ? -1 : 0 },
          { nsIdx: nsUri, name: 'roundIcon', resId: 0x0101052c, valType: TYPE_REFERENCE, val: 0x7f010001 },
          {
            nsIdx: nsUri,
            name: 'requestLegacyExternalStorage',
            resId: 0x01010603,
            valType: TYPE_INT_BOOLEAN,
            val: needStorageAndDownloads ? -1 : 0,
          },
        ],
        10
      )
    );

    if (cfg.adsConfig?.enableAds && cfg.adsConfig.adNetwork === 'admob') {
      const admobAppId =
        (cfg.adsConfig.admobAppId || '').trim() ||
        'ca-app-pub-3940256099942544~3347511713';
      chunks.push(
        this.encodeStartElement(
          'meta-data',
          [
            {
              nsIdx: nsUri,
              name: 'name',
              resId: 0x01010003,
              valType: TYPE_STRING,
              val: 'com.google.android.gms.ads.APPLICATION_ID',
            },
            {
              nsIdx: nsUri,
              name: 'value',
              resId: 0x01010024,
              valType: TYPE_STRING,
              val: admobAppId,
            },
          ],
          12
        ),
        this.encodeEndElement('meta-data', 12)
      );
    }

    chunks.push(
      this.encodeStartElement(
        'activity',
        [
          { nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'com.aedstudio.runtime.MainActivity' },
          { nsIdx: nsUri, name: 'exported', resId: 0x01010010, valType: TYPE_INT_BOOLEAN, val: -1 },
          { nsIdx: nsUri, name: 'screenOrientation', resId: 0x0101001e, valType: TYPE_INT_DEC, val: orientationVal },
          { nsIdx: nsUri, name: 'configChanges', resId: 0x0101001f, valType: TYPE_INT_HEX, val: 0x000006a0 },
        ],
        15
      )
    );

    let hostForAppLinks = '';
    if (cfg.sourceMode === 'url') {
      try {
        const parsed = new URL(cfg.targetUrl);
        if (parsed.protocol === 'https:' && parsed.hostname) {
          hostForAppLinks = parsed.hostname;
        }
      } catch {
        hostForAppLinks = '';
      }
    }

    chunks.push(
      this.encodeStartElement('intent-filter', [], 18),
      this.encodeStartElement(
        'action',
        [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'android.intent.action.MAIN' }],
        19
      ),
      this.encodeEndElement('action', 19),
      this.encodeStartElement(
        'category',
        [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'android.intent.category.LAUNCHER' }],
        20
      ),
      this.encodeEndElement('category', 20),
      this.encodeEndElement('intent-filter', 18)
    );

    if (hostForAppLinks) {
      chunks.push(
        this.encodeStartElement(
          'intent-filter',
          [{ nsIdx: nsUri, name: 'autoVerify', resId: 0x010104ee, valType: TYPE_INT_BOOLEAN, val: -1 }],
          21
        ),
        this.encodeStartElement(
          'action',
          [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'android.intent.action.VIEW' }],
          22
        ),
        this.encodeEndElement('action', 22),
        this.encodeStartElement(
          'category',
          [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'android.intent.category.DEFAULT' }],
          23
        ),
        this.encodeEndElement('category', 23),
        this.encodeStartElement(
          'category',
          [{ nsIdx: nsUri, name: 'name', resId: 0x01010003, valType: TYPE_STRING, val: 'android.intent.category.BROWSABLE' }],
          24
        ),
        this.encodeEndElement('category', 24),
        this.encodeStartElement(
          'data',
          [
            { nsIdx: nsUri, name: 'scheme', resId: 0x01010027, valType: TYPE_STRING, val: 'https' },
            { nsIdx: nsUri, name: 'host', resId: 0x01010028, valType: TYPE_STRING, val: hostForAppLinks },
          ],
          25
        ),
        this.encodeEndElement('data', 25),
        this.encodeEndElement('intent-filter', 21)
      );
    }

    chunks.push(
      this.encodeEndElement('activity', 15),
      this.encodeEndElement('application', 10),
      this.encodeEndElement('manifest', 2),
      this.encodeNamespace(0x0101, nsPrefix, nsUri, 2)
    );

    const body = concatBytes(...chunks);
    const stringPool = this.encodeStringPool();
    const resMap = this.encodeResourceMap();

    const totalSize = 8 + stringPool.length + resMap.length + body.length;
    const hdr = new Uint8Array(8);
    const dv = new DataView(hdr.buffer);
    dv.setUint16(0, 0x0003, true);
    dv.setUint16(2, 8, true);
    dv.setUint32(4, totalSize, true);

    return concatBytes(hdr, stringPool, resMap, body);
  }

  private encodeStringPool(): Uint8Array {
    const strCount = this.strings.length;
    const offsets = new Uint32Array(strCount);
    const encodedStrings: Uint8Array[] = [];
    let curOffset = 0;

    for (let i = 0; i < strCount; i++) {
      offsets[i] = curOffset;
      const s = this.strings[i];
      const u16 = encodeUtf16Le(s);
      const entry = new Uint8Array(2 + u16.length + 2);
      new DataView(entry.buffer).setUint16(0, s.length, true);
      entry.set(u16, 2);
      encodedStrings.push(entry);
      curOffset += entry.length;
    }

    const padLen = (4 - (curOffset % 4)) % 4;
    if (padLen > 0) {
      encodedStrings.push(new Uint8Array(padLen));
      curOffset += padLen;
    }

    const headerSize = 28;
    const stringsStart = headerSize + 4 * strCount;
    const chunkSize = stringsStart + curOffset;

    const hdr = new Uint8Array(headerSize + 4 * strCount);
    const dv = new DataView(hdr.buffer);
    dv.setUint16(0, 0x0001, true);
    dv.setUint16(2, headerSize, true);
    dv.setUint32(4, chunkSize, true);
    dv.setUint32(8, strCount, true);
    dv.setUint32(12, 0, true);
    dv.setUint32(16, 0, true);
    dv.setUint32(20, stringsStart, true);
    dv.setUint32(24, 0, true);

    for (let i = 0; i < strCount; i++) {
      dv.setUint32(28 + i * 4, offsets[i], true);
    }

    return concatBytes(hdr, ...encodedStrings);
  }

  private encodeResourceMap(): Uint8Array {
    const chunkSize = 8 + this.resIds.length * 4;
    const out = new Uint8Array(chunkSize);
    const dv = new DataView(out.buffer);
    dv.setUint16(0, 0x0180, true);
    dv.setUint16(2, 8, true);
    dv.setUint32(4, chunkSize, true);
    for (let i = 0; i < this.resIds.length; i++) {
      dv.setUint32(8 + i * 4, this.resIds[i] >>> 0, true);
    }
    return out;
  }

  private encodeNamespace(
    type: number,
    prefixIdx: number,
    uriIdx: number,
    line: number
  ): Uint8Array {
    const out = new Uint8Array(24);
    const dv = new DataView(out.buffer);
    dv.setUint16(0, type, true);
    dv.setUint16(2, 16, true);
    dv.setUint32(4, 24, true);
    dv.setUint32(8, line, true);
    dv.setUint32(12, 0xffffffff, true);
    dv.setUint32(16, prefixIdx >>> 0, true);
    dv.setUint32(20, uriIdx >>> 0, true);
    return out;
  }

  private encodeStartElement(
    tag: string,
    attrs: AxmlAttr[],
    line: number
  ): Uint8Array {
    const nameIdx = this.addString(tag);
    const sorted = [...attrs].sort((a, b) => (a.resId >>> 0) - (b.resId >>> 0));
    const chunkSize = 36 + sorted.length * 20;
    const out = new Uint8Array(chunkSize);
    const dv = new DataView(out.buffer);

    dv.setUint16(0, 0x0102, true);
    dv.setUint16(2, 16, true);
    dv.setUint32(4, chunkSize, true);
    dv.setUint32(8, line, true);
    dv.setUint32(12, 0xffffffff, true);

    dv.setUint32(16, 0xffffffff, true);
    dv.setUint32(20, nameIdx >>> 0, true);
    dv.setUint16(24, 20, true);
    dv.setUint16(26, 20, true);
    dv.setUint16(28, sorted.length, true);
    dv.setUint16(30, 0, true);
    dv.setUint16(32, 0, true);
    dv.setUint16(34, 0, true);

    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const base = 36 + i * 20;
      const aNameIdx = this.addString(a.name);
      const nsU32 = a.nsIdx < 0 ? 0xffffffff : a.nsIdx >>> 0;
      let rawVal = 0xffffffff;
      let dataU32 = 0;

      if (a.valType === TYPE_STRING) {
        const sIdx = this.addString(String(a.val));
        rawVal = sIdx >>> 0;
        dataU32 = sIdx >>> 0;
      } else {
        rawVal = 0xffffffff;
        dataU32 = Number(a.val) >>> 0;
      }

      dv.setUint32(base, nsU32, true);
      dv.setUint32(base + 4, aNameIdx >>> 0, true);
      dv.setUint32(base + 8, rawVal, true);
      dv.setUint16(base + 12, 8, true);
      dv.setUint8(base + 14, 0);
      dv.setUint8(base + 15, a.valType);
      dv.setUint32(base + 16, dataU32, true);
    }

    return out;
  }

  private encodeEndElement(tag: string, line: number): Uint8Array {
    const nameIdx = this.addString(tag);
    const out = new Uint8Array(24);
    const dv = new DataView(out.buffer);
    dv.setUint16(0, 0x0103, true);
    dv.setUint16(2, 16, true);
    dv.setUint32(4, 24, true);
    dv.setUint32(8, line, true);
    dv.setUint32(12, 0xffffffff, true);
    dv.setUint32(16, 0xffffffff, true);
    dv.setUint32(20, nameIdx >>> 0, true);
    return out;
  }
}

function patchResourcesArsc(packageId: string): Uint8Array {
  const raw = base64ToUint8(RESOURCES_ARSC_TEMPLATE_BASE64);
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  let pos = 12;
  let found = false;

  while (pos + 8 <= raw.length) {
    const cType = dv.getUint16(pos, true);
    const cSize = dv.getUint32(pos + 4, true);
    if (cType === 0x0200) {
      const nameOffset = pos + 12;
      const encoded = encodeUtf16Le(packageId.slice(0, 127));
      raw.fill(0, nameOffset, nameOffset + 256);
      raw.set(encoded, nameOffset);
      found = true;
      break;
    }
    if (cSize <= 0) break;
    pos += cSize;
  }

  if (!found) {
    throw new Error('Template resources.arsc tidak valid.');
  }
  return raw;
}

// ============================================================================
// ZIPALIGN 4 WRITER + RAW DEFLATE COMPRESSION
// ============================================================================

async function deflateRawIfSupported(data: Uint8Array): Promise<{
  bytes: Uint8Array;
  method: number;
}> {
  if (typeof CompressionStream !== 'undefined' && data.length > 0) {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      const writePromise = writer
        .write(new Uint8Array(toArrayBuffer(data)))
        .then(() => writer.close());
      const [compressedBuf] = await Promise.all([
        new Response(cs.readable).arrayBuffer(),
        writePromise,
      ]);
      const compBytes = new Uint8Array(compressedBuf);
      if (compBytes.length < data.length) {
        return { bytes: compBytes, method: 8 };
      }
    } catch {
      // Fallback to STORED (method 0) cleanly if deflate-raw is unsupported
    }
  }
  return { bytes: data, method: 0 };
}

class ClientAlignedZipWriter {
  private bodyChunks: Uint8Array[] = [];
  private bodyLength = 0;
  private cdChunks: Uint8Array[] = [];

  async addEntry(name: string, data: Uint8Array, compress: boolean) {
    const nameBytes = new TextEncoder().encode(name);
    const crc = crc32(data);
    const uncompSize = data.length;

    let compData = data;
    let method = 0;
    if (compress) {
      const res = await deflateRawIfSupported(data);
      compData = res.bytes;
      method = res.method;
    }

    const compSize = compData.length;
    const lfhOffset = this.bodyLength;

    let extraLen = 0;
    if (method === 0) {
      const dataStart = lfhOffset + 30 + nameBytes.length;
      const rem = dataStart % 4;
      if (rem !== 0) {
        extraLen = (4 - rem) % 4;
      }
    }
    const extra = new Uint8Array(extraLen);

    const lfh = new Uint8Array(30);
    const lfhDv = new DataView(lfh.buffer);
    lfhDv.setUint32(0, 0x04034b50, true);
    lfhDv.setUint16(4, 20, true);
    lfhDv.setUint16(6, 0x0800, true);
    lfhDv.setUint16(8, method, true);
    lfhDv.setUint16(10, 0, true);
    lfhDv.setUint16(12, 0x0021, true);
    lfhDv.setUint32(14, crc, true);
    lfhDv.setUint32(18, compSize, true);
    lfhDv.setUint32(22, uncompSize, true);
    lfhDv.setUint16(26, nameBytes.length, true);
    lfhDv.setUint16(28, extraLen, true);

    const entryChunk = concatBytes(lfh, nameBytes, extra, compData);
    this.bodyChunks.push(entryChunk);
    this.bodyLength += entryChunk.length;

    const cd = new Uint8Array(46 + nameBytes.length);
    const cdDv = new DataView(cd.buffer);
    cdDv.setUint32(0, 0x02014b50, true);
    cdDv.setUint16(4, 20, true);
    cdDv.setUint16(6, 20, true);
    cdDv.setUint16(8, 0x0800, true);
    cdDv.setUint16(10, method, true);
    cdDv.setUint16(12, 0, true);
    cdDv.setUint16(14, 0x0021, true);
    cdDv.setUint32(16, crc, true);
    cdDv.setUint32(20, compSize, true);
    cdDv.setUint32(24, uncompSize, true);
    cdDv.setUint16(28, nameBytes.length, true);
    cdDv.setUint16(30, 0, true);
    cdDv.setUint16(32, 0, true);
    cdDv.setUint16(34, 0, true);
    cdDv.setUint16(36, 0, true);
    cdDv.setUint32(38, 0, true);
    cdDv.setUint32(42, lfhOffset, true);
    cd.set(nameBytes, 46);
    this.cdChunks.push(cd);
  }

  finishUnsigned(): {
    beforeCd: Uint8Array;
    cdBytes: Uint8Array;
    eocdBytes: Uint8Array;
  } {
    const beforeCd = concatBytes(...this.bodyChunks);
    const cdBytes = concatBytes(...this.cdChunks);
    const eocd = new Uint8Array(22);
    const dv = new DataView(eocd.buffer);
    dv.setUint32(0, 0x06054b50, true);
    dv.setUint16(4, 0, true);
    dv.setUint16(6, 0, true);
    dv.setUint16(8, this.cdChunks.length, true);
    dv.setUint16(10, this.cdChunks.length, true);
    dv.setUint32(12, cdBytes.length, true);
    dv.setUint32(16, beforeCd.length, true);
    dv.setUint16(20, 0, true);

    return { beforeCd, cdBytes, eocdBytes: eocd };
  }
}

// ============================================================================
// APK SIGNATURE SCHEME V1 (META-INF/AED.RSA) + V2 + V3 (APK SIG BLOCK 42)
// ============================================================================

async function buildV1SignatureFiles(
  entries: Array<{ path: string; data: Uint8Array }>,
  privateKey: CryptoKey,
  certDer: Uint8Array,
  issuerDer: Uint8Array,
  serialDer: Uint8Array
): Promise<Array<{ path: string; data: Uint8Array }>> {
  const mfLines = [
    'Manifest-Version: 1.0',
    'Created-By: Aed Studio Apk | AEDKACRUT',
    '',
  ];
  const sfBodyChunks: string[] = [];
  const enc = new TextEncoder();

  for (const entry of entries) {
    const b64Sha = uint8ToBase64(await sha256(entry.data));
    const section = `Name: ${entry.path}\r\nSHA-256-Digest: ${b64Sha}\r\n\r\n`;
    mfLines.push(`Name: ${entry.path}`);
    mfLines.push(`SHA-256-Digest: ${b64Sha}`);
    mfLines.push('');

    const sectionSha = uint8ToBase64(await sha256(enc.encode(section)));
    sfBodyChunks.push(`Name: ${entry.path}\r\nSHA-256-Digest: ${sectionSha}\r\n\r\n`);
  }

  const manifestMf = enc.encode(mfLines.join('\r\n'));
  const mfSha = uint8ToBase64(await sha256(manifestMf));

  const sfHeader =
    'Signature-Version: 1.0\r\n' +
    'Created-By: Aed Studio Apk | AEDKACRUT\r\n' +
    `SHA-256-Digest-Manifest: ${mfSha}\r\n` +
    'X-Android-APK-Signed: 2, 3\r\n\r\n';
  const aedSf = enc.encode(sfHeader + sfBodyChunks.join(''));

  const sfSig = new Uint8Array(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      privateKey,
      toArrayBuffer(aedSf)
    )
  );

  // Build PKCS#7 / CMS SignedData (detached, -noattr) for META-INF/AED.RSA
  const sha256AlgId = derSeq(derOid('2.16.840.1.101.3.4.2.1'), derNull());
  const rsaEncAlgId = derSeq(derOid('1.2.840.113549.1.1.1'), derNull());

  const signerInfo = derSeq(
    derIntSmall(1), // version 1
    derSeq(issuerDer, serialDer), // IssuerAndSerialNumber
    sha256AlgId,
    rsaEncAlgId,
    derOctetString(sfSig)
  );

  const signedData = derSeq(
    derIntSmall(1), // version 1
    derSet(sha256AlgId), // digestAlgorithms
    derSeq(derOid('1.2.840.113549.1.7.1')), // encapContentInfo (pkcs7-data, detached)
    derTlv(0xa0, certDer), // [0] IMPLICIT CertificateSet
    derSet(signerInfo) // signerInfos
  );

  const aedRsa = derSeq(
    derOid('1.2.840.113549.1.7.2'), // pkcs7-signedData
    derTlv(0xa0, signedData)
  );

  return [
    { path: 'META-INF/MANIFEST.MF', data: manifestMf },
    { path: 'META-INF/AED.SF', data: aedSf },
    { path: 'META-INF/AED.RSA', data: aedRsa },
  ];
}

function lpBytes(b: Uint8Array): Uint8Array {
  const p = new Uint8Array(4);
  new DataView(p.buffer).setUint32(0, b.length, true);
  return concatBytes(p, b);
}

function u32Le(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, val >>> 0, true);
  return b;
}

function u64Le(val: number): Uint8Array {
  const b = new Uint8Array(8);
  const dv = new DataView(b.buffer);
  dv.setUint32(0, val >>> 0, true);
  dv.setUint32(4, Math.floor(val / 0x100000000) >>> 0, true);
  return b;
}

async function computeApkChunkMerkleRoot(
  sections: Uint8Array[]
): Promise<Uint8Array> {
  const CHUNK_SIZE = 1024 * 1024;
  const chunkHashes: Uint8Array[] = [];

  for (const sec of sections) {
    let offset = 0;
    while (offset < sec.length) {
      const piece = sec.subarray(offset, Math.min(sec.length, offset + CHUNK_SIZE));
      const chunkInput = new Uint8Array(5 + piece.length);
      chunkInput[0] = 0xa5;
      new DataView(chunkInput.buffer).setUint32(1, piece.length, true);
      chunkInput.set(piece, 5);
      chunkHashes.push(await sha256(chunkInput));
      offset += CHUNK_SIZE;
    }
  }

  const masterInput = new Uint8Array(5 + chunkHashes.length * 32);
  masterInput[0] = 0x5a;
  new DataView(masterInput.buffer).setUint32(1, chunkHashes.length, true);
  for (let i = 0; i < chunkHashes.length; i++) {
    masterInput.set(chunkHashes[i], 5 + i * 32);
  }
  return await sha256(masterInput);
}

async function signApkV2AndV3(
  beforeCd: Uint8Array,
  cdBytes: Uint8Array,
  eocdBytes: Uint8Array,
  privateKey: CryptoKey,
  certDer: Uint8Array,
  spkiDer: Uint8Array,
  minSdkVersion: number
): Promise<Uint8Array> {
  const eocdForDigest = new Uint8Array(eocdBytes);
  new DataView(eocdForDigest.buffer).setUint32(16, beforeCd.length, true);

  const topDigest = await computeApkChunkMerkleRoot([
    beforeCd,
    cdBytes,
    eocdForDigest,
  ]);

  const SIG_ALG = 0x0103; // RSASSA-PKCS1-v1_5 with SHA2-256
  const digestEntry = lpBytes(concatBytes(u32Le(SIG_ALG), lpBytes(topDigest)));
  const digestsSeq = lpBytes(digestEntry);
  const certsSeq = lpBytes(lpBytes(certDer));

  // 1. APK Signature Scheme v2 Block (ID 0x7109871a) + v3 Stripping Protection (0xbeeff00d -> 3)
  const v2StrippingProtectionAttr = lpBytes(
    concatBytes(u32Le(0xbeeff00d), u32Le(3))
  );
  const v2AdditionalAttrs = lpBytes(v2StrippingProtectionAttr);
  const v2SignedData = concatBytes(digestsSeq, certsSeq, v2AdditionalAttrs);

  const v2RawSig = new Uint8Array(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      privateKey,
      toArrayBuffer(v2SignedData)
    )
  );

  const v2SigEntry = lpBytes(concatBytes(u32Le(SIG_ALG), lpBytes(v2RawSig)));
  const v2SignaturesSeq = lpBytes(v2SigEntry);
  const v2Signer = lpBytes(
    concatBytes(lpBytes(v2SignedData), v2SignaturesSeq, lpBytes(spkiDer))
  );
  const v2SignersSeq = lpBytes(v2Signer);
  const v2Payload = concatBytes(u32Le(0x7109871a), v2SignersSeq);
  const v2Pair = concatBytes(u64Le(v2Payload.length), v2Payload);

  // 2. APK Signature Scheme v3 Block (ID 0xf05368c0) for Android 9.0+ (API 28 .. 0x7fffffff)
  const v3MinSdk = Math.max(28, Math.floor(Number(minSdkVersion || 24)));
  const v3MaxSdk = 0x7fffffff;
  const v3AdditionalAttrs = lpBytes(new Uint8Array(0));
  const v3SignedData = concatBytes(
    digestsSeq,
    certsSeq,
    u32Le(v3MinSdk),
    u32Le(v3MaxSdk),
    v3AdditionalAttrs
  );

  const v3RawSig = new Uint8Array(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      privateKey,
      toArrayBuffer(v3SignedData)
    )
  );

  const v3SigEntry = lpBytes(concatBytes(u32Le(SIG_ALG), lpBytes(v3RawSig)));
  const v3SignaturesSeq = lpBytes(v3SigEntry);
  const v3Signer = lpBytes(
    concatBytes(
      lpBytes(v3SignedData),
      u32Le(v3MinSdk),
      u32Le(v3MaxSdk),
      v3SignaturesSeq,
      lpBytes(spkiDer)
    )
  );
  const v3SignersSeq = lpBytes(v3Signer);
  const v3Payload = concatBytes(u32Le(0xf05368c0), v3SignersSeq);
  const v3Pair = concatBytes(u64Le(v3Payload.length), v3Payload);

  const pairChunks: Uint8Array[] = [v2Pair, v3Pair];
  const basePairsLen = v2Pair.length + v3Pair.length;
  const rem = (8 + basePairsLen + 24) % 4096;
  if (rem !== 0) {
    let needed = (4096 - rem) % 4096;
    if (needed < 12) needed += 4096;
    const padValLen = needed - 12;
    const padPayload = concatBytes(
      u32Le(0x42726577),
      new Uint8Array(padValLen)
    );
    pairChunks.push(concatBytes(u64Le(padPayload.length), padPayload));
  }

  const pairsBytes = concatBytes(...pairChunks);
  const sizeOfBlock = pairsBytes.length + 24;
  const magic = new TextEncoder().encode('APK Sig Block 42');
  const apkSigBlock = concatBytes(
    u64Le(sizeOfBlock),
    pairsBytes,
    u64Le(sizeOfBlock),
    magic
  );

  const finalEocd = new Uint8Array(eocdBytes);
  new DataView(finalEocd.buffer).setUint32(
    16,
    beforeCd.length + apkSigBlock.length,
    true
  );

  return concatBytes(beforeCd, apkSigBlock, cdBytes, finalEocd);
}

// ============================================================================
// PUBLIC DIRECT BROWSER APK COMPILER API
// ============================================================================

export interface ApkParitySummary {
  entryCount: number;
  aligned4Bytes: boolean;
  signatureSchemes: string[];
  hasQueriesBlock: boolean;
  hasAutoVerifyAppLink: boolean;
  hasSplashAsset: boolean;
  targetSdk: number;
  subjectDn: string;
  sha256Fingerprint: string;
}

export async function compileSignedApkInBrowser(params: {
  config: ApkProjectConfig;
  mipmaps: MipmapIconSet;
  splashBytes: Uint8Array | null;
  bundleFiles: LocalBundleFile[];
  keystore: GeneratedKeystore;
  offlineHtml?: string;
}): Promise<{
  apkBytes: Uint8Array;
  fileName: string;
  byteSize: number;
  usedKeystore: GeneratedKeystore;
  parity: ApkParitySummary;
}> {
  const { config, mipmaps, splashBytes, bundleFiles, offlineHtml } = params;
  let ks = params.keystore;

  // Ensure keystore has WebCrypto DER components & updated DN (CN=Aedkacrut, OU=Aed Studio Apk, O=Aedkacrut, L=Malangbong, ST=Garut, C=ID)
  const existingDn = ks.subjectDn || '';
  if (
    !ks.privateKeyPkcs8Base64 ||
    !ks.certDerBase64 ||
    !ks.spkiDerBase64 ||
    !ks.issuerDerBase64 ||
    !ks.serialDerBase64 ||
    /jakarta/i.test(existingDn) ||
    /ST=Malangbong/i.test(existingDn) ||
    existingDn.includes('CN=aedkacrut') ||
    existingDn.includes('O=aedkacrut')
  ) {
    ks = await generateBrowserKeystore(config.keystoreInfo, config.packageId);
  }

  const pkcs8Der = base64ToUint8(ks.privateKeyPkcs8Base64!);
  const certDer = base64ToUint8(ks.certDerBase64!);
  const spkiDer = base64ToUint8(ks.spkiDerBase64!);
  const issuerDer = base64ToUint8(ks.issuerDerBase64!);
  const serialDer = base64ToUint8(ks.serialDerBase64!);

  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    toArrayBuffer(pkcs8Der),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  let hasAutoVerifyAppLink = false;
  if (config.sourceMode === 'url') {
    try {
      const parsed = new URL(config.targetUrl);
      hasAutoVerifyAppLink = parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch {
      hasAutoVerifyAppLink = false;
    }
  }

  const manifestBytes = new ClientAxmlBuilder().buildManifest(config);
  const arscBytes = patchResourcesArsc(config.packageId);
  const dexBytes = base64ToUint8(CLASSES_DEX_BASE64);

  const universalDlEnabled = config.enableUniversalDownloader !== false;
  const runtimeCfg: Record<string, unknown> = {
    buildEngine: 'Aed Studio Apk Parity Engine (v1+v2+v3)',
    signatureSchemes: ['v1', 'v2', 'v3'],
  };
  for (const [k, v] of Object.entries(config)) {
    if (
      k !== 'iconCustomDataUrl' &&
      k !== 'splashCustomDataUrl' &&
      k !== 'generatedKeystore'
    ) {
      runtimeCfg[k] = v;
    }
  }
  runtimeCfg.enableUniversalDownloader = universalDlEnabled;
  if (universalDlEnabled) {
    // Required so window.AndroidBridge is always registered for blob:/data:/download links
    runtimeCfg.enableJsBridge = true;
  }
  runtimeCfg.injectedJs = buildEffectiveInjectedJs(
    config.injectedJs,
    universalDlEnabled
  );
  const enc = new TextEncoder();
  const aedConfigBytes = enc.encode(JSON.stringify(runtimeCfg));
  const defaultOffline = `<!doctype html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:sans-serif;text-align:center;padding:36px"><h2>${config.offlineTitle || 'Koneksi Terputus'}</h2><p>${config.offlineMessage || 'Periksa jaringan internet Anda.'}</p><small>Aed Studio Apk</small></body></html>`;
  const offlineHtmlBytes = enc.encode(offlineHtml || defaultOffline);

  const netSecXml = enc.encode(
    `<?xml version="1.0" encoding="utf-8"?>\n<network-security-config>\n    <base-config cleartextTrafficPermitted="${config.allowCleartextHttp ? 'true' : 'false'}">\n        <trust-anchors>\n            <certificates src="system" />\n        </trust-anchors>\n    </base-config>\n</network-security-config>\n`
  );
  const filePathsXml = enc.encode(
    `<?xml version="1.0" encoding="utf-8"?>\n<paths>\n    <external-path name="external_downloads" path="Download" />\n    <external-files-path name="app_downloads" path="Download" />\n    <external-files-path name="my_images" path="Pictures" />\n    <cache-path name="my_cache" path="." />\n</paths>\n`
  );

  const apkEntries: Array<{
    path: string;
    data: Uint8Array;
    compress: boolean;
  }> = [
    { path: 'AndroidManifest.xml', data: manifestBytes, compress: true },
    { path: 'resources.arsc', data: arscBytes, compress: false },
    { path: 'classes.dex', data: dexBytes, compress: false },
    { path: 'assets/aed_config.json', data: aedConfigBytes, compress: true },
    { path: 'assets/offline.html', data: offlineHtmlBytes, compress: true },
    { path: 'assets/icon_512.png', data: mipmaps.playstore512, compress: false },
    { path: 'res/xml/network_security_config.xml', data: netSecXml, compress: true },
    { path: 'res/xml/file_paths.xml', data: filePathsXml, compress: true },
  ];

  const hasSplashAsset = Boolean(splashBytes && splashBytes.length > 0);
  if (splashBytes && splashBytes.length > 0) {
    apkEntries.push(
      {
        path: 'assets/splash_image.png',
        data: splashBytes,
        compress: false,
      },
      {
        path: 'res/drawable-nodpi/splash_image.png',
        data: splashBytes,
        compress: false,
      }
    );
  }

  const densities: Array<[string, Uint8Array, Uint8Array]> = [
    ['mdpi', mipmaps.mdpi, mipmaps.mdpi],
    ['hdpi', mipmaps.hdpi, mipmaps.hdpi],
    ['xhdpi', mipmaps.xhdpi, mipmaps.xhdpi],
    ['xxhdpi', mipmaps.xxhdpi, mipmaps.xxhdpi],
    ['xxxhdpi', mipmaps.xxxhdpi, mipmaps.roundXxxhdpi],
  ];
  for (const [dName, sq, rd] of densities) {
    apkEntries.push({
      path: `res/mipmap-${dName}-v4/ic_launcher.png`,
      data: sq,
      compress: false,
    });
    apkEntries.push({
      path: `res/mipmap-${dName}-v4/ic_launcher_round.png`,
      data: rd,
      compress: false,
    });
  }

  if (config.sourceMode === 'bundle') {
    if (bundleFiles.length > 0) {
      for (const bf of bundleFiles) {
        const rel = bf.path.replace(/^\/+/, '');
        const rawBytes =
          typeof bf.content === 'string' ? enc.encode(bf.content) : bf.content;
        apkEntries.push({
          path: `assets/www/${rel}`,
          data: rawBytes,
          compress: true,
        });
      }
    } else {
      const defaultIdx = enc.encode(
        `<!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:32px"><h2>${config.appName || 'AedKacrut'}</h2><p>Aed Studio Apk | AEDKACRUT</p></body></html>`
      );
      apkEntries.push({
        path: 'assets/www/index.html',
        data: defaultIdx,
        compress: true,
      });
    }
  }

  const v1Files = await buildV1SignatureFiles(
    apkEntries.map((e) => ({ path: e.path, data: e.data })),
    privateKey,
    certDer,
    issuerDer,
    serialDer
  );

  const zw = new ClientAlignedZipWriter();
  for (const entry of apkEntries) {
    await zw.addEntry(entry.path, entry.data, entry.compress);
  }
  for (const v1 of v1Files) {
    await zw.addEntry(v1.path, v1.data, true);
  }

  const { beforeCd, cdBytes, eocdBytes } = zw.finishUnsigned();
  const signedApk = await signApkV2AndV3(
    beforeCd,
    cdBytes,
    eocdBytes,
    privateKey,
    certDer,
    spkiDer,
    config.minSdk
  );

  const slug =
    (config.appName || 'aedkacrut')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'aedkacrut';
  const ver = String(config.versionName || '1.0.0').replace(
    /[^a-zA-Z0-9._-]/g,
    ''
  );

  return {
    apkBytes: signedApk,
    fileName: `${slug}-v${ver}.apk`,
    byteSize: signedApk.byteLength,
    usedKeystore: ks,
    parity: {
      entryCount: apkEntries.length + v1Files.length,
      aligned4Bytes: true,
      signatureSchemes: ['v1', 'v2', 'v3'],
      hasQueriesBlock: true,
      hasAutoVerifyAppLink,
      hasSplashAsset,
      targetSdk: Number(config.targetSdk || 37),
      subjectDn: ks.subjectDn,
      sha256Fingerprint: ks.sha256Fingerprint,
    },
  };
}
