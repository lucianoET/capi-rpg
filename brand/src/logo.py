# Gera os SVGs da marca CAPI (Capi em voxels + letreiro em blocos).
# Uso: python3 brand/src/logo.py brand/logo
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from capi_grid import build, COL
OUT = sys.argv[1]
C = COL
HEAD = build()
HEADCROP = [r[14:29] for r in build()[:15]]
def dark(h, f=.72):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    return '#%02x%02x%02x' % (int(r*f), int(g*f), int(b*f))

FONT = {  # 5x7
 'C': ["01111","11000","11000","11000","11000","11000","01111"],
 'A': ["01110","11011","11011","11111","11011","11011","11011"],
 'P': ["11110","11011","11011","11110","11000","11000","11000"],
 'I': ["11111","01110","01110","01110","01110","01110","11111"],
}
def voxels(grid, colors, x0, y0, s, depth=.32):
    """Pixel grid -> rects with a 3D extrusion (down-right) and top highlight."""
    out_back, out_side, out_face = [], [], []
    d = s * depth
    for j, row in enumerate(grid):
        for i, ch in enumerate(row):
            if ch in '.0': continue
            col = colors(ch) if callable(colors) else colors[ch]
            x, y = x0 + i*s, y0 + j*s
            out_side.append(f'<rect x="{x+d:.2f}" y="{y+d:.2f}" width="{s:.2f}" height="{s:.2f}" fill="{dark(col,.6)}"/>')
            out_face.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{s+.3:.2f}" height="{s+.3:.2f}" fill="{col}"/>')
    return ''.join(out_side) + ''.join(out_face)

CW, CH = 29, 18   # tamanho útil da Capi de perfil (sem a última coluna/linha vazias)
def capi(x0, y0, s): return voxels(HEAD, C, x0, y0, s)
def cabeca(x0, y0, s): return voxels(HEADCROP, C, x0, y0, s)   # 16 x 15
def word(text, x0, y0, s, face, gap=1):
    g, x = [], x0
    for ch in text:
        g.append(voxels(FONT[ch], lambda c: face, x, y0, s, .38)); x += (5+gap)*s
    return ''.join(g), x - gap*s - x0
BIOMAS = ['#2e8ba8','#c9832e','#3f8a3a','#d8a23c','#2f7d5a','#7f9fb5','#2aa7a0','#3d6b4f','#7a7f8c']
def strip(x0, y0, w, h):
    n = len(BIOMAS); cw = w / n
    return ''.join(f'<rect x="{x0+i*cw:.2f}" y="{y0:.2f}" width="{cw+.4:.2f}" height="{h}" fill="{c}"/>' for i, c in enumerate(BIOMAS))
FONTS = "font-family=\"Nunito, 'Trebuchet MS', Arial, sans-serif\""
LEMA = 'uma jornada pelos biomas do Brasil'
def svg(w, h, body, bg=None, rx=0):
    b = f'<rect width="{w}" height="{h}" rx="{rx}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}" shape-rendering="crispEdges">{b}{body}</svg>\n'
def save(name, s): open(os.path.join(OUT, name), 'w').write(s)

# 1) principal horizontal: Capi + CAPI + faixa dos 9 biomas + lema
def horizontal(face, sub, bg=None):
    s = 7; cw = CW*s; L = 16
    wx = 20 + cw + 34; wy = 22
    wtxt, ww = word('CAPI', wx, wy, L, face)
    body = capi(20, 26, s) + wtxt + strip(wx, wy + 7*L + 16, ww, 10)
    body += f'<text x="{wx}" y="{wy+7*L+58}" {FONTS} font-size="22" font-weight="800" fill="{sub}" shape-rendering="auto">{LEMA}</text>'
    return svg(wx + ww + 30, 210, body, bg)
