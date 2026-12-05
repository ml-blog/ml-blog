from pathlib import Path
from PIL import Image, ImageDraw, ImageChops
import argparse, json, zipfile

ROOT = Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / 'style-guide.json').read_text())

def process(path, pixels=64, size=256, preserve=False):
    with Image.open(path) as source:
        im = source.convert('RGBA')
    if im.width != im.height:
        raise ValueError(f'{path}: square input required; crop manually first')
    if not preserve:
        im = im.resize((pixels, pixels), Image.Resampling.NEAREST)
    im = im.resize((size, size), Image.Resampling.NEAREST)
    # Smooth only the circle boundary, not the pixel art.
    s = size * 4
    mask = Image.new('L', (s, s), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, s-1, s-1), fill=255)
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)
    # Preserve original transparency; never make transparent pixels opaque.
    im.putalpha(ImageChops.multiply(im.getchannel('A'), mask))
    return im

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--input', type=Path, default=ROOT/'raw')
    p.add_argument('--output', type=Path, default=ROOT/'output')
    p.add_argument('--pixels', type=int, default=CONFIG['logical_pixels'])
    p.add_argument('--preserve', action='store_true', help='Skip pixelation for existing pixel art')
    a = p.parse_args()
    size = CONFIG['output_pixels']
    if a.pixels <= 0 or size % a.pixels:
        p.error('pixels must be a positive divisor of output size')
    files = sorted(a.input.glob('*.png'))
    if not files:
        p.error('No PNG files in input folder')
    a.output.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(a.output/'avatars.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for path in files:
            im = process(path, a.pixels, size, a.preserve)
            dest = a.output/path.name
            im.save(dest)
            with Image.open(dest) as check:
                check.verify()
            assert im.size == (size,size) and im.getpixel((0,0))[3] == 0
            z.write(dest, dest.name)
    with zipfile.ZipFile(a.output/'avatars.zip') as z:
        assert z.testzip() is None
    print(f'Saved {len(files)} avatars to {a.output}')

if __name__ == '__main__':
    main()
