# Cloudflare Turnstile Solver for Node.js Puppeteer (CapMonster Cloud)

[![tests](https://github.com/CapMonsterCloud/nodejs-puppeteer-turnstile-solver/actions/workflows/test.yml/badge.svg)](https://github.com/CapMonsterCloud/nodejs-puppeteer-turnstile-solver/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js 22.12+](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Puppeteer](https://img.shields.io/badge/Puppeteer-automation-40B5A4?logo=puppeteer&logoColor=white)](https://pptr.dev/)

A runnable **Node.js Puppeteer Cloudflare Turnstile solver**: it finds the Turnstile widget, requests a token from the official [CapMonster Cloud Cloudflare Turnstile solver](https://capmonster.cloud/en/cloudflare-turnstile/?utm_source=github&utm_medium=repo-example&utm_campaign=nodejs-puppeteer-turnstile&utm_content=intro) with the `@zennolab_com/capmonstercloud-client` SDK and puts it back into the page. Use it when Puppeteer scripts stop at a Turnstile ("Verify you are human") widget on sites you own or are allowed to automate.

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

## Turnstile token basics

- The token goes into the hidden field `cf-turnstile-response` or into the widget callback.
- A token is valid for about 300 seconds and can be validated only once, so request a new one for every submission and submit right away.
- The same `TurnstileRequest` is used for Managed, Non-Interactive and Invisible widgets; you do not set the mode.

## Common errors

| Symptom | Cause and fix |
|---|---|
| `Turnstile sitekey not found on the page` | The widget appears after an action. Trigger it first or raise the `waitForFunction` timeout. |
| `Full-page Cloudflare Challenge detected` | This is not a widget. Use the Cloudflare Challenge task type with your own proxy. |
| `Could not find Chrome (ver. ...)` | Run `npx puppeteer browsers install chrome`. |
| Token returned, form still rejected | The hook did not run (page opened before `evaluateOnNewDocument`) or the token is older than ~300 seconds. |
| `CapMonster Cloud error: ZERO_BALANCE` | Top up the balance or check the API key. |

## Get an API key

This example needs a CapMonster Cloud account and API key. Register and get the key on the [Cloudflare Turnstile solver page](https://capmonster.cloud/en/cloudflare-turnstile/?utm_source=github&utm_medium=repo-example&utm_campaign=nodejs-puppeteer-turnstile&utm_content=cta). There you will also find pricing and the API description. New users can ask support for a $0.10 test balance after registering.

## Responsible use

Use this example only on websites you own or are explicitly allowed to test and automate. Follow the website's terms of service and applicable laws, and keep your API key out of source control.

## Links

- Node.js SDK: [CapMonster Cloud Node.js SDK](https://github.com/CapMonsterCloud/capmonster-nodejs-captcha-solver)
- Cloudflare Turnstile solving with CapMonster Cloud: [capmonster.cloud/en/cloudflare-turnstile](https://capmonster.cloud/en/cloudflare-turnstile/?utm_source=github&utm_medium=repo-example&utm_campaign=nodejs-puppeteer-turnstile&utm_content=links)

---

Cloudflare and Turnstile are trademarks of Cloudflare, Inc. Puppeteer is a project of the Chrome team at Google. CapMonster Cloud is not affiliated with or endorsed by these companies.
