import sys, numpy as np
from PIL import Image
def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
def mask(prefix):
    M = load(f'{prefix}-mask.png'); return (M[...,0] > 150) & (M[...,2] > 150) & (M[...,1] < 90)
def stats(prefix, a, b):
    m = mask(prefix); A, B = load(f'{prefix}-{a}.png'), load(f'{prefix}-{b}.png')
    return dict(px=int(m.sum()), meanA=[round(float(x),1) for x in A[m].mean(0)], meanB=[round(float(x),1) for x in B[m].mean(0)],
        hare=round(float(np.abs(A-B)[m].mean()),2), frame=round(float(np.abs(A-B).mean()),2))
if __name__ == '__main__':
    a, b = sys.argv[1], sys.argv[2]
    for p in sys.argv[3:]: print(p.split('/')[-1], b, stats(p, a, b))
