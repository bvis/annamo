/** Draws a sheet when it is first asked for. It leaves the graphics card with the last square that shows it, and goes up again with the next. */
export const lazy = f => { let v; return () => v ??= f(); };
/** The same for a sheet that several squares share: it stays on the card. */
export const once = f => lazy(() => { const v = f(); v.keep = true; return v; });
