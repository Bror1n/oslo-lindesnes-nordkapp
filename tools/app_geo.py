"""Geometry helpers for the web app data build (tools/app_build.py)."""
import math

R = 6371008.8


def hav(la1, lo1, la2, lo2):
    """great-circle distance in metres"""
    p1, p2 = math.radians(la1), math.radians(la2)
    dp = p2 - p1
    dl = math.radians(lo2 - lo1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(min(1.0, math.sqrt(h)))


# ---------- compact encodings (same scheme as Google's encoded polyline) ----------
def _enc(v, out):
    v = ~(v << 1) if v < 0 else (v << 1)
    while v >= 0x20:
        out.append(chr((0x20 | (v & 0x1F)) + 63))
        v >>= 5
    out.append(chr(v + 63))


def enc_ints(vals, delta=False):
    out = []
    prev = 0
    for v in vals:
        v = int(v)
        _enc(v - prev if delta else v, out)
        if delta:
            prev = v
    return "".join(out)


def enc_poly(lats, lons, prec=5):
    out = []
    f = 10 ** prec
    pla = plo = 0
    for la, lo in zip(lats, lons):
        a, o = int(round(la * f)), int(round(lo * f))
        _enc(a - pla, out)
        _enc(o - plo, out)
        pla, plo = a, o
    return "".join(out)


# ---------- merge the routed legs of a stage into one point list with typed edges ----------
PAVED, GRAVEL, FERRY = 0, 1, 2


def merge_stage(stage):
    """-> lat[], lon[], ele[], et[] (edge i is point i -> i+1), explicit ferries [{a, b: point indices, name}], leg[] (routed leg of each edge)"""
    lat, lon, ele, et, leg = [], [], [], [], []
    explicit = []
    push = []                    # [first point of the leg, metres into the leg, length, kind]: stretches where the bike is walked
    names = [f for f in stage["ferries"] if not f.startswith("(")]
    ni = 0
    prev_ferry = False
    for si, seg in enumerate(stage["segs"]):
        co = seg["coords"]
        if seg["ferry"]:
            ia = len(lat)
            for c in co:
                if lat:
                    et.append(FERRY); leg.append(si)
                lat.append(c[1]); lon.append(c[0]); ele.append(None)
            explicit.append({"a": ia, "b": len(lat) - 1, "name": names[ni] if ni < len(names) else None})
            ni += 1
            prev_ferry = True
            continue
        n = len(co)
        k = math.cos(math.radians(co[0][1]))
        cum = [0.0]
        for a, b in zip(co, co[1:]):
            cum.append(cum[-1] + math.hypot((b[0] - a[0]) * k, b[1] - a[1]) * 111200)
        sc = cum[-1] / seg["msg_m"] if seg.get("msg_m") else 1
        gr = []
        for a, b in seg.get("unp_r", []):
            if gr and a - gr[-1][1] < 150:
                gr[-1][1] = b
            else:
                gr.append([a, b])
        # (a "ferry" of a few metres is the end of a road on a quay, where the track touches the boat's line: not a crossing)
        iv = [(a * sc, b * sc, GRAVEL) for a, b in gr if b - a >= 200] + [(a * sc, b * sc, FERRY) for a, b in seg.get("fer_r", []) if b - a >= 100]
        iv.sort()
        ivi = 0
        types = []
        for i in range(n - 1):
            m = (cum[i] + cum[i + 1]) / 2
            while ivi < len(iv) and iv[ivi][1] <= m:
                ivi += 1
            t = PAVED
            j = ivi
            while j < len(iv) and iv[j][0] <= m:
                if m < iv[j][1]:
                    t = max(t, iv[j][2])
                j += 1
            types.append(t)
        for b_ in seg.get("ban_r", []):
            tg = b_[3]
            if "bicycle=yes" in tg or "bicycle=designated" in tg or "bicycle=permissive" in tg or "vehicle=permissive" in tg:
                continue
            kind = "steps" if "highway=steps" in tg else ("nobike" if any(x in tg for x in ("bicycle=no", "bicycle=dismount", "bicycle=private", "bicycle=use_sidepath")) else None)
            if kind and b_[1] - b_[0] >= 15:
                boat = sum(max(0, min(f1, b_[0]) - f0) for f0, f1 in seg.get("fer_r", []))      # ferry metres are not ridden
                push.append([si, (b_[0] - boat) * sc, (b_[1] - b_[0]) * sc, kind])
        start = 0
        first_index = len(lat)
        if lat:
            d = hav(lat[-1], lon[-1], co[0][1], co[0][0])
            if d < 2 and not prev_ferry:
                start = 1          # same point as the end of the previous leg
                first_index = len(lat) - 1
                if n > 1:
                    et.append(types[0]); leg.append(si)
            else:
                et.append(FERRY if prev_ferry else PAVED); leg.append(si - 1 if prev_ferry else si)
        last = ele[-1] if ele and ele[-1] is not None else None
        for i in range(start, n):
            c = co[i]
            e = c[2] if len(c) > 2 else last
            lat.append(c[1]); lon.append(c[0]); ele.append(e)
            last = e
        et.extend(types[start:]); leg.extend([si] * len(types[start:]))
        for p_ in push:
            if p_[0] == si and len(p_) == 4:
                p_.append(first_index)
        prev_ferry = False
    # edge list must have exactly len(points)-1 entries
    assert len(et) == len(lat) - 1, (len(et), len(lat))
    # fill missing elevations (explicit ferry points)
    known = [e for e in ele if e is not None]
    for i in range(len(ele)):
        if ele[i] is None:
            j = i
            while j < len(ele) and ele[j] is None:
                j += 1
            nxt = ele[j] if j < len(ele) else None
            prv = ele[i - 1] if i > 0 else None
            v = prv if prv is not None else (nxt if nxt is not None else (known[0] if known else 0))
            if prv is not None and nxt is not None:
                v = min(prv, nxt)
            ele[i] = v
    assert len(leg) == len(et)
    return lat, lon, ele, et, explicit, leg, push


# ---------- Douglas-Peucker in 3D (elevation scaled), per run of equal edge type ----------
def _dp3(x, y, z, tol):
    n = len(x)
    if n < 3:
        return list(range(n))
    keep = [False] * n
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    t2 = tol * tol
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        ax, ay, az = x[a], y[a], z[a]
        dx, dy, dz = x[b] - ax, y[b] - ay, z[b] - az
        l2 = dx * dx + dy * dy + dz * dz
        dm = -1.0
        im = -1
        if l2 == 0:
            for i in range(a + 1, b):
                px, py, pz = x[i] - ax, y[i] - ay, z[i] - az
                d = px * px + py * py + pz * pz
                if d > dm:
                    dm = d; im = i
        else:
            for i in range(a + 1, b):
                px, py, pz = x[i] - ax, y[i] - ay, z[i] - az
                t = (px * dx + py * dy + pz * dz) / l2
                if t < 0:
                    t = 0.0
                elif t > 1:
                    t = 1.0
                ex, ey, ez = px - t * dx, py - t * dy, pz - t * dz
                d = ex * ex + ey * ey + ez * ez
                if d > dm:
                    dm = d; im = i
        if dm > t2:
            keep[im] = True
            stack.append((a, im)); stack.append((im, b))
    return [i for i in range(n) if keep[i]]


def simplify(lat, lon, ele, et, tol=4.0, zscale=1.5, ferry_tol=40.0):
    """-> indices of the points to keep; edge types stay piecewise constant between kept points"""
    n = len(lat)
    if n < 3:
        return list(range(n))
    la0, lo0 = lat[0], lon[0]
    kx = 111320 * math.cos(math.radians(sum(lat) / n))
    x = [(lo - lo0) * kx for lo in lon]
    y = [(la - la0) * 110540 for la in lat]
    keep = []
    i = 0
    while i < n - 1:
        j = i
        while j < n - 1 and et[j] == et[i]:
            j += 1
        # points i..j form one run
        if et[i] == FERRY:
            idx = _dp3(x[i:j + 1], y[i:j + 1], [0.0] * (j - i + 1), ferry_tol)
        else:
            idx = _dp3(x[i:j + 1], y[i:j + 1], [e * zscale for e in ele[i:j + 1]], tol)
        for q in idx:
            if not keep or keep[-1] != i + q:
                keep.append(i + q)
        i = j
    return keep


# ---------- a stage track with chainage and a grid index for nearest-point queries ----------
class Track:
    CELL = 0.02

    def __init__(self, lat, lon, ele, et):
        self.lat, self.lon, self.ele, self.et = lat, lon, ele, et
        n = len(lat)
        self.cum = [0.0] * n                      # ride metres, ferries excluded
        self.elen = [0.0] * (n - 1)
        for i in range(n - 1):
            d = hav(lat[i], lon[i], lat[i + 1], lon[i + 1])
            self.elen[i] = d
            self.cum[i + 1] = self.cum[i] + (0.0 if et[i] == FERRY else d)
        self.ride_m = self.cum[-1]
        self.grid = {}
        c = self.CELL
        for i in range(n - 1):
            if et[i] == FERRY:
                continue
            a0, a1 = sorted((int(math.floor(lat[i] / c)), int(math.floor(lat[i + 1] / c))))
            b0, b1 = sorted((int(math.floor(lon[i] / (2 * c))), int(math.floor(lon[i + 1] / (2 * c)))))
            for a in range(a0, a1 + 1):                # every cell the edge can pass through
                for b in range(b0, b1 + 1):
                    self.grid.setdefault((a, b), []).append(i)
        self.bbox = (min(lat), max(lat), min(lon), max(lon))

    def _seg(self, i, la, lo, k):
        ax, ay = (self.lon[i] - lo) * k, self.lat[i] - la
        bx, by = (self.lon[i + 1] - lo) * k, self.lat[i + 1] - la
        dx, dy = bx - ax, by - ay
        l2 = dx * dx + dy * dy
        t = 0.0 if l2 == 0 else max(0.0, min(1.0, -(ax * dx + ay * dy) / l2))
        ex, ey = ax + t * dx, ay + t * dy
        return ex * ex + ey * ey, t

    def project(self, la, lo, maxd=None):
        """nearest point on the road part of the track -> (dist_m, chain_m, lat, lon) or None"""
        b = self.bbox
        k = math.cos(math.radians(la))
        if maxd is not None:
            pad = maxd / 111000.0
            if la < b[0] - pad or la > b[1] + pad or lo < b[2] - pad / max(k, .2) or lo > b[3] + pad / max(k, .2):
                return None
            c = self.CELL
            r = int(pad / c) + 1
            rl = int(pad / max(k, .2) / (2 * c)) + 1
            ci, cj = int(math.floor(la / c)), int(math.floor(lo / (2 * c)))
            cand = []
            for a in range(ci - r, ci + r + 1):
                for bb in range(cj - rl, cj + rl + 1):
                    cand.extend(self.grid.get((a, bb), ()))
        else:
            cand = [i for i in range(len(self.et)) if self.et[i] != FERRY]
        best = None
        for i in cand:
            d2, t = self._seg(i, la, lo, k)
            if best is None or d2 < best[0]:
                best = (d2, i, t)
        if best is None:
            return None
        d2, i, t = best
        d = math.sqrt(d2) * 111195.0
        if maxd is not None and d > maxd:
            return None
        return (d, self.cum[i] + t * self.elen[i],
                self.lat[i] + t * (self.lat[i + 1] - self.lat[i]), self.lon[i] + t * (self.lon[i + 1] - self.lon[i]))

    def at(self, m):
        """position at ride chainage m (metres)"""
        cum = self.cum
        lo_, hi_ = 0, len(cum) - 1
        while hi_ - lo_ > 1:
            mid = (lo_ + hi_) // 2
            if cum[mid] <= m:
                lo_ = mid
            else:
                hi_ = mid
        i = lo_
        while i < len(self.et) - 1 and self.et[i] == FERRY and cum[i + 1] <= m:
            i += 1
        L = cum[i + 1] - cum[i]
        t = 0 if L <= 0 else max(0.0, min(1.0, (m - cum[i]) / L))
        return self.lat[i] + t * (self.lat[i + 1] - self.lat[i]), self.lon[i] + t * (self.lon[i + 1] - self.lon[i])


def cum_up(ele, thr=6):
    """metres climbed up to each point, counting rises of `thr` or more (close to BRouter's own filter)"""
    out = []
    up = 0.0
    ref = None
    for e in ele:
        if ref is None:
            ref = e
        elif e - ref >= thr:
            up += e - ref; ref = e
        elif ref - e >= thr:
            ref = e
        out.append(up)
    return out


def updown(ele, thr=12):
    up = dn = 0.0
    ref = None
    for e in ele:
        if ref is None:
            ref = e
            continue
        if e - ref >= thr:
            up += e - ref; ref = e
        elif ref - e >= thr:
            dn += ref - e; ref = e
    return up, dn


def profile(track, step=50.0):
    """road profile resampled every `step` metres of riding -> xs (m), zs (m)"""
    cum, ele, et = track.cum, track.ele, track.et
    xs, zs = [], []
    total = track.ride_m
    n = int(total // step)
    i = 0
    for q in range(n + 1):
        m = q * step
        while i < len(cum) - 2 and (cum[i + 1] < m or et[i] == FERRY):
            i += 1
        L = cum[i + 1] - cum[i]
        t = 0 if L <= 0 else max(0.0, min(1.0, (m - cum[i]) / L))
        xs.append(m); zs.append(ele[i] + t * (ele[i + 1] - ele[i]))
    return xs, zs


def smooth(z, w=2):
    n = len(z)
    out = [0.0] * n
    for i in range(n):
        a, b = max(0, i - w), min(n, i + w + 1)
        out[i] = sum(z[a:b]) / (b - a)
    return out


def climbs(track, step=50.0, min_gain=80, min_len=800, min_grade=0.025):
    """significant climbs -> [start_km, end_km, gain_m, avg_pct, steepest_km_pct]"""
    xs, zr = profile(track, step)
    return _climbs(xs, zr, step, min_gain, min_len, min_grade)


def descents(track, step=50.0, min_drop=250, min_len=2000, min_grade=0.04):
    """long descents, found as the climbs of the stage ridden backwards -> [start_km, end_km, drop_m, avg_pct, steepest_km_pct]"""
    xs, zr = profile(track, step)
    if len(xs) < 20:
        return []
    total = xs[-1]
    back = _climbs([total - x for x in reversed(xs)], list(reversed(zr)), step, min_drop, min_len, min_grade)
    # (never before the start of the stage: the sampled length can be a few metres short of the rounded one)
    return sorted([max(0.0, round((total - b * 1000) / 1000, 1)), max(0.0, round((total - a * 1000) / 1000, 1)), g, p, s] for a, b, g, p, s in back)


def _climbs(xs, zr, step, min_gain, min_len, min_grade):
    if len(xs) < 20:
        return []
    z = smooth(zr, 2)
    n = len(z)
    out = []
    i = 0
    w = int(500 / step)
    w2 = int(1000 / step)
    while i < n - 1:
        top = i
        j = i + 1
        while j < n:
            if z[j] > z[top]:
                top = j
            elif z[top] - z[j] > max(25.0, 0.15 * (z[top] - z[i])):
                break
            j += 1
        if top == i:
            i += 1
            continue
        s = min(range(i, top + 1), key=lambda q: z[q])
        while s < top - w and z[s + w] - z[s] < 0.012 * 500:
            s += 1
        t = top
        while t > s + w and z[t] - z[t - w] < 0.012 * 500:
            t -= 1
        gain = z[t] - z[s]
        length = xs[t] - xs[s]
        if gain >= min_gain and length >= min_len and gain / length >= min_grade:
            steep = max((z[min(q + w2, t)] - z[q]) / (xs[min(q + w2, t)] - xs[q]) for q in range(s, max(s + 1, t - w2 // 2)))
            out.append([round(xs[s] / 1000, 1), round(xs[t] / 1000, 1), int(round(gain)), round(100 * gain / length, 1), round(100 * steep, 1)])
            i = top
        else:
            # A climb that runs out onto a long level stretch before the road rises again fails the test as a whole:
            # the level part thins it out. So look at its first part on its own, from the foot for as long as the
            # road keeps rising (at least 1.2 % over the next 500 m, or over the next 1.5 km).
            e = s
            while e < top:
                nx = min(e + w, top)
                far = min(e + 3 * w, top)                  # a level part of up to a kilometre does not end the climb
                if z[nx] - z[e] < 0.012 * (xs[nx] - xs[e]) and z[far] - z[e] < 0.012 * (xs[far] - xs[e]):
                    break
                e = nx
            while e > s + w and z[e] - z[e - w] < 0.012 * 500:
                e -= 1
            gain = z[e] - z[s]
            length = xs[e] - xs[s]
            if e < t and gain >= min_gain and length >= min_len and gain / length >= min_grade:
                steep = max((z[min(q + w2, e)] - z[q]) / (xs[min(q + w2, e)] - xs[q]) for q in range(s, max(s + 1, e - w2 // 2)))
                out.append([round(xs[s] / 1000, 1), round(xs[e] / 1000, 1), int(round(gain)), round(100 * gain / length, 1), round(100 * steep, 1)])
                i = e
            else:
                i = max(i + 1, s if s > i else i + 1)
    return out
