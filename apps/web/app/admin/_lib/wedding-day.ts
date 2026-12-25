import { daysUntil } from '../../_lib/format';

/** "Còn 64 ngày", "Hôm nay là ngày cưới" or "Đã cưới 3 ngày". */
export function countdown(date: string) {
  const days = daysUntil(date);
  if (days > 0) return `Còn ${days.toLocaleString('vi-VN')} ngày`;
  if (days === 0) return 'Hôm nay là ngày cưới';
  return `Đã cưới ${(-days).toLocaleString('vi-VN')} ngày`;
}
