/**
 * What an inbox does after a change it asked the server for (mark one read, archive, mark all read). The list is reloaded ONLY when the change was made: a reload after a
 * failed change used to succeed and clear the error notice, so a failed "Đánh dấu tất cả đã đọc" looked like nothing had happened (Step 7, A3).
 */
export function reloadAfterChange<T>(done: boolean, reload: () => T): T | undefined {
  return done ? reload() : undefined;
}
