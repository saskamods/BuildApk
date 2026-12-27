#!/usr/bin/env python3
"""
Aed Studio Apk | AEDKACRUT — Direct Native Android APK Compiler & v1+v2+v3 Signer.
Requires ONLY standard Python 3 + /usr/bin/openssl + precompiled classes.dex & resources_template.arsc.
"""

import base64
import hashlib
import json
import os
import struct
import subprocess
import sys
import tempfile
import zlib

ENGINE_DIR = os.path.dirname(os.path.abspath(__file__))
CLASSES_DEX_PATH = os.path.join(ENGINE_DIR, "classes.dex")
RES_TEMPLATE_PATH = os.path.join(ENGINE_DIR, "resources_template.arsc")

ANDROID_NS = "http://schemas.android.com/apk/res/android"

# Android ResValue data types
TYPE_REFERENCE = 0x01
TYPE_STRING = 0x03
TYPE_INT_DEC = 0x10
TYPE_INT_HEX = 0x11
TYPE_INT_BOOLEAN = 0x12


class AxmlBuilder:
    """Encodes a valid Android Binary XML (AXML) document with sorted resource IDs."""

    def __init__(self):
        self.strings = []
        self.str_index = {}
        self.res_ids = []  # parallel to first N strings that represent android:* attr names

    def build_manifest(self, cfg: dict) -> bytes:
        pkg = cfg.get("packageId", "com.aedkacrut.app")
        app_name = cfg.get("appName", "AedKacrut")
        ver_code = int(cfg.get("versionCode", 1))
        ver_name = str(cfg.get("versionName", "1.0.0"))
        min_sdk = int(cfg.get("minSdk", 24))
        target_sdk = int(cfg.get("targetSdk", 37))
        android_rel_num = max(14, target_sdk - 20)
        android_rel_str = str(android_rel_num)
        cleartext = bool(cfg.get("allowCleartextHttp", False))
        orientation_str = cfg.get("orientation", "portrait")
        if orientation_str == "portrait":
            orientation_val = 1
        elif orientation_str == "landscape":
            orientation_val = 0
        else:
            orientation_val = -1  # unspecified

        perms_cfg = cfg.get("permissions", {})
        ads_cfg = cfg.get("adsConfig", {}) or {}
        need_storage_downloads = bool(cfg.get("enableUniversalDownloader", True)) or bool(
            perms_cfg.get("storageMedia")
        )

        perms: list[tuple[str, int | None]] = [
            ("android.permission.INTERNET", None),
            ("android.permission.ACCESS_NETWORK_STATE", None),
        ]
        if perms_cfg.get("camera") or cfg.get("enableFileUploadCamera", True):
            perms.append(("android.permission.CAMERA", None))
        if perms_cfg.get("microphone"):
            perms.append(("android.permission.RECORD_AUDIO", None))
            perms.append(("android.permission.MODIFY_AUDIO_SETTINGS", None))
        if perms_cfg.get("geolocation"):
            perms.append(("android.permission.ACCESS_FINE_LOCATION", None))
            perms.append(("android.permission.ACCESS_COARSE_LOCATION", None))
        if perms_cfg.get("notifications") or need_storage_downloads:
            perms.append(("android.permission.POST_NOTIFICATIONS", None))
        if need_storage_downloads:
            perms.append(("android.permission.WRITE_EXTERNAL_STORAGE", 29))
            perms.append(("android.permission.READ_EXTERNAL_STORAGE", 32))
            perms.append(("android.permission.READ_MEDIA_IMAGES", None))
            perms.append(("android.permission.READ_MEDIA_VIDEO", None))
            perms.append(("android.permission.READ_MEDIA_AUDIO", None))
        if perms_cfg.get("biometric"):
            perms.append(("android.permission.USE_BIOMETRIC", None))
        if perms_cfg.get("vibrate"):
            perms.append(("android.permission.VIBRATE", None))
        if perms_cfg.get("bluetoothPrint"):
            perms.append(("android.permission.BLUETOOTH", 30))
            perms.append(("android.permission.BLUETOOTH_CONNECT", None))
            perms.append(("android.permission.BLUETOOTH_SCAN", None))
        if ads_cfg.get("enableAds"):
            perms.append(("com.google.android.gms.permission.AD_ID", None))

        # 1. Register android:* attribute names WITH resource IDs FIRST (required by AXML ResXMLTree_resourceMap)
        attr_defs = [
            ("theme", 0x01010000),
            ("label", 0x01010001),
            ("icon", 0x01010002),
            ("name", 0x01010003),
            ("exported", 0x01010010),
            ("screenOrientation", 0x0101001E),
            ("configChanges", 0x0101001F),
            ("value", 0x01010024),
            ("scheme", 0x01010027),
            ("host", 0x01010028),
            ("minSdkVersion", 0x0101020C),
            ("versionCode", 0x0101021B),
            ("versionName", 0x0101021C),
            ("targetSdkVersion", 0x01010270),
            ("maxSdkVersion", 0x01010271),
            ("allowBackup", 0x01010280),
            ("hardwareAccelerated", 0x010102D3),
            ("supportsRtl", 0x010103AF),
            ("usesCleartextTraffic", 0x010104EC),
            ("autoVerify", 0x010104EE),
            ("roundIcon", 0x0101052C),
            ("compileSdkVersion", 0x01010572),
            ("compileSdkVersionCodename", 0x01010573),
            ("requestLegacyExternalStorage", 0x01010603),
        ]
        for attr_name, res_id in attr_defs:
            self._add_string(attr_name)
            self.res_ids.append(res_id)

        # 2. Register remaining strings (namespaces, tag names, un-namespaced attrs, values)
        ns_prefix = self._add_string("android")
        ns_uri = self._add_string(ANDROID_NS)

        # Build XML tree nodes
        chunks = bytearray()
        chunks += self._start_namespace(ns_prefix, ns_uri, 2)

        # <manifest>
        manifest_attrs = [
            (ns_uri, "versionCode", 0x0101021B, TYPE_INT_DEC, ver_code),
            (ns_uri, "versionName", 0x0101021C, TYPE_STRING, ver_name),
            (ns_uri, "compileSdkVersion", 0x01010572, TYPE_INT_DEC, target_sdk),
            (ns_uri, "compileSdkVersionCodename", 0x01010573, TYPE_STRING, android_rel_str),
            (-1, "package", 0xFFFFFFFF, TYPE_STRING, pkg),
            (-1, "platformBuildVersionCode", 0xFFFFFFFF, TYPE_INT_DEC, target_sdk),
            (-1, "platformBuildVersionName", 0xFFFFFFFF, TYPE_INT_DEC, android_rel_num),
        ]
        chunks += self._start_element("manifest", manifest_attrs, 2)

        # <uses-sdk>
        sdk_attrs = [
            (ns_uri, "minSdkVersion", 0x0101020C, TYPE_INT_DEC, min_sdk),
            (ns_uri, "targetSdkVersion", 0x01010270, TYPE_INT_DEC, target_sdk),
        ]
        chunks += self._start_element("uses-sdk", sdk_attrs, 5)
        chunks += self._end_element("uses-sdk", 5)

        # <uses-permission>
        for perm_name, max_sdk in perms:
            p_attrs = [
                (ns_uri, "name", 0x01010003, TYPE_STRING, perm_name),
            ]
            if max_sdk is not None:
                p_attrs.append((ns_uri, "maxSdkVersion", 0x01010271, TYPE_INT_DEC, max_sdk))
            chunks += self._start_element("uses-permission", p_attrs, 6)
            chunks += self._end_element("uses-permission", 6)

        # <queries> block (mirrors GitHub Actions AndroidManifest.xml parity)
        chunks += self._start_element("queries", [], 8)
        chunks += self._start_element("intent", [], 8)
        chunks += self._start_element(
            "action",
            [(ns_uri, "name", 0x01010003, TYPE_STRING, "android.intent.action.VIEW")],
            8,
        )
        chunks += self._end_element("action", 8)
        chunks += self._start_element(
            "data",
            [(ns_uri, "scheme", 0x01010027, TYPE_STRING, "https")],
            8,
        )
        chunks += self._end_element("data", 8)
        chunks += self._end_element("intent", 8)
        chunks += self._start_element(
            "package",
            [(ns_uri, "name", 0x01010003, TYPE_STRING, "com.whatsapp")],
            9,
        )
        chunks += self._end_element("package", 9)
        chunks += self._start_element(
            "package",
            [(ns_uri, "name", 0x01010003, TYPE_STRING, "com.whatsapp.w4b")],
            9,
        )
        chunks += self._end_element("package", 9)
        chunks += self._end_element("queries", 8)

        # <application> — sorted ascending by attr res_id!
        app_attrs = [
            (ns_uri, "theme", 0x01010000, TYPE_REFERENCE, 0x01030241),
            (ns_uri, "label", 0x01010001, TYPE_STRING, app_name),
            (ns_uri, "icon", 0x01010002, TYPE_REFERENCE, 0x7F010000),
            (ns_uri, "allowBackup", 0x01010280, TYPE_INT_BOOLEAN, -1),
            (ns_uri, "hardwareAccelerated", 0x010102D3, TYPE_INT_BOOLEAN, -1),
            (ns_uri, "supportsRtl", 0x010103AF, TYPE_INT_BOOLEAN, -1),
            (ns_uri, "usesCleartextTraffic", 0x010104EC, TYPE_INT_BOOLEAN, -1 if cleartext else 0),
            (ns_uri, "roundIcon", 0x0101052C, TYPE_REFERENCE, 0x7F010001),
            (
                ns_uri,
                "requestLegacyExternalStorage",
                0x01010603,
                TYPE_INT_BOOLEAN,
                -1 if need_storage_downloads else 0,
            ),
        ]
        chunks += self._start_element("application", app_attrs, 10)

        if ads_cfg.get("enableAds") and ads_cfg.get("adNetwork", "admob") == "admob":
            admob_app_id = (ads_cfg.get("admobAppId") or "").strip() or "ca-app-pub-3940256099942544~3347511713"
            meta_attrs = [
                (ns_uri, "name", 0x01010003, TYPE_STRING, "com.google.android.gms.ads.APPLICATION_ID"),
                (ns_uri, "value", 0x01010024, TYPE_STRING, admob_app_id),
            ]
            chunks += self._start_element("meta-data", meta_attrs, 12)
            chunks += self._end_element("meta-data", 12)

        # <activity> — sorted ascending by attr res_id!
        act_attrs = [
            (ns_uri, "name", 0x01010003, TYPE_STRING, "com.aedstudio.runtime.MainActivity"),
            (ns_uri, "exported", 0x01010010, TYPE_INT_BOOLEAN, -1),
            (ns_uri, "screenOrientation", 0x0101001E, TYPE_INT_DEC, orientation_val),
            (ns_uri, "configChanges", 0x0101001F, TYPE_INT_HEX, 0x000006A0),
        ]
        chunks += self._start_element("activity", act_attrs, 15)

        # <intent-filter>
        chunks += self._start_element("intent-filter", [], 18)
        chunks += self._start_element(
            "action",
            [(ns_uri, "name", 0x01010003, TYPE_STRING, "android.intent.action.MAIN")],
            19,
        )
        chunks += self._end_element("action", 19)
        chunks += self._start_element(
            "category",
            [(ns_uri, "name", 0x01010003, TYPE_STRING, "android.intent.category.LAUNCHER")],
            20,
        )
        chunks += self._end_element("category", 20)
        chunks += self._end_element("intent-filter", 18)

        # App Links autoVerify intent-filter when HTTPS URL is configured
        host_for_links = ""
        if cfg.get("sourceMode") == "url":
            try:
                from urllib.parse import urlparse
                parsed_url = urlparse(str(cfg.get("targetUrl", "")))
                if parsed_url.scheme == "https" and parsed_url.hostname:
                    host_for_links = parsed_url.hostname
            except Exception:
                host_for_links = ""

        if host_for_links:
            chunks += self._start_element(
                "intent-filter",
                [(ns_uri, "autoVerify", 0x010104EE, TYPE_INT_BOOLEAN, -1)],
                21,
            )
            chunks += self._start_element(
                "action",
                [(ns_uri, "name", 0x01010003, TYPE_STRING, "android.intent.action.VIEW")],
                22,
            )
            chunks += self._end_element("action", 22)
            chunks += self._start_element(
                "category",
                [(ns_uri, "name", 0x01010003, TYPE_STRING, "android.intent.category.DEFAULT")],
                23,
            )
            chunks += self._end_element("category", 23)
            chunks += self._start_element(
                "category",
                [(ns_uri, "name", 0x01010003, TYPE_STRING, "android.intent.category.BROWSABLE")],
                24,
            )
            chunks += self._end_element("category", 24)
            chunks += self._start_element(
                "data",
                [
                    (ns_uri, "scheme", 0x01010027, TYPE_STRING, "https"),
                    (ns_uri, "host", 0x01010028, TYPE_STRING, host_for_links),
                ],
                25,
            )
            chunks += self._end_element("data", 25)
            chunks += self._end_element("intent-filter", 21)

        chunks += self._end_element("activity", 15)
        chunks += self._end_element("application", 10)
        chunks += self._end_element("manifest", 2)
        chunks += self._end_namespace(ns_prefix, ns_uri, 2)

        string_pool_chunk = self._encode_string_pool()
        res_map_chunk = self._encode_resource_map()

        total_size = 8 + len(string_pool_chunk) + len(res_map_chunk) + len(chunks)
        header = struct.pack("<HHI", 0x0003, 8, total_size)
        return header + string_pool_chunk + res_map_chunk + bytes(chunks)

    def _add_string(self, s: str) -> int:
        if s in self.str_index:
            return self.str_index[s]
        idx = len(self.strings)
        self.strings.append(s)
        self.str_index[s] = idx
        return idx

    def _encode_string_pool(self) -> bytes:
        # UTF-16LE ResStringPool (flags = 0)
        str_Count = len(self.strings)
        offsets = []
        pool_data = bytearray()
        for s in self.strings:
            offsets.append(len(pool_data))
            encoded = s.encode("utf-16le")
            u16_len = len(encoded) // 2
            pool_data += struct.pack("<H", u16_len) + encoded + b"\x00\x00"

        while len(pool_data) % 4 != 0:
            pool_data += b"\x00"

        header_size = 28
        strings_start = header_size + 4 * str_Count
        chunk_size = strings_start + len(pool_data)

        hdr = struct.pack(
            "<HHIIIIII",
            0x0001,       # RES_STRING_POOL_TYPE
            header_size,
            chunk_size,
            str_Count,
            0,            # styleCount
            0,            # flags (UTF-16)
            strings_start,
            0,            # stylesStart
        )
        offs_bytes = b"".join(struct.pack("<I", o) for o in offsets)
        return hdr + offs_bytes + bytes(pool_data)

    def _encode_resource_map(self) -> bytes:
        body = b"".join(struct.pack("<I", r) for r in self.res_ids)
        chunk_size = 8 + len(body)
        return struct.pack("<HHI", 0x0180, 8, chunk_size) + body

    def _start_namespace(self, prefix_idx: int, uri_idx: int, line: int) -> bytes:
        return struct.pack(
            "<HHIIIII",
            0x0100, 16, 24, line, 0xFFFFFFFF, prefix_idx, uri_idx
        )

    def _end_namespace(self, prefix_idx: int, uri_idx: int, line: int) -> bytes:
        return struct.pack(
            "<HHIIIII",
            0x0101, 16, 24, line, 0xFFFFFFFF, prefix_idx, uri_idx
        )

    def _start_element(self, tag: str, attrs: list, line: int) -> bytes:
        name_idx = self._add_string(tag)
        # Sort attributes: namespaced resourceId ascending first, then un-namespaced (0xFFFFFFFF)
        sorted_attrs = sorted(attrs, key=lambda x: x[2])
        attr_bytes = bytearray()
        for ns_idx, attr_name, _res_id, val_type, val in sorted_attrs:
            a_name_idx = self._add_string(attr_name)
            ns_u32 = 0xFFFFFFFF if ns_idx < 0 else ns_idx
            if val_type == TYPE_STRING:
                s_idx = self._add_string(str(val))
                raw_val = s_idx
                data_u32 = s_idx
            else:
                raw_val = 0xFFFFFFFF
                data_u32 = val & 0xFFFFFFFF

            attr_bytes += struct.pack(
                "<IIIHBBI",
                ns_u32,
                a_name_idx,
                raw_val,
                8,          # Res_value.size
                0,          # Res_value.res0
                val_type,
                data_u32,
            )

        chunk_size = 36 + len(attr_bytes)
        node_hdr = struct.pack("<HHIII", 0x0102, 16, chunk_size, line, 0xFFFFFFFF)
        ext_hdr = struct.pack(
            "<IIHHHHHH",
            0xFFFFFFFF,  # ns
            name_idx,    # name
            20,          # attributeStart
            20,          # attributeSize
            len(sorted_attrs),
            0,           # idIndex
            0,           # classIndex
            0,           # styleIndex
        )
        return node_hdr + ext_hdr + bytes(attr_bytes)

    def _end_element(self, tag: str, line: int) -> bytes:
        name_idx = self._add_string(tag)
        return struct.pack(
            "<HHIIIII",
            0x0103, 16, 24, line, 0xFFFFFFFF, 0xFFFFFFFF, name_idx
        )


