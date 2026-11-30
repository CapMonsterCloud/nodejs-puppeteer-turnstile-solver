'use strict';

const { TurnstileRequest } = require('@zennolab_com/capmonstercloud-client');

const DEMO_URL = 'http://tsmanaged.zlsupport.com';

/** Runs before page scripts (page.evaluateOnNewDocument): records turnstile.render() options. */
function hookTurnstile() {
  let real;
  Object.defineProperty(window, 'turnstile', {
    configurable: true,
    get() { return real; },
    set(value) {
      if (value && typeof value.render === 'function' && !value.cmHooked) {
        const original = value.render.bind(value);
        value.render = (el, opts = {}) => {
          window.cmTurnstile = { sitekey: opts.sitekey, action: opts.action, cData: opts.cData };
          if (typeof opts.callback === 'function') window.cmTurnstileCallback = opts.callback;
          return original(el, opts);
        };
        value.cmHooked = true;
      }
      real = value;
    },
  });
}

/** Runs in the page: hooked render() options, or data-* attributes of an implicit widget. */
function readParams() {
  const el = document.querySelector('.cf-turnstile[data-sitekey], [data-sitekey]');
  return {
    hooked: window.cmTurnstile || null,
    attrs: el ? {
      sitekey: el.getAttribute('data-sitekey'),
      action: el.getAttribute('data-action'),
      cData: el.getAttribute('data-cdata'),
      callback: el.getAttribute('data-callback'),
    } : null,
  };
}

function mergeParams({ hooked, attrs }) {
  const h = hooked || {};
  const a = attrs || {};
  const params = {
    sitekey: h.sitekey || a.sitekey || null,
    action: h.action || a.action || undefined,
    cData: h.cData || a.cData || undefined,
    callback: a.callback || null,
  };
  if (!params.sitekey) throw new Error('Turnstile sitekey not found on the page');
  return params;
}

async function solveTurnstile(client, { websiteURL, params, userAgent }) {
  const result = await client.Solve(new TurnstileRequest({
    websiteURL, websiteKey: params.sitekey, pageAction: params.action, data: params.cData, userAgent,
  }));
  if (result.error) throw new Error(`CapMonster Cloud error: ${result.error}`);
  if (!result.solution || !result.solution.token) throw new Error('Empty solution returned');
  return result.solution.token;
}

/** Runs in the page: fills cf-turnstile-response (creates it if needed) and calls the callback. */
function injectToken(token, callbackName) {
  let inputs = Array.from(document.querySelectorAll('input[name="cf-turnstile-response"]'));
  if (!inputs.length && document.querySelector('form')) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'cf-turnstile-response';
    document.querySelector('form').appendChild(input);
    inputs = [input];
  }
  inputs.forEach((i) => { i.value = token; });
  const fn = window.cmTurnstileCallback || (callbackName ? window[callbackName] : null);
  if (typeof fn === 'function') fn(token);
  return { inputs: inputs.length, callbackFired: typeof fn === 'function' };
}

module.exports = { DEMO_URL, hookTurnstile, readParams, mergeParams, solveTurnstile, injectToken };
