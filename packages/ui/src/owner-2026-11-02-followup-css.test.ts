import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// New (Owner, 2026-11-02, pasted message after the sixteenth: fixes found by checking the live site): a search box of the customer site has one clear button, never the browser's native cross beside the kit's own.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);
const flat = css.replace(/\s+/g, ' ');

test("the browser's own clear mark of a search field is not drawn on the customer site (the kit's close button is the only one); staff screens are not touched here", () => {
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-search input\[type='search'\]::-webkit-search-cancel-button, \.ls-site\[data-ui='v2'\] \.ls-search input\[type='search'\]::-webkit-search-decoration \{ display: none;/,
  );
  const form = readFileSync(new URL('form.tsx', import.meta.url), 'utf8');
  assert.match(form, /name="close"|icon="close"/, "the kit's clear button still exists");
});
