// ====================================================================
// Pictures for the photo hero mock-ups (preview builds only). The files are
// in preview/photos, already cropped to 4:5 with the face in the upper half
// and stripped of metadata. `x` is where a narrower crop should look (0 left,
// 1 right) and `face` where the face is. Photos of Aakar alone also have a
// cut-out (`cut`, same crop), a title colour (`ink`) and a paper colour (`tint`). PICKED is what you see by default.
// ====================================================================
const photo = (id, label, x, face, alt, art) => ({
  id, label, x, face, alt, src: `photos/${id}.webp`, ...(art && { cut: `photos/cut/${id}.webp`, ink: art[0], tint: art[1] }),
});

// A function, so the live build can drop it.
export const library = () => [
  photo('lights', 'Golden hour', 0.56, [0.54, 0.33], 'Aakar Kale smiling in a sunlit restaurant, arms crossed', ['#ffd84d', '#e4572e']),
  photo('ferry', 'On the water', 0.5, [0.5, 0.29], 'Aakar Kale leaning on a boat railing with a bridge behind', ['#e8402a', '#f4c542']),
  photo('road-trip', 'Road trip naps', 0, [0.25, 0.25], 'Aakar Kale in a car with a dog asleep in the lap', ['#ffffff', '#2f6f5e']),
  photo('canyon', 'Grand Canyon', 0.4, [0.45, 0.25], 'Aakar Kale at a railing above the Grand Canyon', ['#ffe04a', '#3d5a98']),
  photo('headshot', 'Studio day', 0.5, [0.5, 0.3], 'Studio portrait of Aakar Kale', ['#ffdf4d', '#d94a3d']),
  photo('expo', 'On the expo floor', 0.5, [0.63, 0.23], 'Aakar Kale holding a copper-coloured panel, next to another attendee at an expo'),
  photo('conference', 'Ship SF', 0, [0.21, 0.46], 'Aakar Kale taking a selfie with another attendee at a conference'),
  photo('shop', 'Around town', 0.5, [0.5, 0.24], 'Aakar Kale in a sunny shop', ['#ffffff', '#7a4b9a']),
  photo('education', 'For quality education', 0.3, [0.42, 0.22], 'Aakar Kale holding a Quality Education sign', ['#ffffff', '#f0a33a']),
];
export const PICKED = ['ferry', 'lights', 'road-trip', 'canyon', 'headshot'];
