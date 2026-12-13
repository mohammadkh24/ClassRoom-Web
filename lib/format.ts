export const faNumber = (value: number | string) => new Intl.NumberFormat('fa-IR').format(Number(value));
export function faDate(value?: string | null) { if (!value) return 'بدون زمان‌بندی'; return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
