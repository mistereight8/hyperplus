# "EDIZIONE SILE" sotto alla lineetta del titolo: copertina della pagina di prova e finale della sigla (stessa inquadratura)
import math, sys, glob, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S = 4; F = ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/anton/Anton-Regular.ttf', 29 * S)
T = 'EDIZIONE SILE'; SP = 5.5 * S
larg = sum(F.getlength(c) + SP for c in T) - SP
L = Image.new('RGBA', (int(larg) + 80 * S, 70 * S)); m = Image.new('L', L.size, 0); d = ImageDraw.Draw(m); x = 40 * S
for c in T: d.text((x, 14 * S), c, font=F, fill=255); x += F.getlength(c) + SP
bordo = Image.new('L', L.size, 0); db = ImageDraw.Draw(bordo); x = 40 * S
for c in T: db.text((x, 14 * S), c, font=F, fill=255, stroke_width=int(3.2 * S), stroke_fill=255); x += F.getlength(c) + SP
box = m.getbbox(); g = Image.new('RGB', (1, L.height))
for y in range(L.height):
    u = min(1, max(0, (y - box[1]) / (box[3] - box[1]))); a, b = ((255, 246, 208), (255, 214, 120)); g.putpixel((0, y), tuple(int(p + (q - p) * u) for p, q in zip(a, b)))
L.paste((22, 12, 34, 255), (0, 0), bordo); L.paste(g.resize(L.size), (0, 0), m)
cy = (box[1] + box[3]) / 2
L = L.rotate(math.degrees(math.atan2(55, 764)), Image.BICUBIC, expand=True, center=None)
w, h = L.width // S, L.height // S; L = L.resize((w, h), Image.LANCZOS)
CX, CY = 900, 535                                              # sotto a "CLUB": lontana dal nome dello studio
def metti(im, k=1.0):
    o = L if k >= 1 else Image.merge('RGBA', (*L.split()[:3], L.split()[3].point(lambda v: int(v * k))))
    im.paste(o, (int(CX - w / 2), int(CY - h / 2)), o); return im
if __name__ == '__main__':
    c = metti(Image.open('/home/claude/artefatto/copertina.jpg').convert('RGB')); c.save('ed/copertina.jpg', quality=90, optimize=True, progressive=True)
    c.resize((1280, 720)).save('/tmp/cop.jpg', quality=92)
    if len(sys.argv) > 1:
        for n in range(500, 576):
            metti(Image.open(f'tutti/{n:03d}.jpg').convert('RGB'), min(1, (n - 499) / 9)).save(f'ed/{n:03d}.png')
