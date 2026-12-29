/** The short side of a picture taken with a 36 × 24 mm sensor, along its height: a tall picture has the long side there. */
export const sensor = aspect => aspect < 1 ? 36 : 24;
