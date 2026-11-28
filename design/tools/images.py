"""Génère les images du site (AVIF + WebP + JPEG, plusieurs largeurs) depuis design/photos-sources/.

Usage (depuis la racine du projet) :  python -I design/tools/images.py
Ajouter une photo : la poser dans design/photos-sources/, ajouter une ligne dans SOURCES, relancer.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "design" / "photos-sources"
OUT = ROOT / "assets" / "img"
WIDTHS = (640, 960, 1280, 1920)

# nom de sortie : (fichier source, recadrage (x0, y0, x1, y1) ou None)
SOURCES = {
    "pac-facade": ("pac-facade-blanche-clean.jpg", None),
    "pac-brique": ("pac-maison-brique-clean.jpg", None),
    "cheminee": ("cheminee-aube.jpg", (0, 1900, 2400, 3500)),
    "maison-lierre": ("maison-lierre.jpg", None),  # accueil d'été
    "maison-lierre-portrait": ("maison-lierre.jpg", (933, 0, 2266, 2133)),
    # Non choisie, gardée au cas où (voir photos-sources/PHOTOS-NON-CHOISIES.md) :
    # "maison-volets": ("maison-volets-bleus-non-choisie.jpg", None),
    # "maison-volets-portrait": ("maison-volets-bleus-non-choisie.jpg", (300, 0, 1633, 2133)),
    # Recadrages verticaux pour l'ouverture plein écran sur téléphone.
    "cheminee-portrait": ("cheminee-aube.jpg", (0, 400, 1800, 3600)),
    "pac-facade-portrait": ("pac-facade-blanche-clean.jpg", (860, 0, 1860, 1600)),
    "pac-brique-portrait": ("pac-maison-brique-clean.jpg", (560, 0, 1560, 1600)),
}
WIDTHS_PORTRAIT = (480, 720, 960)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (file, box) in SOURCES.items():
        image = Image.open(SRC / file).convert("RGB")
        if box:
            image = image.crop(box)
        for width in (WIDTHS_PORTRAIT if name.endswith("-portrait") else WIDTHS):
            if width > image.width:
                continue
            height = round(image.height * width / image.width)
            resized = image.resize((width, height), Image.LANCZOS)
            resized.save(OUT / f"{name}-{width}.avif", quality=50, speed=4)
            resized.save(OUT / f"{name}-{width}.webp", quality=72, method=6)
            resized.save(OUT / f"{name}-{width}.jpg", quality=78, optimize=True, progressive=True)
        print(name, image.size)


if __name__ == "__main__":
    main()
