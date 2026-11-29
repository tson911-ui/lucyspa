import type { AuthEnvironment } from '@lucy-spa/server';
import type { Response } from 'express';
import { capabilityDigest } from './crypto.js';

export function sessionCookie(header: string | undefined, name: string): string | undefined {
  if (header === undefined || header.length > 8_192) return undefined;
  const values = header.split(';').flatMap((part) => {
    const separator = part.indexOf('=');
    return separator !== -1 && part.slice(0, separator).trim() === name
      ? [part.slice(separator + 1).trim()]
      : [];
  });
  const value = values[0];
  return values.length === 1 && value !== undefined && capabilityDigest(value) !== null
    ? value
    : undefined;
}

/**
 * The session cookie. Without `maxAgeSeconds` it is a browser-session cookie (gone when the browser closes), as it always was; a remembered customer sign-in ("Ghi nhớ đăng nhập")
 * passes the session's remaining absolute lifetime so the browser keeps the cookie that long and no longer (the row expires on the server at the same moment).
 */
export function setSessionCookie(
  response: Response,
  config: AuthEnvironment,
  token: string,
  maxAgeSeconds?: number,
): void {
  if (capabilityDigest(token) === null) throw new Error('Invalid session capability');
  const lifetime =
    maxAgeSeconds !== undefined && Number.isInteger(maxAgeSeconds) && maxAgeSeconds > 0
      ? `; Max-Age=${String(maxAgeSeconds)}`
      : '';
  response.append('Set-Cookie', `${config.cookieName}=${token}; ${attributes(config)}${lifetime}`);
}

export function clearSessionCookie(response: Response, config: AuthEnvironment): void {
  response.append('Set-Cookie', `${config.cookieName}=; ${attributes(config)}; Max-Age=0`);
}

function attributes(config: AuthEnvironment): string {
  return `Path=/; HttpOnly; SameSite=Lax${config.cookieSecure ? '; Secure' : ''}`;
}
