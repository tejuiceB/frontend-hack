export function gridColumns(width: number, fontScale: number, minCell: number, maxColumns: number, gap = 8): number {
  return Math.max(1, Math.min(maxColumns, Math.floor((width + gap) / (minCell * Math.max(1, fontScale) + gap))));
}
