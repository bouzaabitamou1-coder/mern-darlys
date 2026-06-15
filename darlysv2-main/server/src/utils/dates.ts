export function parseDateOnly(s: string): Date {
  return new Date(`${s}T00:00:00Z`);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const ci = parseDateOnly(checkIn);
  const co = parseDateOnly(checkOut);
  return Math.max(1, Math.round((co.getTime() - ci.getTime()) / 86400000));
}

export function rangesOverlap(
  aIn: string,
  aOut: string,
  bIn: string,
  bOut: string,
): boolean {
  return parseDateOnly(aIn) < parseDateOnly(bOut) && parseDateOnly(aOut) > parseDateOnly(bIn);
}
