"""Gold brush-line drawings as SVG: tapered strokes on a 1000 x 1000 box.

stroke(points, w): a smooth line through the points (centripetal Catmull-Rom),
thick in the middle, thin at both ends, written as one filled outline.
"""
import math
import os
import numpy as np

GOLD = ('#f6e7c1', '#d8b36e')


def _cr(p0, p1, p2, p3, n):
    def tj(ti, a, b):
        return ti + max(np.linalg.norm(b - a), 1e-6) ** 0.5
    t0 = 0.0
    t1 = tj(t0, p0, p1)
    t2 = tj(t1, p1, p2)
    t3 = tj(t2, p2, p3)
    out = []
    for t in np.linspace(t1, t2, n, endpoint=False):
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
        b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
        out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return out


def smooth(pts, n=14, closed=False):
    P = [np.array(p, float) for p in pts]
    if len(P) == 2:
        return np.array([P[0] + (P[1] - P[0]) * k for k in np.linspace(0, 1, n)])
    if closed:
        Q = [P[-1]] + P + [P[0], P[1]]
    else:
        Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    for i in range(len(Q) - 3):
        out += _cr(Q[i], Q[i + 1], Q[i + 2], Q[i + 3], n)
    out.append(Q[-2] if not closed else Q[1])
    return np.array(out)


def _rdp(P, eps):
    if len(P) < 3:
        return P
    a, b = P[0], P[-1]
    d = b - a
    L = np.hypot(*d)
    if L < 1e-9:
        dist = np.hypot(*(P - a).T)
    else:
        dist = np.abs(d[0] * (P[:, 1] - a[1]) - d[1] * (P[:, 0] - a[0])) / L
    i = int(np.argmax(dist))
    if dist[i] > eps:
        return np.vstack([_rdp(P[: i + 1], eps)[:-1], _rdp(P[i:], eps)])
    return np.array([a, b])


def _ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


