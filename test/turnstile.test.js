'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { hookTurnstile, mergeParams, solveTurnstile, injectToken } = require('../src/turnstile');

test('hook records render() options and callback', () => {
  const ctx = { window: {} };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(`(${hookTurnstile.toString()})();
    window.turnstile = { render: () => 'w1' };
    window.turnstile.render('#el', { sitekey: '0x4AAA', action: 'login', cData: 'c1', callback: (t) => { window.got = t; } });`, ctx);
  assert.deepEqual({ ...ctx.window.cmTurnstile }, { sitekey: '0x4AAA', action: 'login', cData: 'c1' });
  ctx.window.cmTurnstileCallback('T');
  assert.equal(ctx.window.got, 'T');
});

test('mergeParams prefers hooked values and needs a sitekey', () => {
  const p = mergeParams({ hooked: { sitekey: 'H', action: 'a' }, attrs: { sitekey: 'A', callback: 'cb' } });
  assert.equal(p.sitekey, 'H');
  assert.equal(p.action, 'a');
  assert.equal(p.callback, 'cb');
  assert.throws(() => mergeParams({ hooked: null, attrs: null }), /sitekey/);
});

test('solveTurnstile returns token and maps SDK errors', async () => {
  const ok = { Solve: async () => ({ solution: { token: 'TOK' } }) };
  const params = { sitekey: '0x4AAAAAAABUYP0XeMJF0xoy' };
  assert.equal(await solveTurnstile(ok, { websiteURL: 'https://a.test', params }), 'TOK');
  const bad = { Solve: async () => ({ error: 'ZERO_BALANCE' }) };
  await assert.rejects(solveTurnstile(bad, { websiteURL: 'https://a.test', params }), /ZERO_BALANCE/);
});

test('injectToken creates the hidden input and calls the named callback', () => {
  const appended = [];
  const form = { appendChild: (el) => appended.push(el) };
  const ctx = {
    document: { querySelectorAll: () => [], querySelector: () => form, createElement: () => ({}) },
    window: {},
  };
  ctx.window.done = (t) => { ctx.window.got = t; };
  vm.createContext(ctx);
  const r = vm.runInContext(`(${injectToken.toString()})('T2', 'done')`, ctx);
  assert.deepEqual({ ...r }, { inputs: 1, callbackFired: true });
  assert.equal(appended[0].value, 'T2');
  assert.equal(ctx.window.got, 'T2');
});
