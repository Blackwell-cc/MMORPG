from pathlib import Path
from PIL import Image, ImageChops, features
import hashlib, json, struct, time, gzip

root = Path("D:/MMORPG/packages/client/public/art")
out = Path("D:/upclass-tmp/g18-map-lossless-samples")
out.mkdir(exist_ok=True)
samples = [
    ("meadow-2-2", "v64/ground/2-2.webp"),
    ("frostglass-0-2", "frostglass-basin-01/ground/0-2.webp"),
]
def chunks(data):
    assert data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    offset = 12
    result = []
    while offset + 8 <= len(data):
        n = struct.unpack_from("<I", data, offset + 4)[0]
        code = data[offset:offset + 4].decode("latin1")
        assert offset + 8 + n <= len(data)
        result.append({"id": code, "size": n})
        offset += 8 + n + (n & 1)
    assert offset == len(data)
    return result
results = []
for label, relative in samples:
    source = root / relative
    raw = source.read_bytes()
    source_chunks = chunks(raw)
    assert [c["id"] for c in source_chunks] == ["VP8 "], "unexpected metadata/chunk; do not recode"
    with Image.open(source) as image:
        assert image.mode == "RGB" and image.n_frames == 1
        pixels = image.convert("RGB")
    start = time.perf_counter()
    target = out / (label + "-lossless.webp")
    # lossless=True uses VP8L. quality is compression effort (not visual fidelity).
    # method=2 is a short low-risk trial, not a search for maximum compression.
    pixels.save(target, "WEBP", lossless=True, quality=100, method=2, exact=True)
    elapsed = time.perf_counter() - start
    candidate = target.read_bytes()
    candidate_chunks = chunks(candidate)
    with Image.open(target) as image:
        decoded = image.convert("RGB")
    delta = ImageChops.difference(pixels, decoded)
    equal = delta.getbbox() is None and pixels.size == decoded.size
    gzip_bytes = gzip.compress(raw, compresslevel=6, mtime=0)
    assert gzip.decompress(gzip_bytes) == raw
    result = {
        "source": relative,
        "size": pixels.size,
        "originalBytes": len(raw),
        "candidateBytes": len(candidate),
        "gzipOriginalBytes": len(gzip_bytes),
        "sizeRatio": round(len(candidate) / len(raw), 4),
        "encodeSeconds": round(elapsed, 4),
        "decodedRGBMatchesPillow": equal,
        "decodedSha256Source": hashlib.sha256(pixels.tobytes()).hexdigest(),
        "decodedSha256Candidate": hashlib.sha256(decoded.tobytes()).hexdigest(),
        "sourceSha256": hashlib.sha256(raw).hexdigest(),
        "sourceChunks": source_chunks,
        "candidateChunks": candidate_chunks,
    }
    assert equal, "decoded RGB differs"
    assert [c["id"] for c in candidate_chunks] == ["VP8L"], "unexpected output chunk"
    assert hashlib.sha256(source.read_bytes()).hexdigest() == result["sourceSha256"]
    results.append(result)
    print(json.dumps(result), flush=True)
(out / "results.json").write_text(json.dumps({"pillow": Image.__version__, "webp": features.version_module("webp"), "method": 2, "lossless": True, "qualityEffort": 100, "results": results}, indent=2), encoding="utf-8")
