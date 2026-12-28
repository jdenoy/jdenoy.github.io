// Copyright 2026 Johan Denoyer (F4WAT) - https://github.com/jdenoy
// SPDX-License-Identifier: Apache-2.0
import { Ble, Client, LinkError, SilentError, UpdateError, newer, readApp, sleep, toPool } from './appupdate.js?v=4';

const REPO = 'jdenoy/uvk1-5v3-10pro-apps-compiled', RELINKS = 5;
const $ = id => document.getElementById(id);
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const kb = n => `${Math.ceil(n / 1024)} KB`;

let ble = null, client = null, installed = [], radioVersion = '', queue = [], busy = false;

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
  $('install').disabled = busy || !up || !ready().length || queue.some(q => q.state === 'reading');
  $('install').textContent = ready().length > 1 ? `Install ${ready().length} apps` : 'Install';
  $('install').hidden = busy;
  $('cancel').hidden = $('work').hidden = !busy;
  $('refresh').disabled = busy || refreshing;
  $('file').disabled = $('source').disabled = $('search').disabled = busy;
  for (const b of document.querySelectorAll('#list button, #updates button, #chosen button, #all')) b.disabled = busy;
}

function lost() {
  if (busy) return;                       // install() connects again by itself
  client = null;
  $('radio').textContent = 'Not connected. Open App Update on the radio again to go on.';
  $('installedbox').hidden = $('check').hidden = true;
  refresh();
}

