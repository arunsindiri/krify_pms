// Geometry of the animated dashboard illustration, in pixels of the exported
// 1854 by 1356 Figma raster (the 2x export of node 116:17). The component turns
// these into percentages, so the illustration scales as one piece and never
// shifts layout. Boxes come from the sprite slicing of the original picture;
// the number, bar, ring and check boxes were measured on it.
export const ILLUSTRATION_SIZE = { width: 1854, height: 1356 }

// Sprites: the original pixels of one element (its box in the picture).
export const SPRITES = {
  s1: { box: [438, 286, 694, 453] },
  s2: { box: [728, 280, 987, 449] },
  s3: { box: [1023, 272, 1284, 445] },
  s4: { box: [1319, 271, 1584, 439] },
  checklist: { box: [70, 972, 631, 1237] },
  milestone: { box: [1088, 1028, 1687, 1218] },
  sparkle: { box: [234, 111, 312, 174] },
}

// Summary cards: the number's glyph box (x, y of its top-left, glyph height)
// and its value. Figma shows 12, 9, 3 and 2.
export const STAT_CARDS = [
  { id: 's1', value: 12, glyph: [559, 394, 28] },
  { id: 's2', value: 9, glyph: [850, 370, 27] },
  { id: 's3', value: 3, glyph: [1145, 365, 27] },
  { id: 's4', value: 2, glyph: [1443, 359, 27] },
]

// Horizontal bars: [x0, y0, x1, y1] and fill color, in picture pixels.
export const BARS = [
  { box: [518, 852, 666, 872], color: 'rgb(128, 140, 250)' },
  { box: [686, 852, 758, 869], color: 'rgb(199, 210, 254)' },
  { box: [519, 909, 779, 940], color: 'rgb(168, 85, 247)' },
  { box: [519, 972, 741, 1001], color: 'rgb(99, 101, 239)' },
  { box: [519, 1035, 779, 1065], color: 'rgb(36, 99, 235)' },
]

export const RING = {
  center: [1414, 771],
  radius: 72,
  stroke: 16,
  percent: 72,
  arc: 'rgb(1, 83, 255)',
  track: 'rgb(238, 246, 255)',
  // the percentage text: glyph top-left and height
  glyph: [1394, 740, 24],
}

// Checklist: circle centers (picture pixels, relative to the whole picture).
export const CHECKS = {
  radius: 24,
  color: 'rgb(16, 185, 129)',
  centers: [
    [133, 1035],
    [133, 1104],
    [133, 1175],
  ],
}

export const MILESTONE_BAR = {
  box: [1128, 1161, 1440, 1179],
  color: 'rgb(146, 51, 231)',
}
