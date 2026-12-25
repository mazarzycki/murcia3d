"""Downloads the heights of the land around Murcia (Terrain Tiles on AWS), for the mountains on the horizon."""
import io, math, sys, time
import httpx, numpy as np
from PIL import Image

def tile(lat, lon, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n

def area(c, s, w, n, e, z):
    x0, y0 = (int(v) for v in tile(n, w, z)); x1, y1 = (int(v) for v in tile(s, e, z))
    out = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.int16)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            for k in range(6):
                try:
                    r = c.get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png", timeout=60); r.raise_for_status(); break
                except Exception as error:
                    print(z, x, y, repr(error)[:120], file=sys.stderr); time.sleep(3 * k + 2)
            else: sys.exit("no heights")
            p = np.asarray(Image.open(io.BytesIO(r.content)).convert("RGB")).astype(np.int32)
            out[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = np.round(p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768)
    return out, np.array([z, x0, y0])

with httpx.Client() as c:
    wide, wo = area(c, 37.58, -1.72, 38.42, -0.55, 11)
    near, no = area(c, 37.90, -1.24, 38.10, -1.02, 13)
    rock, ro = area(c, 38.008, -1.115, 38.030, -1.085, 15)
np.savez_compressed("horizon.npz", wide=wide, wo=wo, near=near, no=no, rock=rock, ro=ro)
print(wide.shape, wide.max(), near.shape, near.max(), rock.shape, rock.max())
