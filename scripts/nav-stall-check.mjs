// Regression check for the stalled navigation on /services (Owner, 2026-10-21): the filter-chip rail used to leave React in an endless
// commit loop in about a quarter of the page loads, and a tap on any link then never navigated. Each load is made in a fresh tab at the phone
// size, with a stub React DevTools hook installed before the page's scripts so React reports every commit to it. A load FAILS when
//   1. React commits more than STORM_COMMITS times in 200 ms after the page has settled (the loop; a quiet page commits 0 to 2 times), or
//   2. a real mouse click on the bottom tab bar's "products" link does not change the address within 3 s.
// Both are checked on every load, so a fix has to hold across many loads, not one lucky one.
//
//   node scripts/nav-stall-check.mjs [--url http://localhost:3100/vi/services] [--loads 30] [--headed] [--target /products]
//
// Needs a running web app (the production build, `next start`; dev mode is not the measured behaviour), Node 22+ (global WebSocket) and Edge or
// Chrome (UXUI_BROWSER overrides the path). Exit code 0: every load passed; 1: a load failed; 2: usage or no browser; 3: the server did not answer.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createProfile, disposeProfile } from './uxui-browser-profile.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args.splice(index, 2)[1] : fallback;
};
const headed = args.includes('--headed');
const url = flag('url', 'http://localhost:3100/vi/services');
const loads = Number(flag('loads', '30'));
const targetPath = flag('target', '/products');
const STORM_COMMITS = 100;

try {
  const status = (await fetch(url, { signal: AbortSignal.timeout(8000) })).status;
  if (status >= 400) throw new Error(`HTTP ${status}`);
} catch (error) {
  console.error(`FAIL: ${url} did not answer (${error?.cause?.code ?? error?.message})`);
  process.exit(3);
}

const candidates = [
  process.env.UXUI_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const browser = candidates.find((path) => existsSync(path));
if (!browser) {
  console.error('No Edge/Chrome found. Set UXUI_BROWSER to its path.');
  process.exit(2);
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const HOOK = `(() => {
  window.__commits = 0;
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, isDisabled: false, renderers: new Map(), _id: 0,
    inject() { return ++this._id }, onCommitFiberRoot() { window.__commits++ }, onPostCommitFiberRoot() {},
    onCommitFiberUnmount() {}, checkDCE() {}, sub() {}, on() {}, off() {}, emit() {} };
})();`;

const profile = createProfile('uxflow-');
const port = 9800 + Math.floor(Math.random() * 150);
const child = spawn(
  browser,
  [
    ...(headed ? [] : ['--headless=new']),
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--disable-gpu',
    '--no-first-run',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

/** A DevTools protocol connection to one target. */
async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  let counter = 0;
  const pending = new Map();
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++counter;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result
      .value;
  return { send, evaluate, close: () => socket.close() };
}

async function browserEndpoint() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      return (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json())
        .webSocketDebuggerUrl;
    } catch {
      await sleep(250);
    }
  }
  throw new Error('browser did not start');
}

