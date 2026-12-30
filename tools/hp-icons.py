# Set di icone di Hyper+ (griglia 20 × 20, origine in alto a sinistra): genera Swift e JavaScript dalla stessa specifica.
# Operazioni: L(punti, close, acc, dash, w) linea · C(cx, cy, r, fill, acc, w) cerchio · A(cx, cy, r, da, a, acc) arco (gradi, y in basso,
# senso orario da +x) · R(x, y, w, h, r, fill, acc) rettangolo · Q(da, [(a, c1, c2)], close, acc) curve
import math, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def L(pts, close=False, acc=False, dash=False, w=1.0): return ("L", pts, close, acc, dash, w)
def C(cx, cy, r, fill=False, acc=False, w=1.0): return ("C", cx, cy, r, fill, acc, w)
def A(cx, cy, r, a0, a1, acc=False, w=1.0): return ("A", cx, cy, r, a0, a1, acc, w)
def R(x, y, w, h, r=0, fill=False, acc=False, lw=1.0): return ("R", x, y, w, h, r, fill, acc, lw)
def Q(p0, segs, close=False, acc=False): return ("Q", p0, segs, close, acc)
plus = lambda cx, cy, s=2.4: [L([(cx, cy - s), (cx, cy + s)], acc=True, w=1.25), L([(cx - s, cy), (cx + s, cy)], acc=True, w=1.25)]
star = []
for i in range(10):
    a = -math.pi / 2 + i * math.pi / 5; r = 7.4 if i % 2 == 0 else 3.2
    star.append((round(10 + r * math.cos(a), 2), round(10.6 + r * math.sin(a), 2)))
