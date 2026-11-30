'use strict';
// Usage:
//   export CAPMONSTER_API_KEY=your_key
//   node examples/solve-turnstile.js [pageUrl] [submitSelector]

const puppeteer = require('puppeteer');
const { CapMonsterCloudClientFactory, ClientOptions } = require('@zennolab_com/capmonstercloud-client');
const { DEMO_URL, hookTurnstile, readParams, mergeParams, solveTurnstile, injectToken } = require('../src/turnstile');

async function main() {
  const [url = DEMO_URL, submitSelector] = process.argv.slice(2);
  const apiKey = (process.env.CAPMONSTER_API_KEY || '').trim();
  if (!apiKey) throw new Error('CAPMONSTER_API_KEY is not set. Export it first: export CAPMONSTER_API_KEY=your_key');
  const client = CapMonsterCloudClientFactory.Create(new ClientOptions({ clientKey: apiKey }));

  const browser = await puppeteer.launch({ headless: process.env.HEADLESS !== 'false' });
  try {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(hookTurnstile);
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60_000 });
    if (/just a moment/i.test(await page.title())) {
      throw new Error('Full-page Cloudflare Challenge detected: this example handles the Turnstile widget only');
    }
    await page.waitForFunction(
      () => window.cmTurnstile || document.querySelector('[data-sitekey]'), { timeout: 20_000 });

    const params = mergeParams(await page.evaluate(readParams));
    console.log(`sitekey: ${params.sitekey}  action: ${params.action || '-'}  cData: ${params.cData || '-'}`);

    const token = await solveTurnstile(client, {
      websiteURL: page.url(), params, userAgent: await browser.userAgent(),
    });
    console.log(`token: ${token.slice(0, 32)}... (${token.length} chars)`);

    const result = await page.evaluate(injectToken, token, params.callback);
    console.log(`filled ${result.inputs} input(s), callback fired: ${result.callbackFired}`);
    if (submitSelector) {
      await Promise.all([page.waitForNavigation({ timeout: 30_000 }).catch(() => null), page.click(submitSelector)]);
      console.log(`submitted, now at ${page.url()}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
