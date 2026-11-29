import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Owner, 2026-10-28 (second round): every "Đặt lịch" entry of the customer site leads the same way (sign-in first for a guest, the query kept, a press before the session is read
// waits for it), so they go through `BookingLink` / `useBookingEntry` and never carry their own href to the booking page. This pins it: a customer public component that builds
// a link to /account/book itself, or calls `bookingHref` / `bookServiceHref` directly, fails here.
// Migration (Owner, 2026-11-02): the booking page is `/{locale}/booking`; the guard now refuses BOTH the old member-area address and the new one written by hand in a public component, and the account screens
// (which sit inside the member area and know the member) may build the address only through `bookingHref`.
const PUBLIC = join(import.meta.dirname, '..', 'components', 'public');
const SCREENS = join(import.meta.dirname, '..', 'components', 'customer', 'screens');
const ALLOWED = new Set(['booking-link.tsx']);

test('no public component links to the booking page by itself', () => {
  const offenders: string[] = [];
  for (const name of readdirSync(PUBLIC)) {
    if (!name.endsWith('.tsx') || name.endsWith('.test.tsx') || ALLOWED.has(name)) continue;
    const text = readFileSync(join(PUBLIC, name), 'utf8')
      .split('\n')
      .filter((line) => !line.trim().startsWith('//') && !line.trim().startsWith('*'))
      .join('\n');
    if (
      /account\/book\b|\$\{(?:locale|base)\}\/booking?(?![\w-])|['"`]\/(?:vi|en)\/booking(?![\w-])|bookingHref\(|bookServiceHref\(/.test(
        text,
      )
    )
      offenders.push(name);
  }
  assert.deepEqual(offenders, []);
});

test('the booking link wraps the router link with the shared hook', () => {
  const text = readFileSync(join(PUBLIC, 'booking-link.tsx'), 'utf8');
  assert.match(text, /export function BookingLink/);
  assert.match(text, /bookingViaSignIn\(\{ ready, signedIn, staff, failed \}\)/);
  assert.match(text, /ANSWER_WAIT_MS/);
});

test('no account screen writes the booking address by hand', () => {
  const offenders: string[] = [];
  for (const name of readdirSync(SCREENS)) {
    if (!name.endsWith('.tsx') || name.endsWith('.test.tsx')) continue;
    const text = readFileSync(join(SCREENS, name), 'utf8')
      .split('\n')
      .filter((line) => !line.trim().startsWith('//') && !line.trim().startsWith('*'))
      .join('\n');
    if (
      /account\/book\b|\$\{(?:locale|base)\}\/booking?(?![\w-])|['"`]\/(?:vi|en)\/booking(?![\w-])/.test(
        text,
      )
    )
      offenders.push(name);
  }
  assert.deepEqual(offenders, []);
});
