let locks = 0;
let previousOverflow = '';

/**
 * Khoá cuộn body có bộ đếm (drawer + flashcard có thể mở chồng nhau).
 * Trả về hàm mở khoá; gọi nhiều lần vẫn an toàn.
 */
export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (locks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  locks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks === 0) document.body.style.overflow = previousOverflow;
  };
}