def patch_resources_arsc(package_id: str) -> bytes:
    """Patches ResTable_package.name[128] (fixed 256-byte UTF-16LE buffer) in resources_template.arsc."""
    raw = bytearray(open(RES_TEMPLATE_PATH, "rb").read())
    pos = 12  # right after 12-byte ResTable_header
    found = False
    while pos + 8 <= len(raw):
        c_type, _hdr_size, c_size = struct.unpack_from("<HHI", raw, pos)
        if c_type == 0x0200:
            name_offset = pos + 12
            encoded = package_id[:127].encode("utf-16le")
            padded = encoded + b"\x00" * (256 - len(encoded))
            raw[name_offset : name_offset + 256] = padded
            found = True
            break
        if c_size <= 0:
            break
        pos += c_size
    if not found:
        raise RuntimeError("Invalid resources_template.arsc package chunk")
    return bytes(raw)


class AlignedZipWriter:
    """Writes a standard ZIP archive with exact 4-byte alignment on STORED entries (zipalign 4)."""

    def __init__(self):
        self.buf = bytearray()
        self.cd_entries = []

    def add_entry(self, name: str, data: bytes, compress: bool = True):
        name_bytes = name.encode("utf-8")
        crc = zlib.crc32(data) & 0xFFFFFFFF
        uncomp_size = len(data)

        if compress:
            comp_obj = zlib.compressobj(6, zlib.DEFLATED, -15)
            comp_data = comp_obj.compress(data) + comp_obj.flush()
            method = 8
        else:
            comp_data = data
            method = 0

        comp_size = len(comp_data)
        lfh_offset = len(self.buf)

        # Compute extra field padding for 4-byte alignment of uncompressed data payload
        extra = b""
        if method == 0:
            data_start = lfh_offset + 30 + len(name_bytes)
            rem = data_start % 4
            if rem != 0:
                pad_len = (4 - rem) % 4
                extra = b"\x00" * pad_len

        lfh = struct.pack(
            "<IHHHHHIIIHH",
            0x04034B50,
            20,          # version needed
            0x0800,      # UTF-8 flag
            method,
            0,           # mod time
            0x21,        # mod date (1980-01-01)
            crc,
            comp_size,
            uncomp_size,
            len(name_bytes),
            len(extra),
        )
        self.buf += lfh + name_bytes + extra + comp_data

        cd = struct.pack(
            "<IHHHHHHIIIHHHHHII",
            0x02014B50,
            20,          # version made by
            20,          # version needed
            0x0800,      # UTF-8 flag
            method,
            0,
            0x21,
            crc,
            comp_size,
            uncomp_size,
            len(name_bytes),
            0,           # cd extra len = 0
            0,           # comment len
            0,           # disk start
            0,           # internal attr
            0,           # external attr
            lfh_offset,
        ) + name_bytes
        self.cd_entries.append(cd)

    def finish_unsigned(self) -> tuple[bytes, bytes, bytes]:
        """Returns (before_cd_bytes, central_directory_bytes, eocd_bytes)."""
        before_cd = bytes(self.buf)
        cd_bytes = b"".join(self.cd_entries)
        eocd = struct.pack(
            "<IHHHHIIH",
            0x06054B50,
            0,
            0,
            len(self.cd_entries),
            len(self.cd_entries),
            len(cd_bytes),
            len(before_cd),
            0,
        )
        return before_cd, cd_bytes, eocd


