#!/usr/bin/env python3
"""Reduz texturas de um GLB SmartRig para 1024 (normal PNG, albedo/MR JPEG)
e reempacota o JSON com padding de espaços (não NUL), para o GLTFLoader.
Não mexe em malha, pesos nem inverse-bind.
Uso: python3 tools/optimize_glb.py src.glb dst.glb
"""
import json, struct, sys, io
from pathlib import Path
from PIL import Image

def load_glb(path):
    data = Path(path).read_bytes()
    magic, version, length = struct.unpack_from('<4sII', data, 0)
    if magic != b'glTF':
        raise SystemExit(f'não é GLB: {path}')
    off, js, bindata = 12, None, None
    while off < length:
        clen, ctype = struct.unpack_from('<I4s', data, off)
        chunk = data[off + 8:off + 8 + clen]
        if ctype == b'JSON':
            js = json.loads(chunk.rstrip(b' \x00'))
        elif ctype == b'BIN\x00':
            bindata = chunk
        off += 8 + clen
    return js, bindata

def chunk(ctype, payload):
    pad = (4 - (len(payload) % 4)) % 4
    if ctype == b'JSON':
        payload = payload + b' ' * pad
    else:
        payload = payload + b'\x00' * pad
    return struct.pack('<I4s', len(payload), ctype) + payload

def view_bytes(js, bindata, index):
    bv = js['bufferViews'][index]
    off = bv.get('byteOffset') or 0
    return bindata[off:off + bv['byteLength']]

def encode_image(raw, mime, as_normal, size=1024, quality=86):
    im = Image.open(io.BytesIO(raw))
    if im.mode not in ('RGB', 'RGBA', 'L'):
        im = im.convert('RGBA' if 'A' in im.mode else 'RGB')
    if max(im.size) > size:
        im = im.resize((size, size), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    if as_normal:
        if im.mode != 'RGB':
            im = im.convert('RGB')
        im.save(buf, 'PNG', optimize=True)
        return buf.getvalue(), 'image/png'
    # albedo / MR
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, (0, 0, 0))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    elif im.mode != 'RGB':
        im = im.convert('RGB')
    im.save(buf, 'JPEG', quality=quality, optimize=True, subsampling=0)
    return buf.getvalue(), 'image/jpeg'

def optimize(src, dst, size=1024):
    js, bindata = load_glb(src)
    textures = js.get('textures') or []
    materials = js.get('materials') or []
    # quais imagens são normal maps
    normal_tex = set()
    for m in materials:
        nt = (m.get('normalTexture') or {}).get('index')
        if nt is not None and nt < len(textures):
            normal_tex.add(textures[nt]['source'])
    images = js.get('images') or []
    new_blobs = {}
    for i, im in enumerate(images):
        raw = view_bytes(js, bindata, im['bufferView'])
        blob, mime = encode_image(raw, im.get('mimeType'), i in normal_tex, size=size)
        im['mimeType'] = mime
        new_blobs[im['bufferView']] = blob
        print(f'  image {i} {im.get("name")} normal={i in normal_tex}: {len(raw)} -> {len(blob)} {mime}')

    # reempacota bufferViews na mesma ordem
    views = js['bufferViews']
    out = bytearray()
    for i, bv in enumerate(views):
        if i in new_blobs:
            blob = new_blobs[i]
        else:
            blob = view_bytes(js, bindata, i)
        # alinhamento 4
        if len(out) % 4:
            out.extend(b'\x00' * (4 - len(out) % 4))
        bv['byteOffset'] = len(out)
        bv['byteLength'] = len(blob)
        out.extend(blob)
    if len(out) % 4:
        out.extend(b'\x00' * (4 - len(out) % 4))
    js['buffers'] = [{'byteLength': len(out)}]

    js_bytes = json.dumps(js, separators=(',', ':')).encode('utf-8')
    body = chunk(b'JSON', js_bytes) + chunk(b'BIN\x00', bytes(out))
    header = struct.pack('<4sII', b'glTF', 2, 12 + len(body))
    Path(dst).write_bytes(header + body)
    print(f'wrote {dst} ({Path(dst).stat().st_size} bytes, json {len(js_bytes)} + pad)')

if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit('uso: optimize_glb.py src.glb dst.glb')
    optimize(sys.argv[1], sys.argv[2])
