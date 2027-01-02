// ====================================================================
// Pictures for the photo heroes, already cropped to 4:5 with the face in the
// upper half and stripped of metadata. `x` is where a narrower crop should
// look (0 left, 1 right) and `face` where the face is. The five in `photos`
// are on the site, in this order; the prototype's picker also offers `more`.
// The first one is preloaded in index.html.
// ====================================================================
const photo = (id, label, x, face, alt, dir = 'assets/photos') => ({ id, label, x, face, alt, src: `${dir}/${id}.webp` });

export const photos = /* @__PURE__ */ (() => [
  photo('ferry', 'On the water', 0.5, [0.5, 0.29], 'Aakar Kale leaning on a boat railing with a bridge behind'),
  photo('lights', 'Golden hour', 0.56, [0.54, 0.33], 'Aakar Kale smiling in a sunlit restaurant, arms crossed'),
  photo('road-trip', 'Road trip naps', 0, [0.25, 0.25], 'Aakar Kale in a car with a dog asleep in the lap'),
  photo('canyon', 'Grand Canyon', 0.4, [0.45, 0.25], 'Aakar Kale at a railing above the Grand Canyon'),
  photo('headshot', 'Studio day', 0.5, [0.5, 0.3], 'Studio portrait of Aakar Kale'),
])();

// A function, so the live build can drop it.
export const more = () => [
  photo('expo', 'On the expo floor', 0.5, [0.63, 0.23], 'Aakar Kale holding a copper-coloured panel, next to another attendee at an expo', 'photos'),
  photo('conference', 'Ship SF', 0, [0.21, 0.46], 'Aakar Kale taking a selfie with another attendee at a conference', 'photos'),
  photo('shop', 'Around town', 0.5, [0.5, 0.24], 'Aakar Kale in a sunny shop', 'photos'),
  photo('education', 'For quality education', 0.3, [0.42, 0.22], 'Aakar Kale holding a Quality Education sign', 'photos'),
];