def compute_v1_signature_files(
    entries: list[tuple[str, bytes]], key_path: str, cert_path: str
) -> list[tuple[str, bytes]]:
    """Generates META-INF/MANIFEST.MF, AED.SF, and AED.RSA (APK Signature Scheme v1)."""
    mf_lines = [
        "Manifest-Version: 1.0",
        "Created-By: Aed Studio Apk | AEDKACRUT",
        "",
    ]
    sf_body_chunks = []

    for name, raw in entries:
        b64_sha = base64.b64encode(hashlib.sha256(raw).digest()).decode("ascii")
        section = f"Name: {name}\r\nSHA-256-Digest: {b64_sha}\r\n\r\n"
        mf_lines.append(f"Name: {name}")
        mf_lines.append(f"SHA-256-Digest: {b64_sha}")
        mf_lines.append("")
        section_sha = base64.b64encode(
            hashlib.sha256(section.encode("utf-8")).digest()
        ).decode("ascii")
        sf_body_chunks.append(f"Name: {name}\r\nSHA-256-Digest: {section_sha}\r\n\r\n")

    manifest_mf = "\r\n".join(mf_lines).encode("utf-8")
    mf_sha = base64.b64encode(hashlib.sha256(manifest_mf).digest()).decode("ascii")

    sf_header = (
        "Signature-Version: 1.0\r\n"
        "Created-By: Aed Studio Apk | AEDKACRUT\r\n"
        f"SHA-256-Digest-Manifest: {mf_sha}\r\n"
        "X-Android-APK-Signed: 2, 3\r\n\r\n"
    )
    aed_sf = (sf_header + "".join(sf_body_chunks)).encode("utf-8")

    # Sign AED.SF into PKCS#7 DER detached signature via OpenSSL
    with tempfile.NamedTemporaryFile(delete=False) as sf_tmp:
        sf_tmp.write(aed_sf)
        sf_tmp_path = sf_tmp.name
    rsa_tmp_path = sf_tmp_path + ".rsa"
    try:
        subprocess.run(
            [
                "/usr/bin/openssl",
                "cms",
                "-sign",
                "-binary",
                "-noattr",
                "-in",
                sf_tmp_path,
                "-signer",
                cert_path,
                "-inkey",
                key_path,
                "-outform",
                "DER",
                "-out",
                rsa_tmp_path,
                "-md",
                "sha256",
            ],
            check=True,
            capture_output=True,
        )
        aed_rsa = open(rsa_tmp_path, "rb").read()
    finally:
        for p in (sf_tmp_path, rsa_tmp_path):
            if os.path.exists(p):
                os.remove(p)

    return [
        ("META-INF/MANIFEST.MF", manifest_mf),
        ("META-INF/AED.SF", aed_sf),
        ("META-INF/AED.RSA", aed_rsa),
    ]