class Ink:
    def __init__(self):
        self.paths = []   # (d, opacity)
        self.washes = []  # (d, colour, opacity)
        self.marks = []   # stars: (x, y, r)
        self.hidden = []  # polygons that hide anything drawn after them
        self.g = ''       # transform of the whole drawing

    def hide(self, pts, smooth_it=True):
        P = smooth(pts, n=6, closed=True) if smooth_it else np.array(pts, float)
        self.hidden.append(P)

    def _outside(self, P, skip=()):
        ok = np.ones(len(P), bool)
        for j, V in enumerate(self.hidden):
            if j in skip:
                continue
            x, y = P[:, 0][:, None], P[:, 1][:, None]
            x1, y1 = V[:, 0][None, :], V[:, 1][None, :]
            x2, y2 = np.roll(V[:, 0], -1)[None, :], np.roll(V[:, 1], -1)[None, :]
            c = ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / np.where(y2 == y1, 1e-9, y2 - y1) + x1)
            ok &= (c.sum(1) % 2 == 0)
        return ok

    # a tapered line
    def stroke(self, pts, w=10, a=0.25, b=0.3, lo=0.12, closed=False, belly=0.0, op=1.0, skip=()):
        P = smooth(pts, closed=closed)
        seg = np.hypot(*np.diff(P, axis=0).T)
        s = np.concatenate([[0], np.cumsum(seg)])
        if s[-1] < 1e-6:
            return
        u = s / s[-1]
        if closed:
            wid = np.full_like(u, w)
        else:
            up = lo + (1 - lo) * _ease(u / max(a, 1e-6))
            dn = lo + (1 - lo) * _ease((1 - u) / max(b, 1e-6))
            wid = w * np.minimum(up, dn) * (1 + belly * np.sin(np.pi * u))
        # resample densely so hidden parts cut cleanly
        m = max(int(s[-1] / 2.5), 8)
        uu = np.linspace(0, 1, m)
        P = np.stack([np.interp(uu, u, P[:, 0]), np.interp(uu, u, P[:, 1])], 1)
        wid = np.interp(uu, u, wid)
        T = np.gradient(P, axis=0)
        T /= np.maximum(np.hypot(*T.T), 1e-9)[:, None]
        N = np.stack([-T[:, 1], T[:, 0]], 1)
        L = P + N * wid[:, None] / 2
        R = P - N * wid[:, None] / 2
        ok = self._outside(P, skip) if self.hidden else np.ones(len(P), bool)
        if closed and ok.all():
            self.paths.append((self._poly(L) + ' ' + self._poly(R[::-1]), op))
            return
        i = 0
        while i < len(P):
            if not ok[i]:
                i += 1
                continue
            j = i
            while j < len(P) and ok[j]:
                j += 1
            if j - i >= 2:
                self.paths.append((self._poly(np.vstack([L[i:j], R[i:j][::-1]])), op))
            i = j

    def line(self, pts, w=10, **k):
        self.stroke(pts, w=w, a=0.08, b=0.08, lo=0.45, **k)

    def loop(self, pts, w=8, op=1.0):
        self.stroke(pts, w=w, closed=True, op=op)

    def dot(self, x, y, r, op=1.0):
        pts = [(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 18, endpoint=False)]
        self.paths.append((self._poly(np.array(pts)), op))

    def wash(self, pts, colour, op=0.25, closed=True):
        P = smooth(pts, closed=True)
        self.washes.append((self._poly(P), colour, op))

    def star(self, x, y, r=14):
        self.marks.append((x, y, r))

    @staticmethod
    def _poly(P, eps=0.35):
        P = _rdp(np.asarray(P, float), eps)
        s = 'M' + ' '.join('%.1f %.1f' % (x, y) for x, y in P) + 'Z'
        return s.replace('.0 ', ' ').replace('.0Z', 'Z')

    def svg(self, size=None, gold=GOLD, solid=None):
        sz = '' if size is None else ' width="%d" height="%d"' % (size, size)
        out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"%s>' % sz]
        if not solid:
            out.append('<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1">'
               '<stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>' % gold)
        if self.g:
            out.append('<g transform="%s">' % self.g)
        for d, c, op in self.washes:
            out.append('<path d="%s" fill="%s" fill-opacity="%.2f"/>' % (d, c, op))
        out.append('<g fill="%s">' % (solid or 'url(#g)'))
        for d, op in self.paths:
            out.append('<path d="%s"%s/>' % (d, '' if op >= 1 else ' fill-opacity="%.2f"' % op))
        for x, y, r in self.marks:
            k = r * 0.22
            out.append('<path d="M%.1f %.1fQ%.1f %.1f %.1f %.1fQ%.1f %.1f %.1f %.1fQ%.1f %.1f %.1f %.1fQ%.1f %.1f %.1f %.1fZ"/>' % (
                x, y - r, x + k, y - k, x + r, y, x + k, y + k, x, y + r, x - k, y + k, x - r, y, x - k, y - k, x, y - r))
        out.append('</g>' + ('</g>' if self.g else '') + '</svg>')
        return '\n'.join(out)


# ---- point helpers ----
def arc(cx, cy, rx, ry, a0, a1, n=7):
    return [(cx + rx * math.cos(math.radians(t)), cy + ry * math.sin(math.radians(t))) for t in np.linspace(a0, a1, n)]


def move(pts, dx=0, dy=0, s=1.0, rot=0.0, cx=0, cy=0):
    c, si = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    out = []
    for x, y in pts:
        x, y = (x - cx) * s, (y - cy) * s
        out.append((cx + x * c - y * si + dx, cy + x * si + y * c + dy))
    return out


def flipx(pts, axis=500):
    return [(2 * axis - x, y) for x, y in pts]


def fit(k, margin=60, box=1000, dy=0, flip=False):
    """Centre the drawing in the box with a margin (sets k.g)."""
    import re
    xs, ys = [], []
    for d, *_ in k.paths + [(w[0],) for w in k.washes]:
        nums = list(map(float, re.findall(r'-?\d+(?:\.\d+)?', d)))
        xs += nums[0::2]
        ys += nums[1::2]
    for x, y, r in k.marks:
        xs += [x - r, x + r]
        ys += [y - r, y + r]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    s = min((box - 2 * margin) / (x1 - x0), (box - 2 * margin) / (y1 - y0))
    tx = box / 2 - s * (x0 + x1) / 2
    ty = box / 2 - s * (y0 + y1) / 2 + dy
    k.g = 'translate(%.1f %.1f) scale(%.4f)' % (tx, ty, s)
    if flip:
        k.g = 'translate(%d 0) scale(-1 1) ' % box + k.g
    return s