ICONS = {
  "chat": [R(2.5, 3.5, 15, 10.5, 3), L([(6, 14), (5, 17.5), (10, 14)]), C(10, 8.75, 1.15, fill=True, acc=True)],
  "perme": [C(10, 10, 7.2), C(10, 10, 3.9, w=0.85), C(10, 10, 1.5, fill=True, acc=True)],
  "send": [L([(3, 12), (3, 17), (17, 17), (17, 12)]), L([(10, 13.5), (10, 3)], acc=True, w=1.15), L([(6.5, 6.5), (10, 3), (13.5, 6.5)], acc=True, w=1.15)],
  "pratiche": [L([(4, 2.5), (12.5, 2.5), (16, 6), (16, 17.5), (4, 17.5)], close=True), L([(12.5, 2.5), (12.5, 6), (16, 6)], w=0.85),
               L([(6.8, 8), (11, 8)], w=0.85), C(11.3, 13.3, 2.6, acc=True, w=1.1)],
  "todo": [L([(3, 6), (4.7, 7.7), (7.5, 4.4)], acc=True, w=1.2), L([(10, 6), (17, 6)]), R(3, 11.6, 4, 4, 0.8, lw=0.9), L([(10, 13.6), (17, 13.6)])],
  "radar": [C(10, 10, 7.3), C(10, 10, 3.9, w=0.8), L([(10, 10), (15.2, 4.8)], acc=True, w=1.2), C(12.9, 12.6, 1.25, fill=True, acc=True)],
  "windows": [R(2.5, 3.5, 15, 13, 1.5), L([(10, 3.5), (10, 16.5)], w=0.85), L([(10, 10), (17.5, 10)], w=0.85), R(11.2, 11.2, 5.1, 4.1, 0, fill=True, acc=True)],
  "phone": [R(6, 2.5, 8, 15, 2), L([(8.8, 14.8), (11.2, 14.8)], acc=True, w=1.3)],
  "star": [L(star, close=True), C(10, 10.9, 1.1, fill=True, acc=True)],
  "handoff": [R(4, 4, 12, 13.5, 1.5), R(7, 2.5, 6, 3, 1, lw=0.9), L([(7, 9), (13, 9)], w=0.85),
              L([(7, 13), (12.8, 13)], acc=True, w=1.1), L([(10.8, 11), (12.8, 13), (10.8, 15)], acc=True, w=1.1)],
  "game": [R(2.2, 5.5, 15.6, 9.5, 4.2), L([(6.6, 8.2), (6.6, 12.4)]), L([(4.5, 10.3), (8.7, 10.3)]), C(12.2, 11.6, 1.05, fill=True, acc=True), C(14.8, 8.9, 1.05, fill=True, acc=True)],
  "camera": [R(2.5, 6, 15, 10.5, 2), L([(6.6, 6), (8, 3.6), (12, 3.6), (13.4, 6)]), C(10, 11.2, 3.2), C(10, 11.2, 1.15, fill=True, acc=True)],
  "print": [L([(5.5, 7.5), (5.5, 2.8), (14.5, 2.8), (14.5, 7.5)]), R(2.5, 7.5, 15, 6.5, 1.5), R(5.5, 11.5, 9, 6, 0.5), L([(7.6, 14.6), (12.4, 14.6)], acc=True, w=1.2)],
  "coin": [C(10, 10, 7.2), C(10, 10, 5, w=0.75)] + plus(10, 10, 2.3),
  "crown": [L([(3, 15.5), (3, 7.5), (7, 11), (10, 5.5), (13, 11), (17, 7.5), (17, 15.5)], close=True), C(10, 3.6, 1.15, fill=True, acc=True)],
  "bell": [Q((5, 14), [((10, 3.5), (5, 6.2), (7, 3.5)), ((15, 14), (13, 3.5), (15, 6.2))]), L([(3.5, 14), (16.5, 14)]),
           C(10, 16.4, 1.45, fill=True, acc=True)],
  "mic": [R(7.5, 2.5, 5, 9.5, 2.5), A(10, 9.5, 5.3, 0, 180), L([(10, 14.8), (10, 17.3)]), L([(7, 17.4), (13, 17.4)]),
          L([(10, 5.2), (10, 8.6)], acc=True, w=1.2)],
  "megaphone": [L([(3, 8), (3, 12), (6, 12), (13, 16), (13, 4), (6, 8)], close=True), L([(6, 8), (6, 12)], w=0.85),
                A(13, 10, 3.4, -40, 40, acc=True, w=1.1), A(13, 10, 6, -40, 40, acc=True, w=1.1)],
  "scales": [L([(10, 3), (10, 16.8)]), L([(5.5, 16.8), (14.5, 16.8)]), L([(3.5, 6), (16.5, 6)]),
             L([(3.5, 6), (1.6, 11)], w=0.85), L([(3.5, 6), (5.4, 11)], w=0.85), A(3.5, 11, 2.4, 0, 180),
             L([(16.5, 6), (14.6, 11)], w=0.85), L([(16.5, 6), (18.4, 11)], w=0.85), A(16.5, 11, 2.4, 0, 180),
             C(10, 6, 1.25, fill=True, acc=True)],
  "person": [C(8, 6.8, 3.2), A(8, 17.5, 5.6, 180, 360)] + plus(15.6, 8, 2.3),
  "group": [C(7, 7.5, 2.6), A(7, 17, 4.6, 180, 360), C(13.6, 7.5, 2.6, w=0.85), A(13.6, 17, 4.6, 200, 360, w=0.85)] + plus(17, 3.5, 1.8),
  "knock": [R(4.5, 2.5, 10, 15, 1), C(12, 10.5, 1.05, fill=True, acc=True), L([(16.6, 7.2), (18.2, 6.2)], acc=True, w=1.1),
            L([(16.8, 10.5), (18.6, 10.5)], acc=True, w=1.1), L([(16.6, 13.8), (18.2, 14.8)], acc=True, w=1.1)],
  "five": [L([(5, 17.5), (9.2, 7)]), L([(15, 17.5), (10.8, 7)]), L([(10, 4.3), (10, 1.8)], acc=True, w=1.15),
           L([(6.6, 5.3), (5, 3.7)], acc=True, w=1.15), L([(13.4, 5.3), (15, 3.7)], acc=True, w=1.15)],
  "update": [C(10, 10, 7.2), L([(10, 14), (10, 6)], acc=True, w=1.2), L([(6.8, 9), (10, 5.8), (13.2, 9)], acc=True, w=1.2)],
  "folder": [L([(2.5, 5), (8, 5), (9.6, 7.2), (17.5, 7.2), (17.5, 16.5), (2.5, 16.5)], close=True), L([(5.5, 12.5), (10.5, 12.5)], acc=True, w=1.2)],
  "compose": [L([(9.5, 4), (3.5, 4), (3.5, 16.5), (16, 16.5), (16, 10.5)]), L([(8.2, 11.8), (16.5, 3.5)], acc=True, w=1.3), L([(7.6, 12.4), (8.2, 11.8)], acc=True, w=1.3)],
  "plusi": [L([(10, 4), (10, 16)], w=1.25), L([(4, 10), (16, 10)], w=1.25)],
  "tools": [L([(3, 17), (3, 4), (16, 17)], close=True), L([(5.7, 14.4), (5.7, 9.8), (10.3, 14.4)], close=True, w=0.8),
            L([(6.5, 17), (6.5, 15.9)], w=0.8), L([(9.5, 17), (9.5, 15.9)], w=0.8), L([(12.5, 17), (12.5, 15.9)], w=0.8)] + plus(15.6, 5.7, 2.5),
  "plan": [R(2.5, 3.5, 15, 13, 0), L([(10, 3.5), (10, 8.5)], w=0.85), L([(2.5, 10), (6.5, 10)], w=0.85), A(2.5, 10, 4, 0, 90, w=0.85),
           C(14, 12.5, 1.3, fill=True, acc=True), C(6.5, 6.5, 1.3, fill=True, acc=True)],
  "transfer": [L([(4, 7), (16, 7)]), L([(13, 4), (16, 7), (13, 10)]), L([(16, 13), (4, 13)], acc=True, w=1.1), L([(7, 10), (4, 13), (7, 16)], acc=True, w=1.1)],
}

