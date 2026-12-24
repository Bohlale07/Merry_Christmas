"""Build the hand mesh from hand-pose studies in the card brief.

Run with NumPy, SciPy and scikit-image. The card itself is buildless.
"""
import base64
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes

STEP = 2.35
ORIGIN = np.array([105, 34, -78], dtype=np.float32)
X, Y, Z = np.ogrid[
    105:352:STEP, 34:408:STEP, -78:66:STEP
]
X, Y, Z = (grid.astype(np.float32) for grid in (X, Y, Z))


def blend(a, b, radius=6):
    overlap = np.maximum(radius - np.abs(a - b), 0) / radius
    return np.minimum(a, b) - overlap**2 * radius * 0.25


def oval(center, radii, tilt=0):
    x, y, z = X - center[0], Y - center[1], Z - center[2]
    c, s = np.cos(tilt), np.sin(tilt)
    px, py = x*c - y*s, x*s + y*c
    return (np.sqrt((px/radii[0])**2 + (py/radii[1])**2 + (z/radii[2])**2) - 1) * min(radii)


def finger(knots):
    """Sweep elliptical cross sections along the bone centers and round the tip."""
    samples = PchipInterpolator(np.linspace(0, 1, len(knots)), knots)(np.linspace(0, 1, 28))
    field = np.full((X.shape[0], Y.shape[1], Z.shape[2]), 500, np.float32)
    for first, last in zip(samples, samples[1:]):
        a = first[:3]
        delta = last[:3] - a
        length = np.linalg.norm(delta)
        tangent = delta / length
        side = np.cross(tangent, [0, 0, 1])
        side /= np.linalg.norm(side)
        depth = np.cross(side, tangent)
        x, y, z = X - a[0], Y - a[1], Z - a[2]
        offset = x*tangent[0] + y*tangent[1] + z*tangent[2]
        u = np.clip(offset / length, 0, 1)
        r = first[3] + (last[3]-first[3])*u
        d = first[4] + (last[4]-first[4])*u
        width = x*side[0] + y*side[1] + z*side[2]
        pad = x*depth[0] + y*depth[1] + z*depth[2]
        toward_tip = offset - u*length
        section = (np.sqrt((toward_tip/(r*.88))**2 + (width/r)**2 + (pad/d)**2) - 1) * np.minimum(r, d)
        field = np.minimum(field, section)
    return field


# The extended middle finger is backed by separate knuckle masses. The other
# fingertips curl toward the palm. The thumb crosses the curled index finger.
hand = oval((228, 273, -1), (66, 76, 31), -.11)
hand = blend(hand, oval((230, 339, -3), (45, 65, 24), .07), 10)
hand = blend(hand, oval((181, 270, -20), (31, 57, 24), -.41), 8)
hand = blend(hand, oval((274, 253, -8), (37, 50, 27), .19), 6)
hand = blend(hand, oval((230, 220, 12), (29, 33, 24), -.09), 7)
hand = np.maximum(hand, Y - 387)

middle = finger([
    [229, 221, 12, 19, 18], [237, 184, 14, 15, 13],
    [243, 147, 12, 14.4, 12.1], [247, 113, 9, 12.5, 10.5],
    [248, 83, 7, 11.6, 9.6], [247, 63, 8, 11.2, 9.4]
])
hand = blend(hand, middle, 7)
folded = [
    [[190, 223, 14, 19, 17], [188, 190, 11, 17, 16], [188, 188, -12, 15, 15], [193, 219, -37, 14, 12]],
    [[264, 224, 13, 18, 16], [271, 202, 9, 16, 15], [274, 208, -15, 14, 14], [260, 246, -40, 13, 12]],
    [[286, 240, 4, 15, 15], [298, 223, -1, 14, 14], [299, 229, -20, 12.5, 12], [286, 263, -37, 12, 10.5]],
    [[171, 281, -15, 23, 19], [151, 244, -23, 17, 14], [164, 218, -33, 15, 13], [194, 225, -44, 13, 10.5], [210, 235, -49, 11, 9.5]]
]
for points in folded:
    hand = blend(hand, finger(points), 4.8)
hand = blend(hand, oval((190, 207, -12), (13, 14, 18), -.08), 4)

