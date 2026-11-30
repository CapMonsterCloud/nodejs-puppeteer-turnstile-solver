# Puppeteer Cloudflare Turnstile Solver for Node.js with CapMonster Cloud

[![tests](https://github.com/CapMonsterCloud/nodejs-puppeteer-turnstile-solver/actions/workflows/test.yml/badge.svg)](https://github.com/CapMonsterCloud/nodejs-puppeteer-turnstile-solver/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A runnable **Node.js Puppeteer** example that solves the **Cloudflare Turnstile** captcha ("Verify you are human") with the official [CapMonster Cloud](https://capmonster.cloud/en/cloudflare-turnstile/?utm_source=github&utm_medium=repo-example&utm_campaign=nodejs-puppeteer-turnstile&utm_content=intro) SDK (`@zennolab_com/capmonstercloud-client`). Use it when Puppeteer scripts stop at a Turnstile widget on sites you own or are allowed to automate.

## What this example does

1. Launches Chrome with Puppeteer and installs a small hook before any page script runs.
2. Opens the page and captures the Turnstile `sitekey`, `action`, `cData` and callback.
3. Requests a token from CapMonster Cloud with `TurnstileRequest`, using the browser's User-Agent.
4. Fills `cf-turnstile-response`, calls the page callback and can submit the form.

Without arguments it runs on the public test form `tsmanaged.zlsupport.com`.

## Requirements

- Node.js 22.12 or newer (required by current Puppeteer)
- A CapMonster Cloud API key (see [Get an API key](#get-an-api-key))

## Quick start

```bash
git clone https://github.com/CapMonsterCloud/nodejs-puppeteer-turnstile-solver.git
cd nodejs-puppeteer-turnstile-solver
npm install

export CAPMONSTER_API_KEY=your_key          # Windows PowerShell: $env:CAPMONSTER_API_KEY="your_key"
npm start
HEADLESS=false node examples/solve-turnstile.js https://your-site.example/login "button[type=submit]"
```

Tests (no browser, network or API key):

```bash
npm test
```

## How it works

- **`page.evaluateOnNewDocument(hookTurnstile)`.** Puppeteer injects the hook into every new document before Cloudflare's script loads. The hook defines a setter for `window.turnstile` and wraps `render()` as soon as the real object is assigned, recording the options the page passes.
- **Two sources, one result.** `readParams()` returns the hooked options and the `data-*` attributes of an implicit widget; `mergeParams()` prefers the hooked values because they are what the page really sent to Cloudflare.
- **`action` and `cData` travel with the task.** `solveTurnstile()` forwards them as `pageAction` and `data`. Sites that set them reject tokens solved without them.
- **SDK errors become exceptions.** The Node SDK resolves with `{ error }` instead of throwing; the helper converts it so failures are visible.
- **Challenge pages are detected.** A "Just a moment..." title means a full-page Cloudflare Challenge, which needs a different task type; the script stops with a clear message.

## Common errors

| Symptom | Cause and fix |
|---|---|
| `Turnstile sitekey not found on the page` | The widget appears after an action. Trigger it first or raise the `waitForFunction` timeout. |
| `Full-page Cloudflare Challenge detected` | This is not a widget. Use the Cloudflare Challenge task type with your own proxy. |
| `Could not find Chrome (ver. ...)` | Run `npx puppeteer browsers install chrome`. |
| Token returned, form still rejected | The hook did not run (page opened before `evaluateOnNewDocument`) or the token is older than ~300 seconds. |
| `CapMonster Cloud error: ZERO_BALANCE` | Top up the balance or check the API key. |

## Get an API key

This example needs a CapMonster Cloud account and API key. Register and get the key on the [Cloudflare Turnstile solver page](https://capmonster.cloud/en/cloudflare-turnstile/?utm_source=github&utm_medium=repo-example&utm_campaign=nodejs-puppeteer-turnstile&utm_content=cta). There you will also find pricing and the API description.

## Responsible use

Use this example only on websites you own or are explicitly allowed to test and automate. Follow the website's terms of service and applicable laws, and keep your API key out of source control.

## Links

- Node.js SDK: [CapMonster Cloud Node.js SDK](https://github.com/CapMonsterCloud/capmonster-nodejs-captcha-solver)
- Cloudflare Turnstile solving with CapMonster Cloud: [capmonster.cloud/en/cloudflare-turnstile](https://capmonster.cloud/en/cloudflare-turnstile/?utm_source=github&utm_medium=repo-example&utm_campaign=nodejs-puppeteer-turnstile&utm_content=links)
