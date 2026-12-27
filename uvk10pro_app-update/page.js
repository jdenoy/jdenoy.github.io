// Copyright 2026 Johan Denoyer (F4WAT) - https://github.com/jdenoy
// SPDX-License-Identifier: Apache-2.0
import { Ble, Client, LinkError, UpdateError, readApp, sleep } from './appupdate.js';

const REPO = 'jdenoy/uvk1-5v3-10pro-apps-compiled', BRANCH = 'main', RELINKS = 5;
const $ = id => document.getElementById(id);
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const kb = n => `${Math.ceil(n / 1024)} KB`;

let ble = null, client = null, installed = [], chosen = null, busy = false, picks = 0;

// ---- trace

const lines = [], start = performance.now();
function note(what, bytes) {
  const hex = bytes ? ` ${String(bytes.length).padStart(3)} ${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}` : '';
  lines.push(`${((performance.now() - start) / 1000).toFixed(3).padStart(8)} ${what}${hex}`);
  if (lines.length > 6000) lines.splice(0, 1000);
  if (!bytes || !busy) $('trace').textContent = lines.slice(-60).join('\n');
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText([navigator.userAgent, ...lines].join('\n'));
    $('copy').textContent = 'Copied';
  } catch {
    $('copy').textContent = 'Could not copy';
  }
  setTimeout(() => { $('copy').textContent = 'Copy the trace'; }, 2000);
};

// ---- radio

function refresh() {
  const up = Boolean(client && ble?.up);
  $('connect').hidden = $('help').hidden = up;
  $('connect').disabled = busy || !navigator.bluetooth;
  $('install').disabled = busy || !up || !chosen;
  $('install').hidden = busy;
  $('cancel').hidden = $('work').hidden = !busy;
  $('file').disabled = busy;
  for (const b of $('list').querySelectorAll('button')) b.disabled = busy;
}

function lost() {
  if (busy) return;                       // install() connects again by itself
  client = null;
  $('radio').textContent = 'Not connected. Open App Update on the radio again to go on.';
  $('installedbox').hidden = true;
  refresh();
}

$('connect').onclick = async () => {
  $('connect').disabled = true;
  const link = new Ble(note);
  try {
    await link.choose();
    $('radio').textContent = 'Connecting…';
    await link.connect();
    const c = new Client(link);
    const info = await c.info();
    if (info.protocol !== 1) throw new UpdateError('This App Update needs a newer version of this page.');
    $('radio').textContent = 'Reading the apps installed…';
    installed = await c.apps();
    if (!link.up) throw new LinkError('The link was lost.');
    ble = link;
    client = c;
    client.data = info.data;
    ble.onlost = lost;
    $('radio').textContent = `Connected. App Update ${info.version}, ${info.freePages * 4} KB free.`;
    $('installedtitle').textContent = `${installed.length} apps installed`;
    $('installed').replaceChildren(...installed.map(a => {
      const li = document.createElement('li');
      li.textContent = `${a.name} ${a.version}`;
      return li;
    }));
    $('installedbox').hidden = false;
    $('result').textContent = '';
    showChosen();
  } catch (e) {
    note(`! ${e.name} ${e.message}`);
    link.device && link.close();
    // Closing the browser's list and a browser that blocks Bluetooth can both
    // be a NotFoundError: only the text tells them apart.
    if (link.device) $('radio').textContent = `Could not connect: ${e.message}`;
    else if (/cancel/i.test(e.message)) $('radio').textContent = 'No radio chosen. Open App Update on the radio: it must show BLUETOOTH.';
    else {
      $('radio').textContent = `The browser refused Bluetooth: ${e.message}`;
      $('help').open = true;
    }
  }
  refresh();
};

// ---- app

function showChosen() {
  if (!chosen) return;
  const old = installed.find(a => a.name === chosen.name);
  $('chosen').textContent = `${chosen.name} ${chosen.version}, ${kb(chosen.size)}` +
    `${old && client ? `. Replaces ${old.version}` : ''}. From ${chosen.from}.`;
}

/** read() -> bytes. Only the last choice counts. */
async function choose(from, read) {
  const n = ++picks;
  chosen = null;
  $('result').textContent = '';
  $('chosen').textContent = 'Reading the file…';
  refresh();
  try {
    const bytes = await read();
    if (n !== picks) return;
    chosen = { ...readApp(bytes), bytes, from };
    showChosen();
  } catch (e) {
    if (n !== picks) return;
    $('chosen').textContent = `Cannot use this file: ${e.message}`;
  }
  refresh();
}

function chooseUrl(address) {
  let url;
  return choose('a link', async () => {
    url = new URL(address, location.href);
    if (url.protocol !== 'https:' && url.origin !== location.origin) throw new Error('the link must start with https.');
    const r = await fetch(url, { cache: 'no-cache', credentials: 'omit' });
    if (!r.ok) throw new Error(`the server answered ${r.status}.`);
    return new Uint8Array(await r.arrayBuffer());
  }).then(() => {
    if (chosen && chosen.from === 'a link') {
      chosen.from = url.host === 'raw.githubusercontent.com' ? `GitHub, ${url.pathname.split('/').slice(1, 3).join('/')}` : url.host;
      showChosen();
    }
  });
}