back = np.clip((Z - 8)/19, 0, 1)
middle_only = np.exp(-((X - (251 - .12*(Y-64)))/17)**4) * (Y < 167)
finger_folds = (np.exp(-((Y-144 - .10*(X-239))/2.6)**2) +
                .8*np.exp(-((Y-107 + .07*(X-247))/2.1)**2))
hand += middle_only * back * finger_folds * 1.2
palm_crease = np.exp(-((Y - (247 + .004*(X-199)**2))/2.1)**2)
hand += palm_crease * np.clip((-Z - 18)/18, 0, 1) * (Y > 233) * .9
ridge = np.exp(-((Y-265)/56)**2) * np.clip((Z-14)/21, 0, 1)
for root, tip in [(216,189), (231,232), (248,270), (253,291)]:
    cross = root + (tip-root) * np.clip((321-Y)/112,0,1)
    hand -= .93 * ridge * np.exp(-((X-cross)/3.7)**2)

vertices, faces, normals, _ = marching_cubes(hand, 0.0, step_size=1, allow_degenerate=False, spacing=(STEP, STEP, STEP))
vertices += ORIGIN
x, y, z = vertices.T
normal = normals / np.maximum(1e-5, np.linalg.norm(normals, axis=1))[:, None]
# Orient normals toward increasing distance with a world-independent probe.
from scipy.ndimage import map_coordinates

probe = (vertices - ORIGIN) / STEP
a = map_coordinates(hand, (probe + normal * .4).T, order=1, mode="nearest")
b = map_coordinates(hand, (probe - normal * .4).T, order=1, mode="nearest")
normal[a < b] *= -1

# Color variations describe the nails, knuckles, fine folds and pads. Rendering
# uses these colors exclusively for text coverage.
skin = np.tile(np.array([161, 105, 77.0]), (len(vertices), 1))
fingers = np.clip((205-y)/170, 0, 1)
palm_side = np.clip((-normal[:, 2]-.15)/.85, 0, 1)
skin += (9*fingers + 13*palm_side)[:, None] * np.array([1.12, .90, .74])
knuckles = sum(np.exp(-((x-cx)/17)**2 - ((y-cy)/14)**2)
               for cx, cy in [(188,198), (232,218), (267,214), (294,233)])
skin += (knuckles * np.clip(normal[:, 2], 0, 1) * 11)[:, None]
lines = (np.exp(-((y-144-.10*(x-239))/1.85)**2) +
         .8*np.exp(-((y-106+.07*(x-247))/1.45)**2))
skin -= (lines * np.clip(normal[:, 2], 0, 1) * (y<164) * (x>221) * (x<265) * 18)[:, None]
nail = ((x-247.8)/8.0)**4 + ((y-68)/14.2)**4
nail_mix = np.clip((1.16-nail)*5, 0, 1) * np.clip((normal[:, 2]-.18)*4, 0, 1) * (z>10)
nail_color = np.array([200, 148, 137.0]) + np.clip((66-y)/12,0,1)[:,None] * [21,18,15]
nail_rim = np.exp(-((nail-1.04)/.17)**2) * (z>13) * np.clip(normal[:, 2],0,1)
skin = skin * (1-nail_mix[:, None]) + nail_color * nail_mix[:, None] - nail_rim[:,None] * [21,20,18]
skin += np.sin(x*.37+y*.19+z*.17)[:,None] * 2

assert len(vertices) < 65536
encode = lambda a: base64.b64encode(a.tobytes()).decode("ascii")
mesh = {
    "positions": encode(np.rint(vertices*32).astype("<i2")),
    "normals": encode(np.rint(normal*126).astype("i1")),
    "colors": encode(np.rint(np.clip(skin,0,255)).astype("u1")),
    "triangles": encode(faces.astype("<u2")),
}
path = Path(__file__).resolve().parents[1] / "dist" / "hand-shape.js"
with path.open("w") as file:
    file.write('"use strict";\n// Generated by scripts/sculpt-hand.py.\nconst handShape = {\n')
    for key, value in mesh.items():
        file.write(f'  {key}: "{value}",\n')
    file.write("};\n")
print(f"{len(vertices):,} vertices, {len(faces):,} triangles")
