# Genera el logo de Tiendo en SVG (coordenadas del dibujo original a 1932 px).
OSC = "#1C252E"; AM = "#FEB703"; AM_ONDA = "#F19B0A"; BL_ONDA = "#D9DBDA"
AM_CLARO = "#FFD54F"; AM_HONDO = "#F39A05"

def estrella(cx, cy, s):
    return f"M{cx} {cy-s}Q{cx} {cy} {cx+s} {cy}Q{cx} {cy} {cx} {cy+s}Q{cx} {cy} {cx-s} {cy}Q{cx} {cy} {cx} {cy-s}Z"

def toldo():
    tl, tr, bl, br, yt, yb = 738, 1192, 632, 1292, 560, 654
    n = 7; wt = (tr-tl)/n; wb = (br-bl)/n
    r = 47.1
    trap = f"M{tl} {yt}H{tr}L{br} {yb}H{bl}Z"
    discos = "".join(f'<circle cx="{bl+wb*(i+.5):.1f}" cy="{yb}" r="{r}"/>' for i in range(n))
    sombra = f'<g fill="{OSC}" stroke="{OSC}" stroke-width="42" stroke-linejoin="round"><path d="{trap}"/>{discos}</g>'
    rayas = ""
    for i in range(n):
        c = AM if i % 2 == 0 else "#FFFFFF"
        rayas += f'<path fill="{c}" d="M{tl+wt*i:.1f} {yt-2}H{tl+wt*(i+1):.1f}L{bl+wb*(i+1):.1f} {yb+1}H{bl+wb*i:.1f}Z"/>'
    ondas = ""
    for i in range(n):
        c = AM_ONDA if i % 2 == 0 else BL_ONDA
        x0 = bl+wb*i; cx = x0+wb/2
        ondas += f'<path fill="{c}" d="M{x0:.1f} {yb-7}H{x0+wb:.1f}V{yb}A{r} {r} 0 0 1 {x0:.1f} {yb}Z"/>'
    clip = f'<clipPath id="tr"><path d="{trap}"/></clipPath>'
    return clip, sombra + f'<g clip-path="url(#tr)">{rayas}</g>' + ondas

FLECHA = ("M640 898C560 962 540 1078 660 1116C790 1156 1005 1118 1145 1030L1302 902L1364 914L1386 714"
          "L1202 794L1252 830C1132 948 985 1050 822 1076C700 1092 606 1054 594 998C588 960 608 924 640 898Z")

def marca(fondo_oscuro=False, chico=False):
    clip, tld = toldo()
    asa = "#FFFFFF" if fondo_oscuro else OSC
    hueco = OSC if fondo_oscuro else "#FFFFFF"
    defs = (f'<defs>{clip}<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="{AM_CLARO}"/><stop offset=".55" stop-color="#FDB90C"/><stop offset="1" stop-color="{AM_HONDO}"/></linearGradient>'
            f'<linearGradient id="estela" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#F6B511" stop-opacity=".85"/><stop offset="1" stop-color="#F6B511" stop-opacity="0"/></linearGradient></defs>')
    p = [defs]
    p.append(f'<path d="M824 566V525a141 141 0 0 1 282 0V566" fill="none" stroke="{asa}" stroke-width="42"/>')
    if not fondo_oscuro:
        p.append(f'<path fill="{OSC}" d="M668 698H1262L1298 1150Q1302 1215 1240 1215H864L768 1280Q736 1300 735 1266L742 1215H694Q632 1215 634 1150Z"/>')
    p.append(tld)
    p.append('<path fill="#FFFFFF" d="M830 780H1098Q1118 780 1118 800V837Q1118 857 1098 857H1010V1080H920V857H830Q810 857 810 837V800Q810 780 830 780Z"/>')
    # estelas de movimiento
    if not chico: p.append('<path fill="#FFE07A" opacity=".75" d="M552 950C514 1012 522 1092 604 1134C552 1088 536 1014 552 950Z"/>')
    if not chico: p.append('<path fill="url(#estela)" d="M1100 1122C1176 1088 1246 1036 1292 976L1300 996C1252 1052 1180 1100 1100 1122Z"/>')
    # flecha con su hueco
    p.append(f'<path d="{FLECHA}" fill="{hueco}" stroke="{hueco}" stroke-width="30" stroke-linejoin="round"/>')
    p.append(f'<path d="{FLECHA}" fill="url(#fl)"/>')
    # insignia
    p.append(f'<circle cx="1255" cy="545" r="73" fill="{hueco}"/><circle cx="1255" cy="545" r="58" fill="{AM}"/>')
    p.append('<path d="M1227 547l22 21l39-43" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>')
    if not chico: p.append(f'<path fill="#F8C02A" d="{estrella(1378, 655, 32)}"/><path fill="#F8C02A" d="{estrella(1347, 985, 26)}"/>')
    return "".join(p)

def svg(vb, cuerpo, extra=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{extra}{cuerpo}</svg>\n'

# 1) marca completa sobre claro (transparente)
open("tiendo-marca.svg", "w").write(svg("500 340 940 980", marca()))
# 2) ícono: cuadro oscuro redondeado con la marca sin cuerpo
def icono(lado_contenido=0.78, radio=0.235, cuadro=True, chico=False):
    # contenido: x 520..1410, y 363..1140 → centro (965, 752), ancho 890
    S = 1000; esc = S*lado_contenido/890
    tx = S/2 - 965*esc; ty = S/2 - 752*esc + S*0.01
    fondo = f'<rect width="{S}" height="{S}" rx="{S*radio if cuadro else 0}" fill="{OSC}"/>'
    return svg(f"0 0 {S} {S}", f'<g transform="translate({tx:.2f} {ty:.2f}) scale({esc:.4f})">{marca(True, chico)}</g>', fondo)
open("tiendo-icono.svg", "w").write(icono())
open("tiendo-icono-cuadrado.svg", "w").write(icono(0.78, 0, False))
open("tiendo-icono-m.svg", "w").write(icono(0.60, 0, False))
open("tiendo-favicon.svg", "w").write(icono(0.86, 0.235, True, True))
print("ok")