def frame(root, ang, side=1):
    """Local frame: x along the angle (degrees), y to one side (side=1 or -1)."""
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    def F(x, y):
        y = y * side
        return (root[0] + x * c - y * s, root[1] + x * s + y * c)
    return F


def wing(k, root, ang, L, W, nf=5, side=1, w=7, lift=0.3, rake=0.0, hide=True):
    """A feathered wing from root, pointing at ang. The leading edge bulges to -y,
    the feathers hang to +y. Returns its outline."""
    F = frame(root, ang, side)
    lead = [F(L * t, -W * lift * math.sin(math.pi * min(t * 1.15, 1)) - W * 0.05) for t in (0, 0.2, 0.45, 0.7, 0.88, 1.0)]
    trail = [F(L, 0)]
    tips = []
    for j in range(1, nf + 1):
        t = 1 - j / (nf + 0.6)
        tip = F(L * (t + 0.05 + rake * 0.1), W * (0.55 + 0.45 * math.sin(math.pi * (1 - t) * 0.9)) * (0.75 + 0.25 * t))
        notch = F(L * (t + 0.11), W * (0.32 + 0.2 * (1 - t)))
        trail += [notch, tip] if j > 1 else [tip]
        tips.append((tip, notch))
    trail.append(F(L * 0.02, W * 0.3))
    k.stroke(lead, w=w, a=.1, b=.35, belly=.2)
    k.stroke(trail, w=w * 0.8, a=.15, b=.15)
    for j, (tip, notch) in enumerate(tips[1:]):
        inner = F(L * (1 - (j + 2) / (nf + 0.6) + 0.02), -W * 0.05)
        k.stroke([notch, inner], w=w * 0.45, a=.4, b=.4, op=.8)
    out = lead + trail[::-1][:-1]
    out = lead + trail
    if hide:
        k.hide(out)
    return out


def lobe(k, root, ang, L, W, bend=0.0, w=6.5, shaft=True, hide=True, tipround=0.6):
    """A long feather or petal: narrow at the root, fullest near 0.65, rounded-pointed tip."""
    F = frame(root, ang)
    def wd(u):
        if u < 0.65:
            return W * (0.18 + 0.82 * math.sin(math.pi / 2 * u / 0.65))
        x = (u - 0.65) / 0.35
        return W * max(1 - x ** (1 + tipround * 2), 0) ** 0.6
    def P(u, v):
        return F(L * u, v + bend * L * u * u)
    us = [0.0, 0.2, 0.42, 0.62, 0.78, 0.9, 0.97, 1.0]
    e1 = [P(u, wd(u)) for u in us]
    e2 = [P(u, -wd(u)) for u in us]
    k.stroke(e1, w=w, a=.12, b=.25, belly=.1)
    k.stroke(e2, w=w, a=.12, b=.25, belly=.1)
    if shaft:
        k.stroke([P(u, 0) for u in (0.15, 0.5, 0.86)], w=w * 0.45, a=.2, b=.6, op=.6)
    out = e1 + e2[::-1]
    if hide:
        k.hide(out)
    return out


def fan_wing(k, root, ang, L, nf=6, spread=70, side=1, w=6.5, covert=0.42, fw=0.1):
    """A wing as a fan of feathers. ang = the leading feather; the others turn by
    `spread` degrees toward `side` (1 = clockwise on screen)."""
    F = frame(root, ang, side)
    # the shoulder covers the roots of the feathers
    cv = [F(-10, -8), F(L * covert * 0.5, -L * 0.07), F(L * covert, L * 0.02), F(L * covert * 0.85, L * 0.12),
          F(L * covert * 0.55, L * 0.2), F(L * 0.18, L * 0.2), F(0, L * 0.1)]
    k.stroke(cv[:5], w=w * 1.1, a=.1, b=.3, belly=.15)
    k.stroke(cv[4:] + [cv[0]], w=w * 0.8, a=.3, b=.3, op=.9)
    k.hide(cv)
    for j in range(nf):
        t = j / max(nf - 1, 1)
        a = ang + side * spread * t
        Lj = L * (1 - 0.35 * t ** 1.3)
        base = F(L * 0.08 * (1 - t), L * 0.1 * t)
        lobe(k, base, a, Lj, L * fw * (1 - 0.15 * t), bend=0.06 * side, w=w)


