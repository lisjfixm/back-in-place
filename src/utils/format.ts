/** 時間格式化：秒 → mm:ss（GDD 9.7 關卡列表最佳時間顯示） */
export function formatTime(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec < 0) return '--:--';
  const sec = Math.round(totalSec);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** 星等顯示：1–3 顆，其餘為空心占位 */
export function starLabel(stars: number): string {
  const filled = Math.max(0, Math.min(3, stars));
  return `${'★'.repeat(filled)}${'☆'.repeat(3 - filled)}`;
}
