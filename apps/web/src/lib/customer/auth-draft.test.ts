import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AUTH_EMAIL_KEY, readEmailDraft, writeEmailDraft } from './auth-draft';
import { maskEmail } from './mask-email';

// The email a visitor typed is kept for the tab (Step 2 review finding: it was lost on Back from "Quên mật khẩu"); only the email, never a password.

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

test('a typed email is kept under one key, an empty one removes it', () => {
  const storage = fakeStorage();
  assert.equal(readEmailDraft(storage), '');
  writeEmailDraft(storage, 'thu@example.com');
  assert.equal(storage.data.get(AUTH_EMAIL_KEY), 'thu@example.com');
  assert.equal(readEmailDraft(storage), 'thu@example.com');
  writeEmailDraft(storage, '');
  assert.equal(storage.data.has(AUTH_EMAIL_KEY), false);
  assert.equal([...storage.data.keys()].length, 0, 'nothing else is ever stored');
});

test('blocked or missing storage never throws, and an over-long stored value is ignored', () => {
  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(readEmailDraft(blocked), '');
  assert.doesNotThrow(() => writeEmailDraft(blocked, 'a@b.c'));
  assert.equal(readEmailDraft(null), '');
  assert.doesNotThrow(() => writeEmailDraft(null, 'a@b.c'));
  const storage = fakeStorage();
  storage.data.set(AUTH_EMAIL_KEY, 'x'.repeat(400));
  assert.equal(readEmailDraft(storage), '');
  writeEmailDraft(storage, 'y'.repeat(400));
  assert.equal(storage.data.get(AUTH_EMAIL_KEY)?.length, 320);
});

test('the activation step shows where the code went with the middle hidden', () => {
  assert.equal(maskEmail('thu@example.com'), 't***@example.com');
  assert.equal(maskEmail(' Lan.Anh@mail.vn '), 'L***@mail.vn');
  assert.equal(maskEmail('đào@example.com'), 'đ***@example.com');
  assert.equal(maskEmail('khong-phai-email'), 'khong-phai-email');
  assert.equal(maskEmail('@x.vn'), '@x.vn');
  assert.equal(maskEmail(''), '');
});
