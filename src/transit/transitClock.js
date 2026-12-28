/* The clock buses and trams run by: the real one, moved on when a rider skips ahead and held while a ride is paused. */
let offset = 0;
export const transitNow = () => Date.now() / 1000 + offset;
export const advance = seconds => { offset += seconds; };
