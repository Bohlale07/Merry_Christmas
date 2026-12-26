# A Christmas Delivery

An interactive Christmas card with two animated gifts and slow snowfall. The
illustrations project transparent lettering onto the geometry of the presents,
flowers, wrapping, and hand. The bouquet has red spider lilies and white lilies
in green wrapping. Its close-up starts in English and lets visitors explore
150 languages by dragging, pinching, or using the language menu. With WebGL,
the gift boxes, bouquet, and hand can be turned to inspect their 3D geometry.
The wide view averages the densely packed letter strokes, and the close-up
resolves individual words. The hand mesh is prebuilt. To regenerate it, run
`python scripts/sculpt-hand.py` with NumPy, SciPy and scikit-image installed.

## Run locally

Open `dist/index.html` in a browser. The card is static and needs no package
installation or build. For an HTTP preview, run `python -m http.server 3000
--directory dist` from the checkout and visit `http://localhost:3000`.

## Personalize the card

Use a URL fragment such as `#to=Your%20Name&message=Your%20message`. The
recipient and the second gift's message stay in the URL fragment and are read
in the visitor's browser. To keep the message out of sight in the link text,
use `#card=` followed by the same parameters encoded as base64url. Keep the
complete fragment when sharing the card.

Deploy `dist/` as the site root on an HTTPS static host. All fonts and scripts
used by the card ship with the project.

## Check the artwork

Run `node scripts/check-art.cjs` to check all 150 language positions and the
hand's WebGL 1 index budget after regenerating the model. Each white lily has
six tepals with five selectable text rows per tepal. The camera follows the
projected angle of the selected row. The renderer uses alpha-only text atlases,
vertex colours and an offscreen light-depth pass. No image or opaque colour
layer sits behind the text. The folded gold lily used in navigation is adapted
from the owner's Butterfly Sanctuary project.
