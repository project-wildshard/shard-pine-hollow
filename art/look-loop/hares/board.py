"""hare-look board: per fixed camera, shipped (old wildlife draw) | 0.0.22 | fixed, with the masked hare diff."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, 'art/look-loop/hares')
from stats import stats

D = sys.argv[1] if len(sys.argv) > 1 else 'tmp/hare-look/final'
SHOTS = [(t, c) for t in ('noon', 'dusk') for c in ('sun-close', 'against-close', 'sun-deer', 'against-deer')]
COLS = [('old', 'shipped forager (old draw)'), ('v22', 'live 0.0.22'), ('new', 'fixed')]
CW, CH, LAB, HEAD = 440, 275, 22, 64
font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 12)
big = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 16)
W, H = CW * 3 + 8 * 4, HEAD + len(SHOTS) * (CH + LAB + 8) + 8
board = Image.new('RGB', (W, H), (17, 17, 17)); d = ImageDraw.Draw(board)
d.text((10, 8), 'Pine Hollow hares: shipped vs live 0.0.22 vs fixed. Same page, same frame, same spot and yaw, at rest.', fill=(255, 217, 138), font=big)
d.text((10, 36), 'hare = mean |diff| (0-255) over the hare\'s pixels vs shipped; frame = over the whole frame (grass sway in it)', fill=(159, 230, 255), font=font)
rows = []
for r, (t, c) in enumerate(SHOTS):
    y = HEAD + r * (CH + LAB + 8)
    nums = {m: stats(f'{D}/{t}-{c}', 'old', m) for m in ('v22', 'new')}
    rows.append({'shot': f'{t} {c}', **{m: {'hare': v['hare'], 'frame': v['frame'], 'px': v['px']} for m, v in nums.items()}})
    for i, (m, title) in enumerate(COLS):
        x = 8 + i * (CW + 8)
        im = Image.open(f'{D}/{t}-{c}-{m}.png').convert('RGB')
        if c.endswith('close'): im = im.crop((240, 150, 1040, 650))
        else: im = im.crop((340, 200, 940, 575))
        board.paste(im.resize((CW, CH)), (x, y))
        label = f'{t} {c} | {title}' + ('' if m == 'old' else f" | hare {nums[m]['hare']:.1f} frame {nums[m]['frame']:.1f}")
        d.text((x + 4, y + CH + 3), label, fill=(159, 230, 255), font=font)
board.save('tmp/hare-look/board.jpg', quality=55, optimize=True, subsampling=2)
json.dump(rows, open('tmp/hare-look/board.json', 'w'), indent=1)
for row in rows: print(row)
