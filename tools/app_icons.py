"""Draw the app icons (needs Pillow):  python3 app_icons.py
A white route line running north across a fjord-teal square, with one black-and-yellow gravel stretch."""
import os, math
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(os.path.dirname(HERE), 'app', 'icons')
TEAL, WHITE, YELLOW, INK = (15, 94, 107, 255), (255, 255, 255, 255), (242, 183, 5, 255), (27, 27, 27, 255)
# the line on a 1024 grid: Oslo, down to Lindesnes, then north to Nordkapp
PTS = [(600, 700), (500, 770), (400, 800), (350, 720), (385, 610), (455, 520), (505, 420), (580, 330), (680, 265), (790, 235)]
GRAVEL = (4, 6)          # the stretch between these points is drawn as gravel


def smooth(pts, n=14):
    """Catmull-Rom through the points"""
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t ** 3) for d in (0, 1)))
    out.append(pts[-1])
    return out


def dense(pts, step):
    """points every `step` pixels along a polyline"""
    out = [pts[0]]
    for p, q in zip(pts, pts[1:]):
        L = math.dist(p, q)
        n = max(1, int(L / step))
        for k in range(1, n + 1):
            out.append((p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n))
    return out


def stroke(d, pts, w, col):
    """a round-capped stroke stamped from circles, which stays clean at any curvature"""
    r = w / 2
    for x, y in dense(pts, max(1.0, w / 14)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=col)


def draw(size, scale=1.0, rounded=True):
    S = 4 * size                                   # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * 0.22), fill=TEAL)
    else:
        d.rectangle((0, 0, S, S), fill=TEAL)
    k = S / 1024 * scale
    off = (S - 1024 * k) / 2
    T = lambda p: (off + (p[0] - 60) * k, off + (p[1] + 5) * k)
    line = [T(p) for p in smooth(PTS)]
    w = int(74 * k)
    stroke(d, line, w, WHITE)
    a, b = GRAVEL[0] * 14, GRAVEL[1] * 14
    g = line[a:b + 1]
    stroke(d, g, int(w * 0.99), INK)
    # yellow dashes along the gravel stretch
    pts = dense(g, 2.0)
    dash, gap, acc, run = 46 * k, 40 * k, 20 * k, []
    for p, q in zip(pts, pts[1:]):
        acc += math.dist(p, q)
        phase = acc % (dash + gap)
        if phase < dash:
            run.append(q)
        elif run:
            stroke(d, run, int(w * 0.5), YELLOW); run = []
    if len(run) > 3:
        stroke(d, run, int(w * 0.5), YELLOW)
    # start dot and the cape
    x, y = line[-1]
    r = 62 * k
    d.ellipse((x - r, y - r, x + r, y + r), fill=WHITE)
    r2 = 30 * k
    d.ellipse((x - r2, y - r2, x + r2, y + r2), fill=TEAL)
    return img.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
draw(192).save(os.path.join(OUT, 'icon-192.png'))
draw(512).save(os.path.join(OUT, 'icon-512.png'))
draw(512, scale=0.72, rounded=False).save(os.path.join(OUT, 'icon-maskable-512.png'))
draw(180, scale=0.9, rounded=False).save(os.path.join(OUT, 'apple-touch-icon.png'))
# the same drawing as a vector favicon
path = "M" + " L".join(f"{x - 60:.0f} {y + 5:.0f}" for x, y in smooth(PTS, 6))
gp = "M" + " L".join(f"{x - 60:.0f} {y + 5:.0f}" for x, y in smooth(PTS, 6)[GRAVEL[0] * 6:GRAVEL[1] * 6 + 1])
ex, ey = PTS[-1][0] - 60, PTS[-1][1] + 5
open(os.path.join(OUT, 'favicon.svg'), 'w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="225" fill="#0f5e6b"/>
<path d="{path}" fill="none" stroke="#fff" stroke-width="74" stroke-linecap="round" stroke-linejoin="round"/>
<path d="{gp}" fill="none" stroke="#1b1b1b" stroke-width="74" stroke-linecap="round"/>
<path d="{gp}" fill="none" stroke="#f2b705" stroke-width="42" stroke-dasharray="44 44"/>
<circle cx="{ex}" cy="{ey}" r="62" fill="#fff"/><circle cx="{ex}" cy="{ey}" r="30" fill="#0f5e6b"/></svg>
''')
print("icons written to", OUT, os.listdir(OUT))
