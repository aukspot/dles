export function countGridColumns(el) {
  return getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length || 1
}
