export const unavailable = 'Not available';

export function metricLabel(value: number | null, suffix = ''): string {
  return value == null ? unavailable : `${value.toLocaleString()}${suffix}`;
}
