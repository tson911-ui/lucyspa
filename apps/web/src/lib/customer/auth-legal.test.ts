import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authLegal } from './auth-legal';

// New (Owner, 2026-10-31, eighth pasted message): the auth pages have no footer; the legal links they keep are the footer's own rule (terms, then privacy, only published pages, fixed labels).
const page = (slug: string, role: 'TERMS' | 'PRIVACY' | 'POLICY') => ({
  slug,
  role,
  title: slug,
  language: 'vi' as const,
});

test('terms first, then privacy, by role, with the footer labels; other policy pages are not linked', () => {
  const legal = authLegal('vi', [
    page('chinh-sach-bao-mat', 'PRIVACY'),
    page('chinh-sach-doi-tra', 'POLICY'),
    page('dieu-khoan', 'TERMS'),
  ]);
  assert.deepEqual(legal, {
    label: 'Thông tin pháp lý',
    links: [
      { href: '/vi/dieu-khoan', label: 'Điều khoản sử dụng' },
      { href: '/vi/chinh-sach-bao-mat', label: 'Chính sách bảo mật' },
    ],
  });
});

test('English labels; only the published ones; nothing when none is published or the shop profile is missing', () => {
  assert.deepEqual(authLegal('en', [page('privacy', 'PRIVACY')]), {
    label: 'Legal',
    links: [{ href: '/en/privacy', label: 'Privacy policy' }],
  });
  assert.equal(authLegal('vi', [page('giao-hang', 'POLICY')]), null);
  assert.equal(authLegal('vi', []), null);
  assert.equal(authLegal('vi', undefined), null);
});