def fmt(v): return repr(float(v)) if not isinstance(v, bool) else ("true" if v else "false")
# ---------- Swift ----------
sw = []
for name, ops in ICONS.items():
    sw.append('        case .%s:' % name)
    for o in ops:
        if o[0] == "L":
            _, pts, close, acc, dash, w = o
            sw.append('            stroke(poly([%s], close: %s), %s, %s, dashed: %s)' % (", ".join("(%s, %s)" % (fmt(x), fmt(y)) for x, y in pts), fmt(close), "acc" if acc else "ink", fmt(w), fmt(dash)))
        elif o[0] == "C":
            _, cx, cy, r, fill, acc, w = o
            sw.append('            circle(%s, %s, %s, fill: %s, %s, %s)' % (fmt(cx), fmt(cy), fmt(r), fmt(fill), "acc" if acc else "ink", fmt(w)))
        elif o[0] == "A":
            _, cx, cy, r, a0, a1, acc, w = o
            sw.append('            arc(%s, %s, %s, %s, %s, %s, %s)' % (fmt(cx), fmt(cy), fmt(r), fmt(a0), fmt(a1), "acc" if acc else "ink", fmt(w)))
        elif o[0] == "R":
            _, x, y, w2, h, r, fill, acc, lw = o
            sw.append('            rect(%s, %s, %s, %s, %s, fill: %s, %s, %s)' % (fmt(x), fmt(y), fmt(w2), fmt(h), fmt(r), fmt(fill), "acc" if acc else "ink", fmt(lw)))
        elif o[0] == "Q":
            _, p0, segs, close, acc = o
            sw.append('            curve((%s, %s), [%s], close: %s, %s)' % (fmt(p0[0]), fmt(p0[1]), ", ".join("((%s, %s), (%s, %s), (%s, %s))" % (fmt(a[0]), fmt(a[1]), fmt(b[0]), fmt(b[1]), fmt(c[0]), fmt(c[1])) for a, b, c in segs), fmt(close), "acc" if acc else "ink"))
swift = open(os.path.join(HERE, 'hp-icons', 'HPIcons.swift.in')).read().replace('{{CASES}}', ", ".join(ICONS.keys())).replace('{{DRAW}}', "\n".join(sw))
open(os.path.join(HERE, '..', 'Sources', 'HPIcons.swift'), 'w').write(swift)
# ---------- JS ----------
js = open(os.path.join(HERE, 'hp-icons', 'hp-icons.js.in')).read().replace('{{SPEC}}', json.dumps(ICONS, separators=(",", ":")))
open(os.path.join(HERE, '..', 'connect', 'hub', 'app', 'hp-icons.js'), 'w').write(js)
print(len(ICONS), "icone")