let failed = 0;
let skipped = 0;
try {
  const main = await connect(await browserEndpoint());
  const origin = new URL(url).origin;
  const results = [];
  for (let index = 1; index <= loads; index++) {
    const { targetId } = await main.send('Target.createTarget', { url: 'about:blank' });
    const page = await connect(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
    await page.send('Page.enable');
    // A tab opened in a visible window can start in the background (visibilityState "hidden"), and a hidden page gets no input: bring it to the front.
    await main.send('Target.activateTarget', { targetId });
    await page.send('Page.bringToFront');
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
    await page.send('Page.navigate', { url });
    await sleep(2200); // loaded and settled, like "network idle" plus the first idle callbacks
    const first = await page.evaluate('window.__commits');
    await sleep(200);
    const commits = (await page.evaluate('window.__commits')) - first;
    // A real mouse click on the tab bar link to the target (the same input the stalled taps used).
    const readSpot = () =>
      page.evaluate(
        `(() => { const link = [...document.querySelectorAll('.ls-tab-bar a')].find((a) => a.pathname.endsWith(${JSON.stringify(targetPath)})); if (!link) return null; const r = link.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`,
      );
    let navigated = false;
    let diagnostics = '';
    // A tab in a window that another window covers stays "hidden" and is sent no input: wait for it to show; a load that never shows is skipped (reported), not counted as a pass or a failure.
    let visible = false;
    for (let waited = 0; waited < 3000 && !visible; waited += 150) {
      visible = (await page.evaluate('document.visibilityState')) === 'visible';
      if (!visible) await sleep(150);
    }
    // Click only where the link has stopped moving: two reads 150 ms apart must agree (a busy machine can still be laying the page out).
    let spot = await readSpot();
    for (let tries = 0; tries < 10 && spot; tries++) {
      await sleep(150);
      const next = await readSpot();
      const steady = next && Math.abs(next.x - spot.x) < 1 && Math.abs(next.y - spot.y) < 1;
      spot = next;
      if (steady) break;
    }
    if (spot && !visible) {
      skipped++;
      console.log(
        `skip load ${String(index).padStart(2)}: the page stayed hidden (the browser window is covered), so no input could be sent`,
      );
      page.close();
      await main.send('Target.closeTarget', { targetId });
      continue;
    }
    if (spot) {
      // What reached the page (for a failure that is not a render storm): clicks seen at the capture phase and whether they were already prevented.
      await page.evaluate(
        `(() => { window.__clicks = []; window.addEventListener('click', (e) => window.__clicks.push({ prevented: e.defaultPrevented, trusted: e.isTrusted, target: String(e.target && (e.target.tagName + '.' + String(e.target.className).split(' ')[0])) }), true) })()`,
      );
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: spot.x, y: spot.y });
      await page.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: spot.x,
        y: spot.y,
        button: 'left',
        clickCount: 1,
      });
      await page.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: spot.x,
        y: spot.y,
        button: 'left',
        clickCount: 1,
      });
      for (let waited = 0; waited < 3000 && !navigated; waited += 100) {
        await sleep(100);
        navigated = (await page.evaluate('location.pathname')).endsWith(targetPath);
      }
      if (!navigated) {
        diagnostics = JSON.stringify(
          await page.evaluate(
            `(() => ({ path: location.pathname, commits: window.__commits, focus: document.hasFocus(), visible: document.visibilityState, clicks: window.__clicks, underPointer: String((document.elementFromPoint(${spot.x}, ${spot.y}) || {}).className || '').slice(0, 40), spot: { x: ${Math.round(spot.x)}, y: ${Math.round(spot.y)} }, linkNow: (() => { const a = [...document.querySelectorAll('.ls-tab-bar a')].find((l) => l.pathname.endsWith(${JSON.stringify(targetPath)})); if (!a) return null; const r = a.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width) } })(), inner: [innerWidth, innerHeight], vv: [Math.round(visualViewport.width), Math.round(visualViewport.height), Math.round(visualViewport.offsetTop)] }))()`,
          ),
        );
      }
    }
    const storm = commits > STORM_COMMITS;
    const ok = !storm && navigated;
    if (!ok) failed++;
    results.push({ index, commits, navigated, ok });
    console.log(
      `${ok ? 'ok  ' : 'FAIL'} load ${String(index).padStart(2)}: ${commits} React commits in 200 ms${storm ? ' (render storm)' : ''}, tap on ${targetPath} ${spot ? (navigated ? 'navigated' : `DID NOT NAVIGATE ${diagnostics}`) : 'link not found'}`,
    );
    page.close();
    await main.send('Target.closeTarget', { targetId });
  }
  main.close();
  console.log(
    `${failed === 0 ? 'PASS' : 'FAIL'}: ${loads - failed - skipped}/${loads - skipped} loads clean${skipped ? `, ${skipped} skipped (page hidden)` : ''} (${origin}, ${headed ? 'headed' : 'headless'} browser)`,
  );
} finally {
  await disposeProfile(profile, child);
}
process.exit(failed === 0 ? 0 : 1);