def _chunk_digests_sha256(sections: list[bytes]) -> bytes:
    """Computes APK Signature Scheme v2/v3 1MB chunked Merkle root SHA-256 digest."""
    chunk_hashes = []
    CHUNK_SIZE = 1024 * 1024
    for sec in sections:
        offset = 0
        sec_len = len(sec)
        while offset < sec_len:
            piece = sec[offset : offset + CHUNK_SIZE]
            h = hashlib.sha256()
            h.update(b"\xa5")
            h.update(struct.pack("<I", len(piece)))
            h.update(piece)
            chunk_hashes.append(h.digest())
            offset += CHUNK_SIZE

    master = hashlib.sha256()
    master.update(b"\x5a")
    master.update(struct.pack("<I", len(chunk_hashes)))
    for ch in chunk_hashes:
        master.update(ch)
    return master.digest()


def _lp_bytes(b: bytes) -> bytes:
    return struct.pack("<I", len(b)) + b


def _openssl_rsa_sha256_sign(data: bytes, key_path: str) -> bytes:
    with tempfile.NamedTemporaryFile(delete=False) as sd_tmp:
        sd_tmp.write(data)
        sd_path = sd_tmp.name
    sig_path = sd_path + ".sig"
    try:
        subprocess.run(
            [
                "/usr/bin/openssl",
                "dgst",
                "-sha256",
                "-sign",
                key_path,
                "-out",
                sig_path,
                sd_path,
            ],
            check=True,
            capture_output=True,
        )
        return open(sig_path, "rb").read()
    finally:
        for p in (sd_path, sig_path):
            if os.path.exists(p):
                os.remove(p)


