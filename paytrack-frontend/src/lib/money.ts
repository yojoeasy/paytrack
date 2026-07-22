export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function formatMoney(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(paise / 100);
}
