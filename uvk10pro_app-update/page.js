// Copyright 2026 Johan Denoyer (F4WAT) - https://github.com/jdenoy
// SPDX-License-Identifier: Apache-2.0
import { Ble, Client, LinkError, UpdateError, readApp, sleep, toPool } from './appupdate.js?v=2';

const REPO = 'jdenoy/uvk1-5v3-10pro-apps-compiled', RELINKS = 5;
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
  $('file').disabled = $('source').disabled = $('search').disabled = busy;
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
    showList();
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
    const bytes = toPool(await read());
    if (n !== picks) return;
    chosen = { ...readApp(bytes), bytes, from };
    showChosen();
  } catch (e) {
    if (n !== picks) return;
    $('chosen').textContent = `Cannot use this file: ${e.message}`;
  }
  refresh();
}

function chooseUrl(address, sha256 = '') {
  let url;
  return choose('a link', async () => {
    url = new URL(address, location.href);
    if (url.protocol !== 'https:' && url.origin !== location.origin) throw new Error('the link must start with https.');
    const r = await fetch(url, { cache: 'no-cache', credentials: 'omit' });
    if (!r.ok) throw new Error(`the server answered ${r.status}.`);
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (sha256) {
      const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      if (Array.from(sum, b => b.toString(16).padStart(2, '0')).join('') !== sha256) throw new Error('it is not the file its author published. Try again in a few minutes.');
    }
    return bytes;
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
  picked = '';
  choose(f.name, async () => new Uint8Array(await f.arrayBuffer()));
  $('file').value = '';
};

const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;
const spaced = s => s.replace(/([a-z])([A-Z])/g, '$1 $2');
const raw = (repo, path) => `https://raw.githubusercontent.com/${repo}/main/${path.split('/').map(encodeURIComponent).join('/')}`;

async function json(url) {
  const r = await fetch(url, { credentials: 'omit' });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  return r.json();
}
const tree = async (repo, at) => (await json(`https://api.github.com/repos/${repo}/git/trees/${at}?recursive=1`)).tree;

// Each read() -> [{ name, version, size, url, sha256, about }]: version, sha256
// and about where the source gives them.
const SOURCES = {
  official: {
    async read() {
      const repo = 'armel/uv-k10pro-firmware-custom';
      const files = (await tree(repo, 'main:archive/apps')).map(f => ({ size: f.size, m: /^v(\d+\.\d+\.\d+)\/([^/]+)\.app$/.exec(f.path), path: f.path })).filter(f => f.m);
      const last = files.reduce((v, f) => newer(f.m[1], v) ? f.m[1] : v, '0');
      this.note = `Apps of F4HWN ${last} for the UV-K10 Pro. The version shows once you choose one.`;
      return files.filter(f => f.m[1] === last).map(f => ({ name: spaced(f.m[2]), size: f.size, url: raw(repo, `archive/apps/${f.path}`) }));
    },
  },
  community: {
    note: 'Shared by their authors, not reviewed by F4HWN. Install only from authors you trust.',
    async read() {
      const repo = 'armel/fusion-community', list = await json(raw(repo, 'apps.json'));
      if (list.format !== 1) throw new Error('its format has changed');
      return list.apps.filter(a => /^apps\/[a-z0-9]+\/[\w.-]+\/[A-Za-z0-9]+\.app$/.test(a.file) && /^[0-9a-f]{64}$/.test(a.sha256))
        .map(a => ({ name: a.name, version: a.version, size: a.size, url: raw(repo, a.file), sha256: a.sha256, about: `By ${a.author}. ${a.description}` }));
    },
  },
  jdenoy: {
    note: 'Latest versions published by F4WAT.',
    async read() {
      const last = new Map();
      for (const f of await tree(REPO, 'main')) {
        const m = /^apps\/[^/]+\/([^/]+)-v([\w.-]+)\.app$/.exec(f.path);
        if (m && (!last.has(m[1]) || newer(m[2], last.get(m[1]).version))) last.set(m[1], { name: spaced(m[1]), version: m[2], size: f.size, url: raw(REPO, f.path) });
      }
      const own = [...last.values()].find(a => key(a.name) === 'appupdate');
      if (own) {
        $('get').href = own.url;
        $('get').textContent = `Download App Update ${own.version}`;
      }
      return [...last.values()];
    },
  },
};

/** The apps of a source, read once. A failure is tried again next time. */
function listOf(source) {
  source.apps ??= source.read().then(
    // App Update cannot replace itself.
    apps => apps.filter(a => key(a.name) !== 'appupdate').sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })),
    e => { source.apps = null; throw e; });
  return source.apps;
}

let shown = 0, picked = '';
async function showList() {
  const n = ++shown, source = SOURCES[$('source').value];
  let apps;
  $('listnote').textContent = 'Reading the list of apps…';
  try {
    apps = await listOf(source);
  } catch (e) {
    if (n !== shown) return;
    $('list').replaceChildren();
    $('listnote').textContent = `The list of apps could not be read (${e.message}). You can still open a file.`;
    return;
  }
  if (n !== shown) return;
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
  const found = apps.filter(a => words.every(w => `${a.name} ${a.about ?? ''}`.toLowerCase().includes(w)));
  $('list').replaceChildren(...found.map(app => {
    const li = document.createElement('li'), b = document.createElement('button');
    const title = document.createElement('span'), side = document.createElement('span');
    const old = client && installed.find(i => key(i.name) === key(app.name));
    title.textContent = app.version ? `${app.name} ${app.version}` : app.name;
    if (app.about) {
      const about = document.createElement('small');
      about.textContent = app.about;
      title.append(about);
    }
    side.className = 'soft';
    side.textContent = kb(app.size);
    if (old) side.append(document.createElement('br'), `has ${old.version}`);
    b.append(title, side);
    b.setAttribute('aria-pressed', String(app.url === picked));
    b.onclick = () => {
      press(b);
      picked = app.url;
      chooseUrl(app.url, app.sha256);
    };
    li.append(b);
    return li;
  }));
  $('listnote').textContent = found.length ? source.note : 'No app found.';
  refresh();
}
$('source').onchange = () => {
  $('search').value = '';
  try { localStorage.setItem('appupdate.source', $('source').value); } catch { /* private window */ }
  $('list').scrollTop = 0;
  showList();
};
$('search').oninput = showList;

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
try { $('source').value = localStorage.getItem('appupdate.source') ?? 'official'; } catch { /* private window */ }
if (!$('source').value) $('source').value = 'official';
refresh();
showList();
listOf(SOURCES.jdenoy).catch(() => {});   // for the App Update download, on any source
const link = new URLSearchParams(location.search).get('app');
if (link) chooseUrl(link);