function showRadio(info) {
  $('radio').textContent = `Connected. App Update ${info.version}, ${info.freePages * 4} KB free.`;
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
    showRadio(info);
    radioVersion = info.version;
    $('installedbox').hidden = false;
    $('result').textContent = '';
    showQueue();
    showList();
    checkVersions();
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

// ---- versions

/** The latest version of an app of a source. The official list does not give
 *  it: it is read in the file. */
async function latest(app) {
  if (!app.version) {
    const r = await fetch(app.url, { cache: 'no-cache', credentials: 'omit' });
    if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
    app.version = readApp(toPool(new Uint8Array(await r.arrayBuffer()))).version;
  }
  return app.version;
}

function row(name, side, old = false) {
  const li = document.createElement('li'), s = document.createElement('span');
  li.className = 'row';
  s.className = old ? 'soft old' : 'soft';
  s.textContent = side;
  li.append(name, s);
  return li;
}

/** Compares the apps of the radio with every source, and tells which are old.
 *  What could not be compared is said too: it may be old. */
let checks = 0;
async function checkVersions() {
  const n = ++checks, unread = [], old = [], rows = [];
  let unknown = 0, unlisted = 0, self = null;
  $('check').hidden = false;
  $('versions').className = '';
  $('versions').textContent = 'Checking the versions of the apps…';
  $('updates').replaceChildren();
  $('unsure').textContent = '';
  $('all').hidden = true;
  $('selfold').hidden = true;
  $('installedtitle').textContent = `${installed.length} apps installed`;
  $('installed').replaceChildren(...installed.map(a => row(`${a.name} ${a.version}`, '')));

  const published = (await Promise.all(Object.values(SOURCES).map(async source => {
    try {
      const apps = await listOf(source);
      if (source.stale) unread.push(source.title);
      return apps.map(app => ({ app, source }));
    } catch {
      unread.push(source.title);
      return [];
    }
  }))).flat();
  const states = await Promise.all(installed.map(async a => {
    if (key(a.name) === 'appupdate') return ownLatest ? { version: ownLatest, self: true } : {};
    const found = published.filter(p => key(p.app.name) === key(a.name));
    // The radio does not tell who made an app: with two of the same name, no guess.
    if (found.length !== 1) return found.length ? { why: 'in several lists' } : unread.length ? {} : { why: 'not in the lists' };
    try {
      return { ...found[0], version: await latest(found[0].app) };
    } catch {
      return {};
    }
  }));
  if (n !== checks || !client) return;

  installed.forEach((a, i) => {
    const { version, why, app, source } = states[i];
    const late = Boolean(version) && newer(version, a.version);
    let side = why ?? 'not checked';
    if (why) unlisted++;
    else if (!version) unknown++;
    else if (late) {
      side = `${version} available`;
      if (app) old.push({ a, app, source, version });
    } else side = newer(a.version, version) ? `published: ${version}` : 'latest';
    rows.push(row(`${a.name} ${a.version}`, side, late));
  });
  $('installed').replaceChildren(...rows);

  if (ownLatest) self = newer(ownLatest, radioVersion);
  $('selfold').hidden = !self;
  $('selftext').textContent = `App Update ${radioVersion} is on the radio, the latest is ${ownLatest}. It cannot update itself: install it from a computer over USB-C. `;
  $('selfget').href = $('get').href;
  $('selfget').textContent = `Download App Update ${ownLatest}`;

  $('updates').replaceChildren(...old.map(({ a, app, source, version }) => {
    const li = document.createElement('li'), b = document.createElement('button');
    const title = document.createElement('span'), from = document.createElement('small'), side = document.createElement('span');
    from.textContent = `${a.version} on the radio. From: ${source.title}`;
    title.append(`${a.name} ${version}`, from);
    side.className = 'get';
    side.textContent = 'Update';
    b.append(title, side);
    b.dataset.url = app.url;
    b.onclick = () => toggle(app);
    li.append(b);
    return li;
  }));
  $('all').hidden = old.length < 2;
  $('all').onclick = () => {
    for (const { app } of old) if (!queued(app.url)) chooseUrl(app.url, app.sha256);
    $('chosen').scrollIntoView({ block: 'center' });
  };
  const count = old.length, say = [];
  $('versions').className = count ? 'old' : '';
  $('versions').textContent = count ? `${count} ${count === 1 ? 'app has' : 'apps have'} a newer version:`
    : unknown || self || unread.length || !ownLatest ? '' : unlisted ? 'The apps found in the lists are the latest versions.' : 'All apps are the latest versions.';
  $('versions').hidden = !$('versions').textContent;
  if (unlisted) say.push(`${unlisted} could not be compared: see the apps installed.`);
  if (unknown || unread.length || !ownLatest) say.push(`Some versions could not be checked${unread.length ? ` (no answer: ${unread.join(', ')})` : ''}. Refresh the lists later.`);
  $('unsure').textContent = say.join(' ');
  showList();
}

// ---- the apps to install, in order

// state: reading, bad (not usable), ready, next (its turn comes), sending,
// failed (can be tried again), done.
const ready = () => queue.filter(q => q.state === 'ready' || q.state === 'failed');
const queued = url => queue.find(q => q.url === url && q.state !== 'done');

function showQueue() {
  $('chosen').replaceChildren(...queue.map(q => {
    const li = document.createElement('li'), t = document.createElement('span'), x = document.createElement('button');
    const old = client && installed.find(a => a.name === q.name);
    t.textContent = !q.bytes ? q.label
      : `${q.name} ${q.version}, ${kb(q.size)}${old && q.state !== 'done' ? `. Replaces ${old.version}` : ''}. From ${q.from}.`;
    const say = { reading: 'Reading the file…', bad: `Cannot use this file: ${q.why}`, next: 'Waiting for its turn', sending: 'Installing…',
      failed: `Not installed. ${q.why}`, done: 'Installed' }[q.state];
    if (say) {
      const s = document.createElement('small');
      s.textContent = say;
      if (q.state === 'bad' || q.state === 'failed') s.className = 'bad';
      t.append(s);
    }
    x.textContent = '×';
    x.setAttribute('aria-label', `Remove ${q.name ?? q.label}`);
    x.onclick = () => remove(q);
    li.append(t, x);
    return li;
  }));
  if (!queue.length) $('chosen').textContent = 'No app chosen.';
  for (const b of document.querySelectorAll('#list button, #updates button')) {
    const on = Boolean(queued(b.dataset.url));
    b.setAttribute('aria-pressed', String(on));
    const get = b.querySelector('.get');
    if (get) get.textContent = on ? 'Added' : 'Update';
  }
  refresh();
}

function remove(q) {
  queue = queue.filter(o => o !== q);
  showQueue();
}

/** Adds an app at the end. read() -> bytes. */
async function add(label, from, url, read) {
  const q = { label, from, url, state: 'reading' };
  queue = [...queue.filter(o => o.state !== 'done'), q];
  $('result').textContent = '';
  showQueue();
  try {
    const bytes = toPool(await read());
    Object.assign(q, readApp(bytes), { bytes, state: 'ready' });
    // The radio keeps one app of a name: the last one chosen.
    if (queue.includes(q)) queue = queue.filter(o => o === q || o.name !== q.name);
  } catch (e) {
    Object.assign(q, { state: 'bad', why: e.message });
  }
  showQueue();
}

function chooseUrl(address, sha256 = '') {
  let url;
  try { url = new URL(address, location.href); } catch { /* told by read() */ }
  const from = url?.host === 'raw.githubusercontent.com' ? `GitHub, ${url.pathname.split('/').slice(1, 3).join('/')}` : url?.host;
  return add(decodeURIComponentSafe(url?.pathname.split('/').pop() || address), from, address, async () => {
    if (!url) throw new Error('the link is not valid.');
    if (url.protocol !== 'https:' && url.origin !== location.origin) throw new Error('the link must start with https.');
    const r = await fetch(url, { cache: 'no-cache', credentials: 'omit' });
    if (!r.ok) throw new Error(`the server answered ${r.status}.`);
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (sha256) {
      const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      if (Array.from(sum, b => b.toString(16).padStart(2, '0')).join('') !== sha256) throw new Error('it is not the file its author published. Try again in a few minutes.');
    }
    return bytes;
  });
}
function decodeURIComponentSafe(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

function toggle(app) {
  const q = queued(app.url);
  if (q) remove(q);
  else chooseUrl(app.url, app.sha256);
}

$('file').onchange = () => {
  for (const f of $('file').files) add(f.name, f.name, null, async () => new Uint8Array(await f.arrayBuffer()));
  $('file').value = '';
};

// ---- the lists

const spaced = s => s.replace(/([a-z])([A-Z])/g, '$1 $2');
const raw = (repo, path) => `https://raw.githubusercontent.com/${repo}/main/${path.split('/').map(encodeURIComponent).join('/')}`;

async function json(url) {
  const r = await fetch(url, { cache: 'no-cache', credentials: 'omit' });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  return r.json();
}
const tree = async (repo, at) => (await json(`https://api.github.com/repos/${repo}/git/trees/${at}?recursive=1`)).tree;

// Each read() -> [{ name, version, size, url, sha256, about }]: version, sha256
// and about where the source gives them.
// broadcastradio.app is the one official file not named after its app.
const NAMES = { broadcastradio: 'FM/AM Radio' };
let ownLatest = '';       // App Update's own
const SOURCES = {
  official: {
    title: 'Official (F4HWN)',
    async read() {
      const repo = 'armel/uv-k10pro-firmware-custom';
      const files = (await tree(repo, 'main:archive/apps')).map(f => ({ size: f.size, m: /^v(\d+\.\d+\.\d+)\/([^/]+)\.app$/.exec(f.path), path: f.path })).filter(f => f.m);
      const last = files.reduce((v, f) => newer(f.m[1], v) ? f.m[1] : v, '0');
      this.note = `Apps of F4HWN ${last} for the UV-K10 Pro. The version shows once you choose one.`;
      return files.filter(f => f.m[1] === last).map(f => ({ name: NAMES[f.m[2]] ?? spaced(f.m[2]), size: f.size, url: raw(repo, `archive/apps/${f.path}`) }));
    },
  },
  community: {
    title: 'Community',
    note: 'Shared by their authors, not reviewed by F4HWN. Install only from authors you trust.',
    async read() {
      const repo = 'armel/fusion-community', list = await json(raw(repo, 'apps.json'));
      if (list.format !== 1) throw new Error('its format has changed');
      return list.apps.filter(a => /^apps\/[a-z0-9]+\/[\w.-]+\/[A-Za-z0-9]+\.app$/.test(a.file) && /^[0-9a-f]{64}$/.test(a.sha256))
        .map(a => ({ name: a.name, version: a.version, size: a.size, url: raw(repo, a.file), sha256: a.sha256, about: `By ${a.author}. ${a.description}` }));
    },
  },
  jdenoy: {
    title: 'F4WAT (jdenoy)',
    note: 'Latest versions published by F4WAT.',
    async read() {
      const last = new Map();
      for (const f of await tree(REPO, 'main')) {
        const m = /^apps\/[^/]+\/([^/]+)-v([\w.-]+)\.app$/.exec(f.path);
        if (m && (!last.has(m[1]) || newer(m[2], last.get(m[1]).version))) last.set(m[1], { name: spaced(m[1]), version: m[2], size: f.size, url: raw(REPO, f.path) });
      }
      const own = [...last.values()].find(a => key(a.name) === 'appupdate');
      if (own) {
        ownLatest = own.version;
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
    apps => {
      source.at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return apps.filter(a => key(a.name) !== 'appupdate').sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    },
    e => { source.apps = null; throw e; });
  return source.apps;
}

/** Reads every source again. One that does not answer keeps its last list. */
let refreshing = false;
$('refresh').onclick = async () => {
  refreshing = true;
  $('refresh').textContent = 'Refreshing…';
  refresh();
  await Promise.all(Object.values(SOURCES).map(async source => {
    const last = source.apps;
    source.apps = null;
    source.stale = false;
    try {
      await listOf(source);
    } catch {
      source.apps = last;
      source.stale = Boolean(last);
    }
  }));
  refreshing = false;
  $('refresh').textContent = 'Refresh the lists';
  if (client && !busy) checkVersions();
  showList();
};

let shown = 0;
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
    if (old) {
      const has = document.createElement('span'), late = app.version && newer(app.version, old.version);
      has.textContent = `has ${old.version}${late ? ', old' : ''}`;
      if (late) has.className = 'old';
      side.append(document.createElement('br'), has);
    }
    b.append(title, side);
    b.dataset.url = app.url;
    b.onclick = () => toggle(app);
    li.append(b);
    return li;
  }));
  $('listnote').textContent = `${source.stale ? 'No answer from GitHub, this is the last list read. ' : ''}${found.length ? source.note : 'No app found.'} Read at ${source.at}.`;
  showQueue();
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

/** Sends one app, over new links when one is lost. */
async function send(app, turn) {
  let begun = 0, from = 0;
  $('bar').value = 0;
  $('count').textContent = '';
  $('step').textContent = `${turn}Offering ${app.name} to the radio…`;
  note(`! install ${app.name} ${app.version}, ${app.size} bytes, block ${client.block}`);
  for (let left = RELINKS; ; left--) {
    try {
      if (!ble.up) await ble.connect();
      await client.install(app.bytes, {
        waiting: () => { $('step').textContent = `${turn}Check that the radio shows ${app.name} ${app.version}, then press MENU on it.`; },
        progress: (done, total) => {
          if (!begun) { begun = performance.now(); from = done; }
          const s = (performance.now() - begun) / 1000, rate = (done - from) / s;
          $('bar').value = done / total;
          if (!client.stop) $('step').textContent = turn + (done < total ? `Sending ${app.name}. Keep this page open and the radio within 1 meter.` : 'The radio is checking the file…');
          $('count').textContent = `${Math.floor(done * 100 / total)} %, ${kb(done)} of ${kb(total)}` +
            (s > 3 && rate > 0 && done < total ? `, about ${Math.ceil((total - done) / rate)} s left` : '');
        },
      });
      break;
    } catch (e) {
      if (e instanceof UpdateError || !left || client.stop) throw e;
      $('step').textContent = `${turn}Link lost. Connecting again…`;
      await sleep(1000);
    }
  }
  const s = (performance.now() - begun) / 1000;
  note(`! installed in ${s.toFixed(1)} s, ${Math.round((app.size - 64 - from) / s)} bytes/s`);
}

$('install').onclick = async () => {
  const todo = ready();
  let done = 0, failed = 0, ended = '';
  busy = true;
  client.stop = false;
  client.block = Math.min(Number($('block').value), client.data);
  $('cancel').disabled = false;
  $('result').textContent = '';
  for (const q of todo) q.state = 'next';
  awake(true);
  for (const [i, q] of todo.entries()) {
    q.state = 'sending';
    showQueue();
    try {
      await send(q, todo.length > 1 ? `${i + 1} of ${todo.length}. ` : '');
      q.state = 'done';
      done++;
      installed = [...installed.filter(a => a.name !== q.name), { name: q.name, version: q.version }];
      if (client.stop && i < todo.length - 1) ended = 'Stopped.';
    } catch (e) {
      note(`! ${e.name} ${e.message}`);
      q.state = 'ready';
      // The radio refused this app: the next ones may do. Without a radio, or
      // once stopped here, the others stay in the list.
      if (client.stop) ended = 'Stopped.';
      else if (e instanceof SilentError) ended = 'The radio does not answer.';
      else if (!(e instanceof UpdateError)) ended = 'The link was lost. Connect and press Install again: it goes on from where it stopped.';
      else {
        Object.assign(q, { state: 'failed', why: e.message });
        failed++;
      }
    }
    if (ended) break;
  }
  for (const q of todo) if (q.state === 'next') q.state = 'ready';
  const apps = n => `${n} ${n === 1 ? 'app' : 'apps'}`;
  $('result').className = ended || failed ? 'bad' : '';
  $('result').textContent = [ended, done && `${apps(done)} installed.`, failed && `${apps(failed)} not installed, see above.`,
    ended && todo.length > done + failed && `${apps(todo.length - done - failed)} left to install.`,
    done && !ended && 'You can install more apps now.', done && (!ended || ble.up) && 'When you have finished, press EXIT on the radio to restart it.'].filter(Boolean).join(' ');
  if (done && ble.up) {
    try { showRadio(await client.info()); } catch { /* the free space stays as it was */ }
  }
  busy = false;
  awake(false);
  if (!ble.up) lost();
  if (done && client) checkVersions();
  showQueue();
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
$('build').textContent = `Page version ${new URL(import.meta.url).searchParams.get('v')}.`;
showQueue();
showList();
listOf(SOURCES.jdenoy).catch(() => {});   // for the App Update download, on any source
for (const link of new URLSearchParams(location.search).getAll('app')) chooseUrl(link);
