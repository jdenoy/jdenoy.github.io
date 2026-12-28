// Copyright 2026 Johan Denoyer (F4WAT) - https://github.com/jdenoy
// SPDX-License-Identifier: Apache-2.0
// The host side of App Update's protocol (../README.md), and its Bluetooth
// link. Same behaviour as ../test/client.py: keep the two in step.

export const IDLE = 0, ASK = 1, RECEIVE = 2, DONE = 3, FAILED = 4;
const ERRORS = ['', 'This is not an app file.', 'This app was made for another firmware.',
  'No room left in the radio. Remove an app first.', 'App Update cannot replace itself: use a computer.',
  'Stopped.', 'The file arrived damaged. Send it again.', 'The radio could not write its memory.'];

export class UpdateError extends Error {}   // the radio's refusal, or its silence
export class SilentError extends UpdateError {}
export class LinkError extends Error {}     // the link is down: a new one can go on

export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Is version a later than b? 0.10 is after 0.9, 1.0 is 1.0.0, and 1.0-BETA is
 *  before 1.0. */
export function newer(a, b) {
  const [x, y] = [a, b].map(v => /^v?([\d.]*)(.*)$/i.exec(v.trim()));
  const [m, n] = [x, y].map(v => v[1].split('.').map(Number));
  for (let i = 0; i < Math.max(m.length, n.length); i++) {
    const d = (m[i] ?? 0) - (n[i] ?? 0);
    if (d) return d > 0;
  }
  if (!x[2] || !y[2]) return !x[2] && Boolean(y[2]);
  return x[2].localeCompare(y[2], 'en', { numeric: true }) > 0;
}

/** CRC-16/X-25. */
export function crc(data) {
  let c = 0xFFFF;
  for (const v of data) {
    c ^= v;
    for (let i = 0; i < 8; i++) c = c & 1 ? c >> 1 ^ 0x8408 : c >> 1;
  }
  return ~c & 0xFFFF;
}

export function frame(kind, payload = []) {
  const f = new Uint8Array(payload.length + 5);
  f.set([0xC3, payload.length + 1, kind.charCodeAt(0)]);
  f.set(payload, 3);
  const c = crc(f.subarray(1, f.length - 2));
  f.set([c & 255, c >> 8], f.length - 2);
  return f;
}

function text(bytes) {
  const end = bytes.indexOf(0);
  return String.fromCharCode(...bytes.subarray(0, end < 0 ? bytes.length : end));
}

/** The file as the app pool takes it. An app packed for the fixed slots of the
 *  older firmwares (header version 1) runs in the pool too: only its header
 *  changes, as UV Studio does. A paged one does not: it has to be rebuilt. */
export function toPool(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length <= 64 || text(bytes.subarray(0, 4)) !== 'FAP1' || v.getUint16(4, true) !== 1) return bytes;
  const flags = v.getUint16(18, true);
  if (flags & 0x1000 || v.getUint32(8, true) > 4096 || v.getUint16(60, true) > 0xF00) return bytes;
  const out = bytes.slice(), w = new DataView(out.buffer);
  w.setUint16(4, 2, true);
  // "Big slot" (0x2000) meant a record log: 2 log sectors (0x00F0) today.
  w.setUint16(18, flags & ~0x20F0 | (flags & 0x2000 ? 0x20 : 0), true);
  return out;
}

/** What a .app says of itself. Throws when it is not one App Update can take. */
export function readApp(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length <= 64 || text(bytes.subarray(0, 4)) !== 'FAP1') throw new Error('This is not an app file.');
  if (v.getUint16(4, true) !== 2) throw new Error('This app was built for an older app format.');
  if (bytes.length !== 64 + v.getUint32(8, true) + v.getUint16(60, true)) throw new Error('This file is incomplete or damaged.');
  return { name: text(bytes.subarray(20, 36)), version: text(bytes.subarray(36, 52)), size: bytes.length };
}

/** link: send(bytes) and receive(ms) -> bytes, empty when nothing came. */
export class Client {
  constructor(link, { tries = 5, timeout = 1500, block = 160, gap = 50 } = {}) {
    Object.assign(this, { link, tries, timeout, block, gap, buf: new Uint8Array(0), stop: false });
  }

  /** The next frame in the buffer, or null. */
  parse() {
    for (;;) {
      const i = this.buf.indexOf(0xC3);
      this.buf = i < 0 ? new Uint8Array(0) : this.buf.slice(i);
      if (this.buf.length < 2 || this.buf.length < this.buf[1] + 4) return null;
      const n = this.buf[1];
      if (n && crc(this.buf.subarray(1, n + 2)) === (this.buf[n + 2] | this.buf[n + 3] << 8)) {
        const f = this.buf.slice(2, n + 2);
        this.buf = this.buf.slice(n + 4);
        return f;
      }
      this.buf = this.buf.slice(1);
    }
  }

