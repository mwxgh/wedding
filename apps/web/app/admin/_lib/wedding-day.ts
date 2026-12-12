/** Whole days from today to the wedding day (both at local midnight). */
export function daysUntil(date: string) {
  const day = new Date(date);
  const today = new Date();
  const a = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  const b = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((a - b) / 86_400_000);
}

/** "Còn 64 ngày", "Hôm nay là ngày cưới" or "Đã cưới 3 ngày". */
export function countdown(date: string) {
  const days = daysUntil(date);
  if (days > 0) return `Còn ${days.toLocaleString('vi-VN')} ngày`;
  if (days === 0) return 'Hôm nay là ngày cưới';
  return `Đã cưới ${(-days).toLocaleString('vi-VN')} ngày`;
}
