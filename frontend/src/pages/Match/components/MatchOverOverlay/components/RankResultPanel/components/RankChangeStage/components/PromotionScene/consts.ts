/**
 * Sparkles in two rings around the badge (viewport %), popping one after another once it lands.
 * None straight below it, where the title and the rank name are.
 */
export const SPARKLES = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2 + (index % 2) * 0.2;
  const radius = index % 2 === 0 ? 26 : 17;
  return {
    left: 50 + Math.cos(angle) * radius,
    top: 40 + Math.sin(angle) * radius * 1.15,
    delay: 1 + ((index * 0.37) % 1.4),
    belowBadge: Math.sin(angle) > 0.7,
  };
}).filter((sparkle) => !sparkle.belowBadge);
