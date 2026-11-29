import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getCustomerDictionary } from '../../../i18n/customer';

// The browser's own check still stops an invalid sign-in, registration, reset or code form; what it says is said beside the field (Owner, 2026-10-26).
const source = readFileSync(new URL('auth.tsx', import.meta.url), 'utf8');

test('every form of the sign-in steps spreads the field checks, so none shows the browser bubble', () => {
  const forms = source.match(/<form\s/g) ?? [];
  const spread = source.match(/\{\.\.\.checks\.formProps\}/g) ?? [];
  assert.equal(forms.length, 5, 'sign in, activation code, register, reset, forgot');
  assert.equal(spread.length, forms.length, 'each form has the checks');
});

test('a message is cleared in the bubble phase of the input event: the capture phase re-rendered the field before its own onChange and ate the first key typed', () => {
  assert.match(source, /formProps: \{ onInvalidCapture, onInput \}/);
  assert.doesNotMatch(source, /onInputCapture/);
});

test('the browser check is kept (required, type, pattern and length stay on the fields) and its bubble alone is cancelled', () => {
  assert.match(source, /event\.preventDefault\(\);\s*const validity = control\.validity;/);
  assert.doesNotMatch(source, /noValidate/);
});

test('every required control the forms name has a "missing" sentence in both languages', () => {
  const names = [
    'email',
    'password',
    'name',
    // Migration (Owner, 2026-10-30): the registration no longer asks for a birthday or an address, so their sentences are gone with them.
    'phone',
    'new-password',
    'confirm-password',
    'one-time-code',
  ];
  for (const locale of ['vi', 'en'] as const) {
    const dictionary = getCustomerDictionary(locale);
    for (const name of names) {
      assert.ok(dictionary.auth.missing[name], `${locale}: ${name}`);
    }
    assert.ok(dictionary.auth.missingGeneric, `${locale}: generic`);
  }
  // Natural Vietnamese: never "khám" for a spa activity (the sentences name fields only).
  assert.doesNotMatch(JSON.stringify(getCustomerDictionary('vi').auth.missing), /khám/i);
});
