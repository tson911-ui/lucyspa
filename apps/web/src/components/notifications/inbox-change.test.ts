import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { reloadAfterChange } from './inbox-change';

test('a change that was made reloads the list; a failed one does not (so its error notice stays)', () => {
  let reloads = 0;
  const reload = () => {
    reloads += 1;
    return 'reloaded';
  };
  assert.equal(reloadAfterChange(true, reload), 'reloaded');
  assert.equal(reloads, 1);
  assert.equal(reloadAfterChange(false, reload), undefined);
  assert.equal(reloads, 1, 'no reload after a failed change');
});

// The wiring, pinned at the source (the component has no DOM test): "mark all read" asks the helper whether the change was made, and the mutate helper reports it.
test('the inbox gives the result of a change to reloadAfterChange (a failed change never reloads and clears its notice)', () => {
  const source = readFileSync(new URL('./inbox.tsx', import.meta.url), 'utf8');
  assert.match(
    source,
    /async function mutate\(key: string, work: \(\) => Promise<void>\): Promise<boolean>/,
  );
  assert.match(source, /\.then\(\(done\) => reloadAfterChange\(done, load\)\)/);
  assert.doesNotMatch(source, /\}\)\.then\(\(\) => load\(\)\)/, 'the unconditional reload is gone');
});
