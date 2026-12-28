"""Fit Barlow Condensed Bold to the metrics of DIN Condensed Bold, so canvases lettered on a Mac look the same everywhere.
Usage: uv run --no-project --with fonttools --with brotli python -I scripts/sign-font.py in.woff2 out.woff2
Input: barlow-condensed-latin-700-normal.woff2 from the npm package @fontsource/barlow-condensed (6.0.1).
Done to the file because Chrome ignores ascentOverride and descentOverride on a canvas."""
import sys
from fontTools.ttLib import TTFont

NARROW = 0.88  # DIN's words over Barlow's: 0.86 to 0.89
ASCENT, DESCENT = 0.71, 0.29  # DIN's, per em: its capitals hang from the very top

font = TTFont(sys.argv[1])
glyf, em = font['glyf'], font['head'].unitsPerEm
for name in font.getGlyphOrder():
    glyph = glyf[name]
    glyph.expand(glyf)
    glyph.removeHinting()
    if glyph.isComposite():
        for part in glyph.components:
            part.x = round(part.x * NARROW)
    elif glyph.numberOfContours > 0:
        glyph.coordinates.scale((NARROW, 1))
        glyph.coordinates.toInt()
for name in font.getGlyphOrder():
    glyf[name].recalcBounds(glyf)
    width, _ = font['hmtx'][name]
    font['hmtx'][name] = (round(width * NARROW), getattr(glyf[name], 'xMin', 0) or 0)
for table in ('GPOS', 'fpgm', 'prep', 'cvt ', 'gasp'):  # kerning in the old widths, and hinting
    if table in font:
        del font[table]
up, down = round(ASCENT * em), round(DESCENT * em)
font['hhea'].ascent, font['hhea'].descent, font['hhea'].lineGap = up, -down, 0
os2 = font['OS/2']
os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap, os2.usWinAscent, os2.usWinDescent = up, -down, 0, up, down
for record in font['name'].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = 'AegisSign' if record.nameID == 6 else 'Aegis Sign (from Barlow Condensed)'
font.flavor = 'woff2'
font.save(sys.argv[2])
