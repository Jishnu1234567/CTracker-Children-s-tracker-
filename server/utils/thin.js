// Keeps at most `max` items, evenly spread, always including the first and last.
// Used so long trails (a whole day/week) still cover the full period without sending thousands of points.
export function thin(items, max) {
  if (items.length <= max) return items;
  const step = (items.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => items[Math.round(i * step)]);
}