  /** One question, sent again until its answer comes: each can be. */
  async ask(kind, payload = [], answer = 'S', timeout = this.timeout) {
    for (let t = 0; t < this.tries; t++) {
      this.buf = new Uint8Array(0);
      await sleep(this.gap);              // the BLE chip: not right after its answer
      await this.link.send(frame(kind, payload));
      const end = performance.now() + timeout;
      for (;;) {
        const got = await this.link.receive(Math.max(0, end - performance.now()));
        if (!got.length) break;
        const all = new Uint8Array(this.buf.length + got.length);
        all.set(this.buf);
        all.set(got, this.buf.length);
        this.buf = all;
        for (let f; (f = this.parse());) if (f[0] === answer.charCodeAt(0)) return f.subarray(1);
      }
    }
    throw new SilentError('The radio does not answer.');
  }

  async status(kind = 'P', payload = [], timeout = this.timeout) {
    const d = await this.ask(kind, payload, 'S', timeout);
    return { state: d[0], error: d[1], at: new DataView(d.buffer, d.byteOffset).getUint32(2, true) };
  }

  async info() {
    const d = await this.ask('Q', [], 'I', 3000);
    return { protocol: d[0], apiLevel: d[1], flash: d[2], freePages: d[3] | d[4] << 8, data: d[5], version: text(d.subarray(6)) };
  }

  async apps() {
    const out = [];
    for (let slot = 0; slot < 255; slot++) {
      const d = await this.ask('L', [slot], 'A');
      if (d[0] === 255) break;
      slot = d[0];
      out.push({ slot, name: text(d.subarray(1, 17)), version: text(d.subarray(17, 33)) });
    }
    return out;
  }

  /** Offers a .app, waits for MENU on the radio, sends it. Goes on where it
   *  was cut. Set this.stop to give up. */
  async install(blob, { waiting = () => {}, progress = () => {}, poll = 300 } = {}) {
    const body = blob.subarray(64);
    const giveUp = async () => {
      if (!this.stop) return;
      await this.status('X');
      throw new UpdateError('Stopped.');
    };
    let s = await this.status('H', blob.subarray(0, 64), 3000);
    while (s.state === ASK) {
      await giveUp();
      await waiting();
      await sleep(poll);
      s = await this.status();
    }
    while (s.state === RECEIVE && s.at < body.length) {
      await giveUp();
      progress(s.at, body.length);
      const piece = body.subarray(s.at, s.at + this.block);
      const d = new Uint8Array(4 + piece.length);
      new DataView(d.buffer).setUint32(0, s.at, true);
      d.set(piece, 4);
      s = await this.status('D', d);
    }
    if (s.state === RECEIVE) {
      progress(s.at, body.length);
      s = await this.status('E', [], 15000);
    }
    if (s.state !== DONE) throw new UpdateError(ERRORS[s.error] || `Stopped (state ${s.state}, error ${s.error}).`);
  }
}

/** Web Bluetooth. The chip only takes writes with a response, and does not
 *  advertise its service: the radio is found by its name. */
export class Ble {
  constructor(note = () => {}) {
    Object.assign(this, { note, queue: [], wake: null, up: false, onlost: () => {} });
  }

  async choose() {
    this.device = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'K10-UPDATE' }], optionalServices: [0xFF12] });
    this.device.addEventListener('gattserverdisconnected', () => {
      this.note('! link lost');
      this.up = false;
      this.wake?.();
      this.onlost();
    });
  }

  async connect(ms = 20000) {
    this.queue = [];
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new LinkError('The radio does not connect.')), ms); });
    try {
      await Promise.race([this.open(), late]);
    } catch (e) {
      this.device.gatt.disconnect();
      throw e;
    } finally {
      clearTimeout(timer);
    }
    this.up = true;
    this.note('! connected');
  }

  async open() {
    const server = await this.device.gatt.connect();
    const service = await server.getPrimaryService(0xFF12);
    this.out = await service.getCharacteristic(0xFFF2);
    this.in = await service.getCharacteristic(0xFFF3);
    this.in.oncharacteristicvaluechanged = e => {
      const v = e.target.value, b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice();
      this.note('<', b);
      this.queue.push(b);
      this.wake?.();
    };
    await this.in.startNotifications();
  }

  async send(b) {
    if (!this.up) throw new LinkError('The link is down.');
    this.queue = [];
    this.note('>', b);
    try {
      await this.out.writeValueWithResponse(b);
    } catch (e) {
      this.note(`! write: ${e.name} ${e.message}`);
      throw new LinkError(e.message);
    }
  }

  async receive(ms) {
    if (!this.queue.length && this.up) {
      await new Promise(done => {
        const timer = setTimeout(done, ms);
        this.wake = () => { clearTimeout(timer); done(); };
      });
      this.wake = null;
    }
    if (this.queue.length) return this.queue.shift();
    if (!this.up) throw new LinkError('The link is down.');
    return new Uint8Array(0);
  }

  close() {
    this.device?.gatt.disconnect();
  }
}
