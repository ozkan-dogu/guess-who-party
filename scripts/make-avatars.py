"""Fotoğraftan tatlı, çizgi film tadında kare avatar üretir.

Adımlar: yüzü kırp → (isteğe bağlı) beyaz denge / netleştirme → kenarları yumuşak bulanıklaştır →
bilateral yumuşatma + k-means renk sadeleştirme + yumuşak hatlar → renk canlandırma → 320px WebP.

Kullanım:
    python3 -m venv .venv-avatars && .venv-avatars/bin/pip install opencv-python-headless pillow numpy
    .venv-avatars/bin/python scripts/make-avatars.py <foto-klasoru> private/avatars

<foto-klasoru> içinde <anahtar>.jpg dosyaları ve bir crops.json olmalı:
    {
      "ali": { "box": [x0, y0, x1, y1] },
      "ayse": { "box": [...], "sharpen": true, "white_balance": 0.8, "warm": true, "edge_c": 11, "tint": false }
    }
  box           yüz + saç + biraz omuz (orijinal piksel koordinatları, kare olması önerilir)
  sharpen       küçük fotoğraflarda büyütmeden önce netleştir
  white_balance 0-1 arası; sarı/yeşil ışık altındaki renk kaymasını düzeltir
  warm          renkleri hafifçe ısıt
  edge_c        hat yoğunluğu (büyük = daha az çizgi; varsayılan 6, kalabalık arka planda 10-12)
  tint          siyah-beyaz fotoğrafa sıcak renk geçişi uygula
Ardından private/avatars/labels.json'a görünen adları yaz ve `npm run avatars:build` çalıştır.
"""
import json
import sys

import cv2
import numpy as np
from PIL import Image, ImageEnhance

SIZE = 512
OUT_SIZE = 320


def white_balance(bgr, amount):
    f = bgr.astype(np.float32)
    means = f.reshape(-1, 3).mean(0)
    gain = 1 + (means.mean() / means - 1) * amount
    return (f * gain).clip(0, 255).astype(np.uint8)


def soft_focus(bgr):
    blurred = cv2.GaussianBlur(bgr, (0, 0), 9)
    h, w = bgr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h * 0.45) / (h / 2)) ** 2)
    m = np.clip((r - 0.55) / 0.45, 0, 1)[..., None]
    return (bgr * (1 - m) + blurred * m).astype(np.uint8)


def cartoon(bgr, edge_c):
    smooth = bgr
    for _ in range(4):
        smooth = cv2.bilateralFilter(smooth, 9, 40, 9)
    z = smooth.reshape(-1, 3).astype(np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    _, labels, centers = cv2.kmeans(z, 10, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
    quant = centers.astype(np.uint8)[labels.flatten()].reshape(smooth.shape)
    quant = cv2.addWeighted(quant, 0.55, smooth, 0.45, 0)
    gray = cv2.medianBlur(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), 7)
    edges = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 11, edge_c)
    edges = cv2.GaussianBlur(edges, (3, 3), 0).astype(np.float32) / 255.0
    return (quant.astype(np.float32) * (0.35 + 0.65 * edges)[..., None]).clip(0, 255).astype(np.uint8)


def warm_tint(pil):
    g = np.asarray(pil.convert('L'), dtype=np.float32) / 255.0
    stops = [(0.0, (52, 34, 62)), (0.55, (214, 140, 128)), (1.0, (255, 244, 230))]
    out = np.zeros(g.shape + (3,), np.float32)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        t = np.clip((g - a) / (b - a), 0, 1)[..., None]
        sel = ((g >= a) & (g <= b))[..., None]
        out = np.where(sel, np.array(ca) * (1 - t) + np.array(cb) * t, out)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def make(src_dir, out_dir):
    with open(f'{src_dir}/crops.json', encoding='utf-8') as f:
        config = json.load(f)
    for key, opts in config.items():
        img = cv2.imread(f'{src_dir}/{key}.jpg')
        if img is None:
            raise SystemExit(f'{src_dir}/{key}.jpg okunamadı')
        x0, y0, x1, y1 = opts['box']
        crop = img[y0:y1, x0:x1]
        if opts.get('white_balance'):
            crop = white_balance(crop, float(opts['white_balance']))
        if opts.get('warm'):
            crop = (crop.astype(np.float32) * np.array([0.93, 1.0, 1.08])).clip(0, 255).astype(np.uint8)
        small = (x1 - x0) < SIZE
        crop = cv2.resize(crop, (SIZE, SIZE), interpolation=cv2.INTER_CUBIC if small else cv2.INTER_AREA)
        if opts.get('sharpen'):
            crop = cv2.addWeighted(crop, 1.5, cv2.GaussianBlur(crop, (0, 0), 3), -0.5, 0)
        toon = cartoon(soft_focus(crop), int(opts.get('edge_c', 6)))
        pil = Image.fromarray(cv2.cvtColor(toon, cv2.COLOR_BGR2RGB))
        if opts.get('tint'):
            pil = warm_tint(pil)
        pil = ImageEnhance.Color(pil).enhance(1.35)
        pil = ImageEnhance.Brightness(pil).enhance(1.06)
        pil = ImageEnhance.Contrast(pil).enhance(1.05)
        pil.resize((OUT_SIZE, OUT_SIZE), Image.LANCZOS).save(f'{out_dir}/{key}.webp', 'WEBP', quality=86, method=6)
        print(f'{key}: {out_dir}/{key}.webp')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit('Kullanım: make-avatars.py <foto-klasoru> <cikti-klasoru>')
    make(sys.argv[1], sys.argv[2])
