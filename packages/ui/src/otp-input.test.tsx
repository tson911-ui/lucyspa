import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { InputIcon, OtpInput, TextInput } from './index';

// The one-time code of the activation step (08 PNG pair): one real input behind six drawn boxes; and the leading icon of the customer fields.

test('one numeric input holds the code; six boxes draw it and mark the box that takes the next digit', () => {
  const html = renderToStaticMarkup(
    <OtpInput id="code" name="one-time-code" value="48" onValueChange={() => undefined} />,
  );
  assert.equal(html.match(/<input\b/g)?.length, 1, 'a screen reader finds one field');
  assert.match(html, /inputMode="numeric"|inputmode="numeric"/i);
  assert.match(html, /autoComplete="one-time-code"|autocomplete="one-time-code"/i);
  assert.match(html, /maxLength="6"|maxlength="6"/i);
  assert.match(html, /pattern="\[0-9\]\{6\}"/);
  assert.equal(html.match(/class="ls-otp-box"/g)?.length, 6);
  // The boxes are decoration (the input is the field).
  assert.match(html, /class="ls-otp-boxes" aria-hidden="true"/);
  assert.match(html, /data-filled="true"[^>]*>4<\/span>/);
  assert.match(html, /data-filled="true"[^>]*>8<\/span>/);
  assert.equal(html.match(/data-next="true"/g)?.length, 1);
  assert.match(html, /data-next="true"[^>]*><\/span>/);
});

test('an invalid code is marked on the group and on the input', () => {
  const html = renderToStaticMarkup(
    <OtpInput id="code" invalid value="" onValueChange={() => undefined} />,
  );
  assert.match(html, /data-invalid="true"/);
  assert.match(html, /aria-invalid="true"/);
});

test('the leading icon is decorative and sits inside the field wrapper', () => {
  const html = renderToStaticMarkup(
    <InputIcon icon="mail">
      <TextInput id="email" />
    </InputIcon>,
  );
  assert.match(
    html,
    /<span class="ls-input-icon"><svg[^>]*aria-hidden="true"[^>]*class="ls-input-icon-glyph"/,
  );
  assert.match(html, /<input[^>]*id="email"/);
});
