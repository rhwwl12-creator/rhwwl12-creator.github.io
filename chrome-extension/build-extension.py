#!/usr/bin/env python3
"""Generate crisp PNG icons and package the Manifest V3 Chrome Extension into a zip."""
import os
import struct
import zipfile
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ICONS_DIR = ROOT / "icons"
DIST_DIR = ROOT / "dist"
ZIP_PATH = DIST_DIR / "moneytools-chrome-extension-v1.0.0.zip"


def make_png(width: int, height: int, rgba_rows: list[bytes]) -> bytes:
    def chunk(chunk_type: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + chunk_type + data + struct.pack("!I", crc)

    raw = b"".join(b"\x00" + row for row in rgba_rows)
    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, level=9))
        + chunk(b"IEND", b"")
    )


def render_calculator_icon(size: int) -> bytes:
    bg = (37, 99, 235, 255)      # #2563eb cobalt blue
    frame = (255, 255, 255, 255) # crisp white
    accent = (16, 185, 129, 255) # emerald button
    screen = (219, 234, 254, 255)
    transparent = (0, 0, 0, 0)

    radius = max(2, int(size * 0.22))
    rows: list[bytes] = []

    for y in range(size):
        row = bytearray()
        for x in range(size):
            # Rounded square mask
            dx = max(radius - x, 0, x - (size - 1 - radius))
            dy = max(radius - y, 0, y - (size - 1 - radius))
            if dx * dx + dy * dy > radius * radius:
                row.extend(transparent)
                continue

            nx = x / size
            ny = y / size
            color = bg

            # Screen bar at top
            if 0.20 <= nx <= 0.80 and 0.20 <= ny <= 0.36:
                color = screen
            # Calculator keypad dots / bars
            elif 0.20 <= nx <= 0.36 and (0.46 <= ny <= 0.58 or 0.66 <= ny <= 0.78):
                color = frame
            elif 0.42 <= nx <= 0.58 and (0.46 <= ny <= 0.58 or 0.66 <= ny <= 0.78):
                color = frame
            elif 0.64 <= nx <= 0.80 and 0.46 <= ny <= 0.58:
                color = frame
            elif 0.64 <= nx <= 0.80 and 0.66 <= ny <= 0.78:
                color = accent

            row.extend(color)
        rows.append(bytes(row))
    return make_png(size, size, rows)


def main() -> None:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    DIST_DIR.mkdir(parents=True, exist_ok=True)

    for size in (16, 48, 128):
        icon_file = ICONS_DIR / f"icon{size}.png"
        png_bytes = render_calculator_icon(size)
        icon_file.write_bytes(png_bytes)
        assert png_bytes.startswith(b"\x89PNG\r\n\x1a\n"), f"Invalid PNG header: {icon_file}"

    files_to_pack = [
        "manifest.json",
        "popup.html",
        "popup.css",
        "popup.js",
        "icons/icon16.png",
        "icons/icon48.png",
        "icons/icon128.png",
    ]

    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in files_to_pack:
            full_path = ROOT / rel
            assert full_path.exists(), f"Missing extension asset: {full_path}"
            zf.write(full_path, arcname=rel)

    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        names = zf.namelist()
        assert len(names) == len(files_to_pack), f"Unexpected zip file count: {names}"

    print(f"OK: Built {ZIP_PATH} ({os.path.getsize(ZIP_PATH)} bytes) with {len(files_to_pack)} files.")


if __name__ == "__main__":
    main()
