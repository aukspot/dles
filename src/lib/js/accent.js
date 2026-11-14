// Header and category colours: --pastel (app.css) softens them site-wide and
// --accent-sat helps a dark theme mute them further
export const accent = (h, s, l) =>
  `hsl(${h} calc(${s}% * var(--pastel, 1) * var(--accent-sat, 1)) calc(${l}% + var(--accent-light, 0%)) / var(--accent-alpha, 0.45))`
