"""Build the hand mesh from hand-pose studies in the card brief.

Run with NumPy, SciPy and scikit-image. The card itself is buildless.
"""
import base64
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes

STEP = 1.78
ORIGIN = np.array([105, 15, -95], dtype=np.float32)
X, Y, Z = np.ogrid[
    105:355:STEP, 15:408:STEP, -95:72:STEP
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
    global X, Y, Z
    # Only rasterize the volume around this digit.
    grids = X, Y, Z
    coords = np.asarray(knots)[:, :3]
    spans = tuple(slice(max(0,int((a-o-34)/STEP)),int((b-o+34)/STEP))
                  for a,b,o in zip(coords.min(0), coords.max(0), ORIGIN))
    X, Y, Z = (g.take(range(*spans[i].indices(g.size)),axis=i) for i,g in enumerate(grids))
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
    X, Y, Z = grids
    result = np.full((X.size,Y.size,Z.size),500,np.float32)
    result[spans] = field
    return result


# The extended middle finger is backed by separate knuckle masses. The other
# fingertips curl toward the palm. The thumb crosses the curled index finger.
# Taper into the wrist using sections instead of a rounded capsule.
def section(points):
    return PchipInterpolator(*np.array(points).T)(np.clip(Y,points[0][0],points[-1][0])).astype(np.float32)

width = section([(205,45),(232,77),(260,77),(287,70),(325,55),(355,51),(390,52)])
thickness = section([(205,18),(232,32),(272,35),(313,29),(368,25),(390,26)])
cx = section([(205,239),(250,247),(283,253),(340,259),(390,255)])
hand = (((np.abs((X-cx)/width)**2.6+np.abs(Z/thickness)**2.6)**(1/2.6))-1)*thickness
hand = np.maximum(hand, np.maximum(206-Y,Y-387))
hand = blend(hand, oval((193,263,-22),(33,59,28),.57),12)
hand = blend(hand, oval((293,254,-11),(29,51,27),-.22),10)
middle = finger([
    [235,232,21,23,21], [237,194,18,19.2,17.8], [241,152,15,16.6,15.2],
    [245,122,16,17.3,16.2], [248,100,15,15.4,13.3],
    [251,79,12,15.3,13.9], [253,57,11,14.5,12.7], [254,49,10,13,11]
])
hand = blend(hand, middle, 9)
folded = [
    [[201,233,20,23,20],[198,202,14,20.2,18],[202,175,3,20,18],
     [205,168,-15,17,17],[212,189,-40,16,15],[221,230,-46,14,12]],
    [[270,236,20,21,19],[275,207,15,19,17],[278,184,2,19,16],
     [278,183,-21,17,15],[269,219,-44,15,14],[255,245,-42,13,12]],
    [[302,251,12,18,16],[309,222,9,16,15],[308,207,-6,16,14],
     [309,213,-27,14,13],[292,242,-44,13,12],[278,256,-41,12,11]],
    [[197,293,-14,26,23],[166,252,-12,22,19],[153,225,-18,20,17],
     [163,208,-30,18,16],[183,189,-35,16,14],[199,185,-41,13,12]]
]
for points in folded:
    hand = blend(hand, finger(points), 4.3)
# Knuckle heads blend down into tendons, with valleys between each pair.
joints = [(199,231),(235,224),(271,232),(303,247)]
for i,(root,(tip,at)) in enumerate(zip([224,246,267,284],joints)):
    hand = blend(hand, oval((tip,at,27 if i<3 else 18),(16,20,12),.05),9)
    t = np.clip((Y-at)/(344-at),0,1)
    cross = tip + (root-tip)*t
    length = np.exp(-((Y-at-44)/54)**2) * np.clip((Z-12)/15,0,1)
    hand -= length * (1.55*np.exp(-((X-cross)/5)**2)+1.55*np.exp(-((X-cross)/13)**2))

def folds(x,y):
    lines = 0
    for mid,slope in [(84,.13),(126,-.06)]:
        dy = y-mid-slope*(x-248)-.009*(x-248)**2
        for offset,scale in [(-4,.4),(0,1),(3,.53),(6,.26)]:
            lines += scale*np.exp(-((dy-offset)/1.04)**2)
    return lines * np.exp(-((x-248)/13)**4)
hand += folds(X,Y) * np.clip((Z-15)/10,0,1) * .74
# Shallow cuticle around the plate, and compression lines on the palm.
def nail_plate(x,y):
    return ((x-253+.085*(y-56))/10.4)**4 + ((y-55)/13.3)**4
hand += np.exp(-((nail_plate(X,Y)-1.08)/.39)**2) * np.clip((Z-14)/6,0,1)*.96
hand += np.exp(-((Y-331-.002*(X-255)**2)/2)**2)*np.clip((-Z-10)/12,0,1)*1.25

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
# Bake hemisphere visibility on the mesh to retain contact shadows from
# the folded fingers at any viewing angle, without a mobile shadow map.
occlusion = np.zeros(len(vertices))
for gap, weight in [(3,.22),(7,.29),(15,.30),(28,.19)]:
    free = map_coordinates(hand,(probe+normal*gap/STEP).T,order=1,mode='constant',cval=gap)
    occlusion += weight*np.clip(1-free/gap,0,1)
skin = np.tile(np.array([144, 83, 58.0]),(len(vertices),1))
palm_side = np.clip((-normal[:,2]-.15)/.85,0,1)
skin += palm_side[:,None]*[32,31,25]
skin += np.clip((189-y)/133,0,1)[:,None]*[14,11,8]
back = np.clip((z-11)/12,0,1)
for i,(tx,ty) in enumerate(joints):
    joint = np.exp(-((x-tx)/17)**2-((y-ty)/14)**2)*back
    skin -= joint[:,None]*[16,11,9]
    for j in range(4):
        groove = np.exp(-((y-ty+6-3.7*j-.012*(x-tx)**2)/1.1)**2)*joint
        skin -= groove[:,None]*[24,17,12]
skin -= (folds(x,y)*back)[:,None]*[45,29,21]
nail = nail_plate(x,y)
nail_mix = np.clip((1.16-nail)*6,0,1) * np.clip((z-14)/4,0,1)
nail_color = np.array([192,134,121.0]) + np.clip((60-y)/15,0,1)[:,None]*[25,21,22]
nail_color += np.clip((46-y)/2,0,1)[:,None]*[21,25,19]
rim = np.exp(-((nail-1.25)/.39)**2)*back
skin = skin*(1-nail_mix[:,None])+nail_color*nail_mix[:,None]-rim[:,None]*[38,27,22]
skin *= (1-.63*occlusion[:,None])
skin += np.random.default_rng(78).normal(0,2,(len(vertices),1))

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
