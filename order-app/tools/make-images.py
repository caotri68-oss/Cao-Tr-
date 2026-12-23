"""Cắt ảnh sản phẩm thành ảnh nhỏ cho app: order-app/img/<id>-<thứ tự loại>.webp

Dùng: python3 make-images.py <thư mục ảnh gốc>
Ảnh gốc là của các cửa hàng nên KHÔNG đưa lên repo (order-app/img bị .gitignore).
Cần: pillow, numpy, scipy
"""
import os
import sys

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

# id sản phẩm -> tên file ảnh gốc, đúng thứ tự variants trong catalog.js
FILES = {
    1: ['Aloe', 'Mandlovy', 'Hermanek'],
    2: ['Aloe', 'Ibisek', 'Mesicek'],
    3: ['Levandule', 'Ocean', 'Mandarinka', 'Jehlici', 'Rozmaryn', 'Eukalyptus', 'CajovaRuze', 'Skorice'],
    4: ['2kg', '4,5kg', '9kg'],
    5: ['Bylinny', 'KouzloLesa', 'Vodni', 'Vanilkove', 'Kvetinova', 'Morska'],
    6: ['Mineraly', 'Bylinna'],
    7: ['Frezie', 'Grep', 'Venice', 'Aloe', 'Discovery'],
    8: ['Luxe', 'Broskev', 'Atractive', 'Vanilka'],
    9: ['Okna', 'Kuchyne', 'Rez', 'WC'],
    10: ['Frezie', 'Grep', 'Levandule', 'Discovery', 'Aloe', 'Atractive', 'Luxe', 'Broskev'],
    11: ['Atractive', 'Broskev', 'Luxe'],
    12: ['7bylin', 'Kopriva', 'xBriza1L'],
    13: ['Levandule', 'Uklidneni', 'Mineraly', 'xBylinnaJemna', 'Lipa'],
    14: ['Vanilka', 'Broskev', 'Green', 'Balzam', 'Fresh'],
    15: ['Balzam1l'],
    16: ['Balzam500'],
    17: ['Canella', 'NivaMar', 'OrangeFizz', 'GreenTea'],
    18: ['Zloutkovy', '7bylin', 'Kopriva', 'Aloe', 'Briza'],
    19: ['Pomeranc', 'Ostruziny', 'Jahody', 'Grep', 'Citron', 'Banan', 'Jablko'],
    20: ['Aceton', 'Bezaceton'],
    21: ['Gel', 'Color'],
}
SIZE = (208, 312)


def load(path):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGBA', im.size, 'white')
    bg.alpha_composite(im)
    return bg.convert('RGB')


def whiten(im):
    """Đưa nền xám/xanh nhạt của ảnh chụp về trắng để hoà với khung ảnh trong app."""
    a = np.asarray(im).astype(float)
    edge = np.concatenate([a[:, :3].reshape(-1, 3), a[:, -3:].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    if bg.min() < 180 or bg.max() - bg.min() > 12:  # nền màu: tẩy sẽ mất luôn chai trắng
        return im
    return Image.fromarray((a * 255 / (bg - 4)).clip(0, 255).astype('uint8'))


def crop_product(im):
    """Giữ vật thể lớn nhất trên nền trắng."""
    a = 255 - np.asarray(im).min(axis=2).astype(int)
    k = max(3, im.width // 120)
    mask = ndimage.binary_closing(np.pad(a > 14, k * 3), iterations=k)[k * 3:-k * 3, k * 3:-k * 3]
    lab, n = ndimage.label(mask)
    if not n:
        return im
    area = ndimage.sum(mask, lab, range(1, n + 1))
    big = int(np.argmax(area))
    box = ndimage.find_objects(lab)
    keep = [big + 1]
    x0, x1 = box[big][1].start, box[big][1].stop
    pad = int(0.15 * (x1 - x0))
    for j in range(n):  # nắp trắng có thể bị tách rời khỏi thân chai: gộp lại nếu nằm cùng cột
        s = box[j][1]
        if j != big and area[j] > 0.03 * area[big] and s.start >= x0 - pad and s.stop <= x1 + pad:
            keep.append(j + 1)
    ys, xs = np.where(np.isin(lab, keep))
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def main(src):
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
    os.makedirs(out, exist_ok=True)
    for pid, names in FILES.items():
        for i, name in enumerate(names):
            im = crop_product(whiten(load(os.path.join(src, '%02d-%s' % (pid, name)))))
            if (pid, i) == (6, 1):  # ảnh này có nền xanh: cho phủ kín khung
                im = ImageOps.fit(im, SIZE, Image.LANCZOS, centering=(0.42, 0.5))
            im = ImageOps.contain(im, SIZE, Image.LANCZOS)
            tile = Image.new('RGB', SIZE, 'white')
            tile.paste(im, ((SIZE[0] - im.width) // 2, (SIZE[1] - im.height) // 2))
            tile.save(os.path.join(out, '%d-%d.webp' % (pid, i)), quality=82, method=6)
    print('Xong', sum(len(v) for v in FILES.values()), 'ảnh')


main(sys.argv[1])
