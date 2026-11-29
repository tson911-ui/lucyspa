/**
 * An email with the middle hidden, "a***@example.com" (the activation PNG): the first character of the name, three stars, and the whole domain.
 * It is shown only to the person who typed it, so they can see which address the code went to; it is not a security measure. A value that is
 * not an address is returned as typed (the server has the last word on what is valid).
 */
export function maskEmail(email: string): string {
  const value = email.trim();
  const at = value.lastIndexOf('@');
  if (at < 1) return value;
  const name = [...value.slice(0, at)];
  return `${name[0] ?? ''}***${value.slice(at)}`;
}
