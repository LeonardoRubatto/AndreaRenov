"""Génère favicon (PNG + ICO, monogramme A.R.C), icône Apple et image de partage (Open Graph).

Usage (depuis la racine du projet) :  python -I design/tools/icones.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BLEU = (0x2E, 0x4F, 0x7D)

def masque_monogramme(epaisseur: int) -> Image.Image:
    """Le monogramme « A.R.C » du logo d'origine, en masque, traits épaissis pour rester lisibles en tout petit."""
    source = Image.open(ROOT / "design" / "logo-source" / "arc-logo-original.png").convert("RGB")
    zone = source.crop((390, 700, 1610, 1160))  # le monogramme seul, sans la ligne de texte
    encre = (0x36, 0x59, 0x8A)
    fond = (245, 244, 241)
    pixels = [
        max(0, min(255, round(255 * sum((fond[i] - px[i]) / (fond[i] - encre[i]) for i in range(3)) / 3)))
        for px in zone.getdata()
    ]
    masque = Image.new("L", zone.size)
    masque.putdata(pixels)
    if epaisseur > 1:
        masque = masque.filter(ImageFilter.MaxFilter(epaisseur))
    return masque.crop(masque.point(lambda v: 255 if v > 40 else 0).getbbox())


def icone(taille: int, occupation: float, epaisseur: int, arrondi: float = 0.2) -> Image.Image:
    """Carré bleu du logo, monogramme blanc centré. Dessiné en grand puis réduit pour des bords nets."""
    grand = 1024
    img = Image.new("RGBA", (grand, grand), (0, 0, 0, 0))
    ImageDraw.Draw(img).rounded_rectangle([0, 0, grand - 1, grand - 1], radius=int(grand * arrondi), fill=BLEU)
    masque = masque_monogramme(epaisseur)
    largeur = int(grand * occupation)
    masque = masque.resize((largeur, round(masque.height * largeur / masque.width)), Image.LANCZOS)
    img.paste(Image.new("RGB", masque.size, (255, 255, 255)), ((grand - masque.width) // 2, (grand - masque.height) // 2), masque)
    return img.resize((taille, taille), Image.LANCZOS)


def partage() -> None:
    """Image 1200×630 (Facebook, WhatsApp) : l'aube en fond, dégradé à gauche, logo A.R.C et titre en Bodoni."""
    photo = Image.open(ROOT / "design" / "photos-sources" / "cheminee-aube.jpg").convert("RGB")
    img = photo.crop((0, 1960, 2400, 3220)).resize((1200, 630), Image.LANCZOS)
    voile = Image.new("L", (1200, 1))
    for x in range(1200):
        voile.putpixel((x, 0), int(228 * max(0.0, min(1.0, (1000 - x) / 620))))
    img.paste(Image.new("RGB", (1200, 630), (19, 28, 42)), (0, 0), voile.resize((1200, 630)))
    logo = Image.open(ROOT / "assets" / "img" / "logo" / "arc-blanc-192.png").convert("RGBA")
    logo = logo.resize((round(logo.width * 112 / logo.height), 112), Image.LANCZOS)
    img.paste(logo, (64, 56), logo)
    d = ImageDraw.Draw(img)
    titre = ImageFont.truetype(str(ROOT / "assets" / "fonts" / "bodoni-moda-500.woff2"), 58)
    texte = ImageFont.truetype(str(ROOT / "assets" / "fonts" / "hanken-grotesk-400.woff2"), 28)
    y = 236
    for ligne in ["Quelles aides pour", "remplacer votre", "chaudière ?"]:
        d.text((64, y), ligne, font=titre, fill=(255, 255, 255))
        y += 76
    d.line([(64, y + 30), (144, y + 30)], fill=(232, 166, 74), width=4)
    d.text((64, y + 54), "Estimation d’après le barème officiel 2026", font=texte, fill=(228, 232, 238))
    img.save(ROOT / "assets" / "img" / "partage.jpg", quality=86, optimize=True, progressive=True)


def main() -> None:
    icone(32, 0.94, 25).save(ROOT / "favicon-32.png")
    # Google n'affiche un favicon dans ses résultats que si le PNG est un multiple de 48 px.
    icone(48, 0.92, 21).save(ROOT / "favicon-48.png")
    icone(96, 0.88, 17).save(ROOT / "favicon-96.png")
    icone(180, 0.84, 11, arrondi=0.0).convert("RGB").save(ROOT / "apple-touch-icon.png")
    icone(192, 0.84, 11).save(ROOT / "favicon-192.png")
    icone(48, 0.92, 21).save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    partage()
    print("icones et image de partage generees")


if __name__ == "__main__":
    main()