def tube(k, pts, wfun, w=7, hide=True, n=40, ends=(True, True), op=1.0):
    """Two edges either side of a smooth centre line; wfun(u) = half-width.
    Returns (left, right, P) where P(u, v) gives a point across the tube."""
    C = smooth(pts)
    seg = np.hypot(*np.diff(C, axis=0).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    u = s / s[-1]
    T = np.gradient(C, axis=0)
    T /= np.maximum(np.hypot(*T.T), 1e-9)[:, None]
    Nn = np.stack([-T[:, 1], T[:, 0]], 1)
    def P(uu, v):
        x = np.interp(uu, u, C[:, 0]); y = np.interp(uu, u, C[:, 1])
        nx = np.interp(uu, u, Nn[:, 0]); ny = np.interp(uu, u, Nn[:, 1])
        L = math.hypot(nx, ny) or 1
        return (x + nx / L * v, y + ny / L * v)
    us = np.linspace(0, 1, n)
    left = [P(t, wfun(t)) for t in us]
    right = [P(t, -wfun(t)) for t in us]
    k.stroke(left, w=w, a=.08 if ends[0] else .01, b=.2 if ends[1] else .01, lo=.2, op=op)
    k.stroke(right, w=w, a=.08 if ends[0] else .01, b=.2 if ends[1] else .01, lo=.2, op=op)
    if hide:
        k.hide(left + right[::-1], smooth_it=False)
    return left, right, P


def ribbon(k, pts, wd=16, twists=1.5, w=5, hide=True):
    """A floating silk ribbon: constant width that narrows where it turns over."""
    def f(u):
        return wd * (0.25 + 0.75 * abs(math.cos(math.pi * twists * u))) * (1 - 0.5 * u)
    return tube(k, pts, f, w=w, hide=hide)


STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'static', 'oracle')
GOLD_SOLID = '#ead29b'


def out(k, cid):
    """Write the drawing for card cid: a preview with the gradient in tools/art/out/,
    and the one the app uses (one solid gold, no defs) in src/static/oracle/."""
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
    os.makedirs(here, exist_ok=True)
    os.makedirs(STATIC, exist_ok=True)
    open(os.path.join(here, cid + '.svg'), 'w').write(k.svg())
    open(os.path.join(STATIC, cid + '.svg'), 'w').write(_bake(k.svg(solid=GOLD_SOLID)))


def _bake(svg_text):
    """The app's copy: apply the group transform to every point, round to whole units,
    drop repeated points, so the file is small."""
    import re
    m = re.search(r'<g transform="([^"]+)">', svg_text)
    fx, tx, ty, sc = 1, 0.0, 0.0, 1.0
    if m:
        t = m.group(1)
        if 'scale(-1 1)' in t:
            fx = -1
        tr = re.findall(r'translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)', t)[-1]
        tx, ty, sc = float(tr[0]), float(tr[1]), float(tr[2])
        svg_text = svg_text.replace(m.group(0), '').replace('</g></g></svg>', '</g></svg>')
    def tp(x, y):
        X, Y = tx + sc * x, ty + sc * y
        if fx < 0:
            X = 1000 - X
        return int(round(X)), int(round(Y))
    def fix_d(d):
        out = []
        for part in re.findall(r'M[^MZ]*Z', d):
            nums = list(map(float, re.findall(r'-?\d+(?:\.\d+)?', part)))
            pts, last = [], None
            for i in range(0, len(nums) - 1, 2):
                p = tp(nums[i], nums[i + 1])
                if p != last:
                    pts.append(p)
                last = p
            if len(pts) >= 3:
                out.append('M' + ' '.join('%d %d' % p for p in pts) + 'Z')
        return ''.join(out)
    def fix_q(d):   # star paths use Q commands: transform numbers pairwise, keep letters
        toks = re.findall(r'[MQZ]|-?\d+(?:\.\d+)?', d)
        out, nums = [], []
        for t in toks:
            if t in 'MQZ':
                out.append(t)
            else:
                nums.append(float(t))
                if len(nums) == 2:
                    out.append('%d %d' % tp(*nums)); nums = []
        return ''.join(o if o in 'MQZ' else (' ' + o if out[i - 1] not in 'MQZ' else o) for i, o in enumerate(out))
    return re.sub(r' d="([^"]+)"', lambda mm: ' d="%s"' % (fix_q(mm.group(1)) if 'Q' in mm.group(1) else fix_d(mm.group(1))), svg_text)