def sign_apk_v2_and_v3(
    before_cd: bytes,
    cd_bytes: bytes,
    eocd_bytes: bytes,
    key_path: str,
    cert_der: bytes,
    pubkey_spki_der: bytes,
    min_sdk: int = 24,
) -> bytes:
    """Injects APK Signature Scheme v2 (0x7109871a) + v3 (0xf05368c0) into APK Signing Block."""
    eocd_for_digest = bytearray(eocd_bytes)
    struct.pack_into("<I", eocd_for_digest, 16, len(before_cd))

    top_digest = _chunk_digests_sha256([before_cd, cd_bytes, bytes(eocd_for_digest)])

    # Signature Algorithm: 0x0103 = RSASSA-PKCS1-v1_5 with SHA2-256
    SIG_ALG = 0x0103

    digest_entry = _lp_bytes(struct.pack("<I", SIG_ALG) + _lp_bytes(top_digest))
    digests_seq = _lp_bytes(digest_entry)
    certs_seq = _lp_bytes(_lp_bytes(cert_der))

    # 1. APK Signature Scheme v2 (ID 0x7109871a) with v3 Stripping Protection (0xbeeff00d -> 3)
    v2_strip_attr = _lp_bytes(struct.pack("<II", 0xBEEFF00D, 3))
    v2_additional_attrs = _lp_bytes(v2_strip_attr)
    v2_signed_data = digests_seq + certs_seq + v2_additional_attrs
    v2_raw_sig = _openssl_rsa_sha256_sign(v2_signed_data, key_path)
    v2_sig_entry = _lp_bytes(struct.pack("<I", SIG_ALG) + _lp_bytes(v2_raw_sig))
    v2_signatures_seq = _lp_bytes(v2_sig_entry)
    v2_signer = _lp_bytes(
        _lp_bytes(v2_signed_data) + v2_signatures_seq + _lp_bytes(pubkey_spki_der)
    )
    v2_signers_seq = _lp_bytes(v2_signer)
    v2_pair_payload = struct.pack("<I", 0x7109871A) + v2_signers_seq
    v2_pair = struct.pack("<Q", len(v2_pair_payload)) + v2_pair_payload

    # 2. APK Signature Scheme v3 (ID 0xf05368c0) for Android 9.0+ (API 28 .. 0x7fffffff)
    v3_min_sdk = max(28, int(min_sdk or 24))
    v3_max_sdk = 0x7FFFFFFF
    v3_additional_attrs = _lp_bytes(b"")
    v3_signed_data = (
        digests_seq
        + certs_seq
        + struct.pack("<II", v3_min_sdk, v3_max_sdk)
        + v3_additional_attrs
    )
    v3_raw_sig = _openssl_rsa_sha256_sign(v3_signed_data, key_path)
    v3_sig_entry = _lp_bytes(struct.pack("<I", SIG_ALG) + _lp_bytes(v3_raw_sig))
    v3_signatures_seq = _lp_bytes(v3_sig_entry)
    v3_signer = _lp_bytes(
        _lp_bytes(v3_signed_data)
        + struct.pack("<II", v3_min_sdk, v3_max_sdk)
        + v3_signatures_seq
        + _lp_bytes(pubkey_spki_der)
    )
    v3_signers_seq = _lp_bytes(v3_signer)
    v3_pair_payload = struct.pack("<I", 0xF05368C0) + v3_signers_seq
    v3_pair = struct.pack("<Q", len(v3_pair_payload)) + v3_pair_payload

    pairs = bytearray(v2_pair + v3_pair)

    # Pad APK Signing Block to multiple of 4096 bytes using Veritas Padding Block (ID 0x42726577)
    rem = (8 + len(pairs) + 24) % 4096
    if rem != 0:
        needed = (4096 - rem) % 4096
        if needed < 12:
            needed += 4096
        pad_val_len = needed - 12
        pad_payload = struct.pack("<I", 0x42726577) + (b"\x00" * pad_val_len)
        pairs += struct.pack("<Q", len(pad_payload)) + pad_payload

    size_of_block = len(pairs) + 24
    apk_sig_block = (
        struct.pack("<Q", size_of_block)
        + bytes(pairs)
        + struct.pack("<Q", size_of_block)
        + b"APK Sig Block 42"
    )

    new_cd_offset = len(before_cd) + len(apk_sig_block)
    final_eocd = bytearray(eocd_bytes)
    struct.pack_into("<I", final_eocd, 16, new_cd_offset)

    return before_cd + apk_sig_block + cd_bytes + bytes(final_eocd)


