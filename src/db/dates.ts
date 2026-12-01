// DATE columns travel as UTC midnight. The domain keeps them as "YYYY-MM-DD".
export function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function fromIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
