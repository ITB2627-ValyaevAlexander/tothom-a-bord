"""Converteix el GLB en glTF JSON autocontingut (.json) per a allotjaments que no serveixen .glb."""
import base64, json, struct, sys
src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
magic, ver, length = struct.unpack_from('<4sII', data, 0)
assert magic == b'glTF'
off = 12; js = None; bin_ = b''
while off < length:
    clen, ctype = struct.unpack_from('<I4s', data, off); off += 8
    chunk = data[off:off + clen]; off += clen
    if ctype == b'JSON': js = json.loads(chunk)
    elif ctype == b'BIN\x00': bin_ = chunk
js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(bin_).decode()
open(dst, 'w').write(json.dumps(js, separators=(',', ':')))
print('ok', len(open(dst).read()) // 1024, 'KB')