def prepare_signing_keys(work_dir: str, cfg: dict) -> tuple[str, str, bytes, bytes]:
    """Extracts RSA key & cert from generatedKeystore (.p12) or creates fresh RSA-2048 cert."""
    key_path = os.path.join(work_dir, "sign.key")
    cert_pem_path = os.path.join(work_dir, "sign.crt")
    cert_der_path = os.path.join(work_dir, "sign.der")
    spki_der_path = os.path.join(work_dir, "spki.der")

    ks = cfg.get("generatedKeystore")
    extracted = False
    if ks and ks.get("base64P12") and "jakarta" not in str(ks.get("subjectDn", "")).lower():
        p12_path = os.path.join(work_dir, "input.p12")
        open(p12_path, "wb").write(base64.b64decode(ks["base64P12"]))
        pw = ks.get("storePassword") or cfg.get("keystoreInfo", {}).get("storePassword") or "AedKacrut2026!"
        r1 = subprocess.run(
            [
                "/usr/bin/openssl",
                "pkcs12",
                "-in",
                p12_path,
                "-nocerts",
                "-nodes",
                "-passin",
                f"pass:{pw}",
                "-out",
                key_path,
            ],
            capture_output=True,
        )
        r2 = subprocess.run(
            [
                "/usr/bin/openssl",
                "pkcs12",
                "-in",
                p12_path,
                "-clcerts",
                "-nokeys",
                "-passin",
                f"pass:{pw}",
                "-out",
                cert_pem_path,
            ],
            capture_output=True,
        )
        if r1.returncode == 0 and r2.returncode == 0 and os.path.getsize(key_path) > 0:
            extracted = True

    if not extracted:
        subprocess.run(
            [
                "/usr/bin/openssl",
                "req",
                "-x509",
                "-newkey",
                "rsa:2048",
                "-nodes",
                "-keyout",
                key_path,
                "-out",
                cert_pem_path,
                "-days",
                "9125",
                "-subj",
                "/C=ID/ST=Garut/L=Malangbong/O=Aedkacrut/OU=Aed Studio Apk/CN=Aedkacrut",
                "-sha256",
            ],
            check=True,
            capture_output=True,
        )

    subprocess.run(
        [
            "/usr/bin/openssl",
            "x509",
            "-in",
            cert_pem_path,
            "-outform",
            "DER",
            "-out",
            cert_der_path,
        ],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        [
            "/usr/bin/openssl",
            "pkey",
            "-in",
            key_path,
            "-pubout",
            "-outform",
            "DER",
            "-out",
            spki_der_path,
        ],
        check=True,
        capture_output=True,
    )

    return (
        key_path,
        cert_pem_path,
        open(cert_der_path, "rb").read(),
        open(spki_der_path, "rb").read(),
    )