function press(button) {
  for (const b of $('list').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
}

$('file').onchange = () => {
  const f = $('file').files[0];
  if (!f) return;
  press(null);
  choose(f.name, async () => new Uint8Array(await f.arrayBuffer()));
  $('file').value = '';
};

const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;

async function readList() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`);
    if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
    const last = new Map();
    for (const f of (await r.json()).tree) {
      const m = /^apps\/[^/]+\/([^/]+)-v([\w.-]+)\.app$/.exec(f.path);
      if (!m) continue;
      const app = { name: m[1].replace(/([a-z])([A-Z])/g, '$1 $2'), version: m[2], size: f.size, path: f.path };
      if (!last.has(m[1]) || newer(app.version, last.get(m[1]).version)) last.set(m[1], app);
    }
    for (const [name, app] of last) {
      if (key(name) !== 'appupdate') continue;
      last.delete(name);                  // it cannot replace itself: a download only
      $('get').href = `https://github.com/${REPO}/raw/${BRANCH}/${app.path}`;
      $('get').textContent = `Download App Update ${app.version}`;
    }
    $('list').replaceChildren(...[...last.values()].map(app => {
      const li = document.createElement('li'), b = document.createElement('button'), size = document.createElement('span');
      b.append(`${app.name} ${app.version}`, size);
      size.className = 'soft';
      size.textContent = kb(app.size);
      b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        press(b);
        chooseUrl(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${app.path}`);
      };
      li.append(b);
      return li;
    }));
    $('listnote').textContent = last.size ? 'Latest versions published by F4WAT:' : 'No app published yet.';
  } catch (e) {
    $('listnote').textContent = `The list of apps could not be read (${e.message}). You can still open a file.`;
  }
  refresh();
}

// ---- install

let lock = null;
async function awake(on) {
  try {
    if (on) lock = await navigator.wakeLock.request('screen');
    else { await lock?.release(); lock = null; }
  } catch { /* the screen may go off: the transfer can go on later */ }
}
document.addEventListener('visibilitychange', () => { if (busy && !document.hidden) awake(true); });
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });

$('cancel').onclick = () => {
  client.stop = true;
  $('cancel').disabled = true;
  $('step').textContent = 'Stopping…';
};

$('install').onclick = async () => {
  const app = chosen;
  let begun = 0, from = 0;
  busy = true;
  client.stop = false;
  client.block = Math.min(Number($('block').value), client.data);
  $('cancel').disabled = false;
  $('result').textContent = $('count').textContent = '';
  $('result').className = '';
  $('bar').value = 0;
  $('step').textContent = 'Offering the app to the radio…';
  refresh();
  awake(true);
  note(`! install ${app.name} ${app.version}, ${app.size} bytes, block ${client.block}`);
  try {
    for (let left = RELINKS; ; left--) {
      try {
        if (!ble.up) await ble.connect();
        await client.install(app.bytes, {
          waiting: () => { $('step').textContent = `Check that the radio shows ${app.name} ${app.version}, then press MENU on it.`; },
          progress: (done, total) => {
            if (!begun) { begun = performance.now(); from = done; }
            const s = (performance.now() - begun) / 1000, rate = (done - from) / s;
            $('bar').value = done / total;
            if (!client.stop) $('step').textContent = done < total ? 'Sending. Keep this page open and the radio within 1 meter.' : 'The radio is checking the file…';
            $('count').textContent = `${Math.floor(done * 100 / total)} %, ${kb(done)} of ${kb(total)}` +
              (s > 3 && rate > 0 && done < total ? `, about ${Math.ceil((total - done) / rate)} s left` : '');
          },
        });
        break;
      } catch (e) {
        if (e instanceof UpdateError || !left || client.stop) throw e;
        $('step').textContent = 'Link lost. Connecting again…';
        await sleep(1000);
      }
    }
    const s = (performance.now() - begun) / 1000;
    note(`! installed in ${s.toFixed(1)} s, ${Math.round((app.size - 64 - from) / s)} bytes/s`);
    $('result').textContent = `${app.name} ${app.version} is installed. Press EXIT on the radio to restart it.`;
  } catch (e) {
    note(`! ${e.name} ${e.message}`);
    $('result').className = 'bad';
    $('result').textContent = e instanceof UpdateError ? `Not installed. ${e.message}`
      : 'Not installed: the link was lost. Connect and install the same app again, it goes on from where it stopped.';
  }
  busy = false;
  awake(false);
  if (!ble.up) lost();
  refresh();
  note('! end');
};

// ----

if (!navigator.bluetooth) {
  $('unsupported').hidden = false;
  $('unsupported').textContent = isSecureContext
    ? 'This browser has no Web Bluetooth. Use Chrome on Android or on a computer.'
    : 'Bluetooth needs an https address.';
  $('help').open = true;
}
refresh();
readList();
const link = new URLSearchParams(location.search).get('app');
if (link) chooseUrl(link);
