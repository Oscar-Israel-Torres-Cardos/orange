"""Limpia los recortes de la mascota y los stickers (assets/mascota/*.webp).

Problemas que corrige (vistos sobre fondo negro y claro):
  - halo rojo/naranja y bloques grises semitransparentes en el borde (restos del fondo original);
  - manchas sueltas fuera de la figura (p. ej. bajo el sticker «sorpresa»);
  - bordes escalonados por la compresión con pérdida del canal alfa.

Método (estándar de recorte/matting, sin inventar nada):
  1. máscara sólida (alfa >= UMBRAL), se quitan islas pequeñas y se rellenan huecos;
  2. se recorta el borde EROSION px para dejar fuera el halo;
  3. borde suave: desenfoque gaussiano del alfa (antialias);
  4. descontaminación de color: cada píxel del borde toma el color del píxel interior más cercano;
  5. WebP con alfa sin pérdida (alpha_quality=100, exact).

Uso: python3 tools/limpiar-recortes.py   (no se despliega; .vercelignore excluye tools/)
Es idempotente en la práctica, pero cada pasada erosiona el borde: correrlo una sola vez.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

UMBRAL = 150


def rellenar_chicos(m, max_px=40):
    """Rellena solo huecos diminutos; los huecos grandes (entre brazo y cuerpo) son fondo real."""
    huecos = ndi.binary_fill_holes(m) & ~m
    lab, n = ndi.label(huecos)
    if not n:
        return m
    sizes = ndi.sum(huecos, lab, range(1, n + 1))
    chicos = np.zeros(n + 1, bool)
    chicos[1:] = sizes <= max_px
    return m | chicos[lab]


def limpiar(path, erosion, sigma, isla_min):
    im = Image.open(path).convert('RGBA')
    px = np.asarray(im).astype(np.float32)
    rgb, a = px[..., :3], px[..., 3]

    m = a >= UMBRAL
    lab, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= max(isla_min * sizes.max(), 30)
        m = keep[lab]
    m = rellenar_chicos(m)

    # pelado del halo: el borde rojo y los bloques grises son opacos o casi, así que se
    # quitan capa por capa desde afuera mientras el píxel del borde sea «halo».
    v = rgb / 255
    mx, mn = v.max(-1), v.min(-1)
    d = mx - mn + 1e-6
    r, g, b = v[..., 0], v[..., 1], v[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    sat = d / (mx + 1e-6)
    rojo = ((hue < 15) | (hue > 330)) & (sat > 0.6) & (mx > 0.3)
    gris = (sat < 0.25) & (mx > 0.17) & (mx < 0.55)  # bloques grises del fondo original
    halo = rojo | (a < 235)
    for i in range(30):
        borde = m & ~ndi.binary_erosion(m)
        malo = borde & (halo | (gris if i < 4 else False))
        if not malo.any():
            break
        m &= ~malo
    lab, n = ndi.label(m)  # el pelado puede dejar migajas sueltas
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= max(isla_min * sizes.max(), 30)
        m = keep[lab]
    m = rellenar_chicos(m)

    if erosion:
        m = ndi.binary_erosion(m, iterations=erosion)
    # cierre pequeño para no dejar dientes después de erosionar
    m = ndi.binary_closing(m, iterations=1)

    alpha = ndi.gaussian_filter(m.astype(np.float32), sigma) * 255
    # el interior conserva su alfa original (la figura es opaca; no se toca)
    alpha = np.where(ndi.binary_erosion(m, iterations=2), np.maximum(alpha, a), alpha)
    alpha = np.clip(alpha, 0, 255)

    # descontaminación: el color del borde sale del interior sólido más cercano
    # el rojo que quedó dentro de la franja del borde (8 px) también se recolorea
    franja = m & ~ndi.binary_erosion(m, iterations=8)
    rojo_borde = ((hue < 12) | (hue > 330)) & (sat > 0.7) & franja
    core = ndi.binary_erosion(m, iterations=2) & (a >= 250) & ~rojo_borde
    if core.any():
        _, (iy, ix) = ndi.distance_transform_edt(~core, return_indices=True)
        fixed = rgb[iy, ix]
        band = ~core
        rgb = np.where(band[..., None], fixed, rgb)

    out = np.dstack([rgb, alpha]).round().astype(np.uint8)
    out[alpha < 1] = 0  # píxeles transparentes limpios (sin color basura)
    img = Image.fromarray(out, 'RGBA')
    bbox = img.getchannel('A').point(lambda v: 255 if v > 0 else 0).getbbox()
    return img, bbox


def main():
    base = os.path.join(os.path.dirname(__file__), '..', 'assets', 'mascota')
    files = sorted(glob.glob(os.path.join(base, '*.webp')))
    if not files:
        sys.exit('No hay archivos en assets/mascota')
    for f in files:
        name = os.path.basename(f)
        grande = name.startswith('mascota-') and '760' in name
        chico = name.startswith('s-')
        erosion = 1
        sigma = 0.9 if grande else 0.6
        # stickers: islas de hasta 3% del cuerpo se quitan; mascota: 1%
        img, _ = limpiar(f, erosion, sigma, 0.03 if chico else 0.01)
        img.save(f, 'WEBP', quality=90, alpha_quality=100, method=6, exact=True)
        print('ok', name, img.size)


if __name__ == '__main__':
    main()