def build_apk(payload_json_path: str, output_apk_path: str):
    payload = json.load(open(payload_json_path, "r", encoding="utf-8"))
    cfg = payload["config"]
    icons = payload["icons"]  # base64 PNGs: mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi, roundXxxhdpi, playstore512
    offline_html = (
        payload.get("offlineHtml")
        or "<!doctype html><html><body style='font-family:sans-serif;text-align:center;padding:32px'><h2>Koneksi Terputus</h2><p>Aed Studio Apk | AEDKACRUT</p></body></html>"
    ).encode("utf-8")
    splash_b64 = payload.get("splashPngBase64", "")
    bundle_files = payload.get("bundleFiles", [])

    manifest_bytes = AxmlBuilder().build_manifest(cfg)
    arsc_bytes = patch_resources_arsc(cfg.get("packageId", "com.aedkacrut.app"))
    dex_bytes = open(CLASSES_DEX_PATH, "rb").read()

    # Build runtime JSON config (strip large base64 dataUrls so APK stays compact!)
    universal_dl_enabled = bool(cfg.get("enableUniversalDownloader", True))
    universal_dl_js = r"""(function(){if(window.__aedUniDlV2)return;window.__aedUniDlV2=true;var blobMap=new Map();var extRegex=/\.(apk|aab|zip|rar|7z|tar|gz|pdf|doc|docx|xls|xlsx|ppt|pptx|csv|txt|json|xml|mp3|wav|ogg|m4a|flac|mp4|mkv|webm|mov|avi|jpg|jpeg|png|webp|gif|svg|bmp|epub|bin)(\?|#|$)/i;function cleanName(n,fb){var b=String(n||fb||'unduhan_file').trim();try{b=decodeURIComponent(b);}catch(e){}b=b.replace(/[\\/:*?"<>|\r\n\t]+/g,'_').replace(/^\.+/,'').trim();if(!b||b==='.'||b==='..')b=fb||'unduhan_file';if(b.length>120){var d=b.lastIndexOf('.');if(d>0&&b.length-d<=10)b=b.slice(0,120-(b.length-d))+b.slice(d);else b=b.slice(0,120);}return b;}function guessName(u){try{var p=new URL(u,window.location.href).pathname||'';var s=p.split('/').pop()||'';if(s&&s.indexOf('.')>0)return cleanName(s,'unduhan_file');}catch(e){}return '';}function hasB(){return !!(window.AndroidBridge&&typeof window.AndroidBridge.saveBase64File==='function');}function hasH(){return !!(window.AndroidBridge&&typeof window.AndroidBridge.downloadFile==='function');}function sendBlob(bl,rn){if(!bl||!hasB())return false;var m=bl.type||'application/octet-stream';var fn=cleanName(rn,'unduhan_file');try{var fr=new FileReader();fr.onloadend=function(){if(fr.result){try{window.AndroidBridge.saveBase64File(String(fr.result),fn,m);}catch(e){}}};fr.readAsDataURL(bl);return true;}catch(e){return false;}}function handleBlob(u,rn){if(!hasB())return false;var c=blobMap.get(u);if(c)return sendBlob(c,rn);try{fetch(u).then(function(r){return r.blob();}).then(function(b){sendBlob(b,rn);}).catch(function(){});return true;}catch(e){return false;}}function handleData(u,rn){if(!hasB())return false;var m='application/octet-stream';var s=u.indexOf(';'),cm=u.indexOf(',');if(s>5&&(cm<0||s<cm))m=u.slice(5,s).trim()||m;else if(cm>5)m=u.slice(5,cm).trim()||m;try{window.AndroidBridge.saveBase64File(u,cleanName(rn,'unduhan_file'),m);return true;}catch(e){return false;}}function handleA(a,ev){if(!a)return false;var rh=a.getAttribute('href')||a.href||'';if(!rh)return false;var ah=rh;try{ah=new URL(rh,window.location.href).href;}catch(e){}var dl=a.getAttribute('download'),hd=a.hasAttribute('download');var nm=dl||guessName(ah)||'unduhan_file';if(ah.indexOf('blob:')===0){if(handleBlob(ah,nm)){if(ev&&ev.preventDefault)ev.preventDefault();return true;}return false;}if(ah.indexOf('data:')===0){if(handleData(ah,nm)){if(ev&&ev.preventDefault)ev.preventDefault();return true;}return false;}if((ah.indexOf('http://')===0||ah.indexOf('https://')===0)&&hd&&hasH()){try{window.AndroidBridge.downloadFile(ah,dl?cleanName(dl,''):guessName(ah));if(ev&&ev.preventDefault)ev.preventDefault();return true;}catch(e){}}return false;}if(window.URL&&typeof window.URL.createObjectURL==='function'){var oc=window.URL.createObjectURL.bind(window.URL);window.URL.createObjectURL=function(o){var u=oc(o);try{if(typeof Blob!=='undefined'&&o instanceof Blob){blobMap.set(u,o);if(blobMap.size>40)blobMap.delete(blobMap.keys().next().value);}}catch(e){}return u;};}if(window.URL&&typeof window.URL.revokeObjectURL==='function'){var orv=window.URL.revokeObjectURL.bind(window.URL);window.URL.revokeObjectURL=function(u){setTimeout(function(){try{blobMap.delete(u);}catch(e){}try{orv(u);}catch(e){}},4000);};}if(typeof HTMLAnchorElement!=='undefined'&&HTMLAnchorElement.prototype&&HTMLAnchorElement.prototype.click){var ok=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(handleA(this,null))return;return ok.apply(this,arguments);};}document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a'):null;if(a)handleA(a,e);},true);if(typeof window.open==='function'){var oo=window.open;window.open=function(u){try{var r=String(u||'');if(r.indexOf('blob:')===0&&handleBlob(r,'unduhan_file'))return null;if(r.indexOf('data:')===0&&handleData(r,'unduhan_file'))return null;if((r.indexOf('http://')===0||r.indexOf('https://')===0)&&extRegex.test(r)&&hasH()){window.AndroidBridge.downloadFile(r,guessName(r));return null;}}catch(e){}return oo.apply(this,arguments);};}})();"""

    runtime_cfg = {
        "buildEngine": "Aed Studio Apk Parity Engine (v1+v2+v3)",
        "signatureSchemes": ["v1", "v2", "v3"],
    }
    for k, v in cfg.items():
        if k not in ("iconCustomDataUrl", "splashCustomDataUrl", "generatedKeystore"):
            runtime_cfg[k] = v
    runtime_cfg["enableUniversalDownloader"] = universal_dl_enabled
    if universal_dl_enabled:
        runtime_cfg["enableJsBridge"] = True
    user_js = str(cfg.get("injectedJs", "") or "").strip()
    if universal_dl_enabled:
        runtime_cfg["injectedJs"] = f"{universal_dl_js}\n{user_js}" if user_js else universal_dl_js
    aed_config_bytes = json.dumps(runtime_cfg, ensure_ascii=False).encode("utf-8")

    cleartext_val = "true" if cfg.get("allowCleartextHttp", False) else "false"
    net_sec_xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<network-security-config>\n'
        f'    <base-config cleartextTrafficPermitted="{cleartext_val}">\n'
        '        <trust-anchors>\n'
        '            <certificates src="system" />\n'
        '        </trust-anchors>\n'
        '    </base-config>\n'
        '</network-security-config>\n'
    ).encode("utf-8")
    file_paths_xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<paths>\n'
        '    <external-path name="external_downloads" path="Download" />\n'
        '    <external-files-path name="app_downloads" path="Download" />\n'
        '    <external-files-path name="my_images" path="Pictures" />\n'
        '    <cache-path name="my_cache" path="." />\n'
        '</paths>\n'
    ).encode("utf-8")

    play512_b64 = icons.get("playstore512") or icons["xxxhdpi"]
    round_xxx_b64 = icons.get("roundXxxhdpi") or icons["xxxhdpi"]

    # Collect all APK entries: (path, bytes, compress_bool)
    apk_entries: list[tuple[str, bytes, bool]] = [
        ("AndroidManifest.xml", manifest_bytes, True),
        ("resources.arsc", arsc_bytes, False),  # MUST be uncompressed & 4-byte aligned!
        ("classes.dex", dex_bytes, False),
        ("assets/aed_config.json", aed_config_bytes, True),
        ("assets/offline.html", offline_html, True),
        ("assets/icon_512.png", base64.b64decode(play512_b64), False),
        ("res/xml/network_security_config.xml", net_sec_xml, True),
        ("res/xml/file_paths.xml", file_paths_xml, True),
    ]

    if splash_b64:
        splash_bytes = base64.b64decode(splash_b64)
        apk_entries.append(("assets/splash_image.png", splash_bytes, False))
        apk_entries.append(("res/drawable-nodpi/splash_image.png", splash_bytes, False))

    densities = [
        ("mdpi", icons["mdpi"], icons["mdpi"]),
        ("hdpi", icons["hdpi"], icons["hdpi"]),
        ("xhdpi", icons["xhdpi"], icons["xhdpi"]),
        ("xxhdpi", icons["xxhdpi"], icons["xxhdpi"]),
        ("xxxhdpi", icons["xxxhdpi"], round_xxx_b64),
    ]
    for d_name, sq_b64, rd_b64 in densities:
        apk_entries.append((f"res/mipmap-{d_name}-v4/ic_launcher.png", base64.b64decode(sq_b64), False))
        apk_entries.append((f"res/mipmap-{d_name}-v4/ic_launcher_round.png", base64.b64decode(rd_b64), False))

    if cfg.get("sourceMode") == "bundle":
        if bundle_files:
            for bf in bundle_files:
                rel = bf["path"].lstrip("/")
                raw_b = base64.b64decode(bf["base64"])
                apk_entries.append((f"assets/www/{rel}", raw_b, True))
        else:
            default_idx = (
                "<!DOCTYPE html><html><body style='font-family:sans-serif;text-align:center;padding:32px'>"
                f"<h2>{cfg.get('appName', 'AedKacrut')}</h2>"
                "<p>Aed Studio Apk | AEDKACRUT</p></body></html>"
            ).encode("utf-8")
            apk_entries.append(("assets/www/index.html", default_idx, True))

    with tempfile.TemporaryDirectory(prefix="aedapk-") as work_dir:
        key_path, cert_pem_path, cert_der, spki_der = prepare_signing_keys(work_dir, cfg)

        v1_files = compute_v1_signature_files(
            [(p, b) for p, b, _ in apk_entries], key_path, cert_pem_path
        )

        zw = AlignedZipWriter()
        for p, b, comp in apk_entries:
            zw.add_entry(p, b, compress=comp)
        for p, b in v1_files:
            zw.add_entry(p, b, compress=True)

        before_cd, cd_bytes, eocd_bytes = zw.finish_unsigned()
        signed_apk = sign_apk_v2_and_v3(
            before_cd,
            cd_bytes,
            eocd_bytes,
            key_path,
            cert_der,
            spki_der,
            int(cfg.get("minSdk", 24)),
        )
        open(output_apk_path, "wb").write(signed_apk)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.stderr.write("Usage: build_apk.py <input_payload.json> <output.apk>\n")
        sys.exit(1)
    build_apk(sys.argv[1], sys.argv[2])