save('capi-logo.svg', horizontal('#6b3d1c', '#8a6335'))
save('capi-logo-escuro.svg', horizontal('#ffe9c2', '#ffd27a'))
# 2) empilhado
def vertical(face, sub, bg=None):
    W = 440; s = 11; L = 15
    wtxt, ww = word('CAPI', 0, 0, L, face)
    wx = (W - ww)/2; wy = 18 + CH*s + 26
    wtxt, _ = word('CAPI', wx, wy, L, face)
    body = capi((W - CW*s)/2, 18, s) + wtxt + strip(wx, wy + 7*L + 16, ww, 9)
    body += f'<text x="{W/2}" y="{wy+7*L+56}" text-anchor="middle" {FONTS} font-size="20" font-weight="800" fill="{sub}" shape-rendering="auto">{LEMA}</text>'
    return svg(W, wy + 7*L + 76, body, bg)
save('capi-logo-vertical.svg', vertical('#6b3d1c', '#8a6335'))
save('capi-logo-vertical-escuro.svg', vertical('#ffe9c2', '#ffd27a'))
# 3) alternativa A: selo de pergaminho (mesma linguagem do mapa da jornada)
def selo():
    import math
    W = 512; c = W/2; s = 10.5; L = 11
    body = f'<g shape-rendering="auto"><circle cx="{c}" cy="{c}" r="250" fill="#8a6335"/><circle cx="{c}" cy="{c}" r="239" fill="#e8d9b0"/>'
    body += f'<circle cx="{c}" cy="{c}" r="222" fill="none" stroke="#8a6335" stroke-opacity=".5" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/>'
    for i, col in enumerate(BIOMAS):
        a = math.radians(152 - i*15.5)
        body += f'<circle cx="{c+214*math.cos(a):.1f}" cy="{c+214*math.sin(a):.1f}" r="12" fill="{col}" stroke="#5a3416" stroke-width="3"/>'
    body += '</g>'
    body += capi(c - CW*s/2, 92, s)
    wtxt, ww = word('CAPI', 0, 0, L, '#6b3d1c')
    wtxt, _ = word('CAPI', c - ww/2, 92 + CH*s + 26, L, '#6b3d1c')
    return svg(W, W, body + wtxt)
save('capi-selo.svg', selo())
# 4) alternativa B: letreiro com a Capi andando em cima da faixa dos biomas
def letreiro(face='#6b3d1c'):
    L = 22; s = 3.4; top = CH*s + 6
    wtxt, ww = word('CAPI', 24, top, L, face)
    y = top + 7*L + 22
    body = wtxt + strip(24, y, ww, 14) + capi(24 + ww - CW*s + 4, top - CH*s + 1, s)
    return svg(ww + 56, y + 40, body)
save('capi-letreiro.svg', letreiro())
# 5) ícone de app/PWA: cabeça de perfil num quadrado azul-Pantanal
def icone(maskable=False):
    # Capi nadando: a cabeça sai da água, como capivara de verdade
    W = 512; s = 24 if not maskable else 19
    hx = (W - 15*s)/2 + s*1.6; hy = (W - 13*s)/2 - s*.6
    wl = hy + 9.6*s   # linha d'água logo abaixo da boca
    body = f'<rect width="{W}" height="{W}" rx="{0 if maskable else 112}" fill="#2e8ba8" shape-rendering="auto"/>'
    body += cabeca(hx, hy, s)
    clip = '' if maskable else ' clip-path="url(#r)"'
    body += f'<defs><clipPath id="r"><rect width="{W}" height="{W}" rx="112"/></clipPath></defs>'
    body += f'<g{clip}><rect x="0" y="{wl:.0f}" width="{W}" height="{W-wl:.0f}" fill="#1f6f88"/>'
    body += f'<rect x="{hx-s*1.2:.0f}" y="{wl:.0f}" width="{s*14.5:.0f}" height="{s*.45:.0f}" fill="#bfe6f2"/>'
    body += f'<rect x="{hx+s*2:.0f}" y="{wl+s*1.6:.0f}" width="{s*3:.0f}" height="{s*.35:.0f}" fill="#7fc0dc"/><rect x="{hx+s*9:.0f}" y="{wl+s*2.4:.0f}" width="{s*2:.0f}" height="{s*.35:.0f}" fill="#7fc0dc"/></g>'
    return svg(W, W, body)
save('capi-icone.svg', icone())
save('capi-icone-maskable.svg', icone(True))
save('favicon.svg', icone())
print('ok')
