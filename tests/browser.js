import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, resolve, sep } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(import.meta.dirname, '..');
const prefix = '/ai-cert-quest/';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const path = resolve(root, pathname.slice(prefix.length) || 'index.html');
  if (!pathname.startsWith(prefix) || !path.startsWith(root + sep)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const file = await readFile(path);
    response.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream' }).end(file);
  } catch {
    response.writeHead(404).end();
  }
});

await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const url = `http://127.0.0.1:${server.address().port}${prefix}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  const read = selector => page.locator(selector).textContent();

  await page.goto(url);
  await page.locator('.world').first().waitFor();
  assert.equal(await page.locator('.world').count(), 6);
  assert.equal(await read('#level'), 'LEVEL 01');
  assert.equal(await read('#xp-label'), '20 / 100 XP');
  assert.match(await read('#next-quest'), /AI Fluency.*AI Foundations.*AI Creation/s);
  await page.evaluate(() => document.fonts.ready);
  if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/aiq-desktop.png` });

  await page.locator('#story [data-action="finish"]').click();
  assert.equal(await read('#level'), 'LEVEL 02');
  assert.equal(await read('#total-xp'), '100');
  assert.match(await read('#toast'), /LEVEL UP/);
  assert.match(await read('#next-quest'), /AI Foundations/);
  await page.locator('#story [data-action="start"]').click();
  assert.equal(await read('#total-xp'), '120');
  await page.locator('#quest-a1 [data-action="link"]').click();
  assert.equal(await read('#linkedin'), '1');

  await page.locator('#worlds [data-world="1"]').click();
  assert.equal(await page.locator('#quests .quest').count(), 10);
  await page.locator('#search').fill('codex');
  assert.equal(await page.locator('#quests .quest').count(), 2);
  await page.locator('#search').fill('');

  await page.getByRole('button', { name: '+ Eigene Quest' }).click();
  await page.getByLabel('Kurstitel').fill('Workshop <3');
  await page.getByLabel('XP-Belohnung').fill('85');
  await page.getByLabel('Kurs-URL (optional)').fill('https://example.com/course');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  const custom = page.locator('#quests article').filter({ hasText: 'Workshop <3' });
  assert.equal(await custom.count(), 1);
  await custom.getByRole('button', { name: 'Schon fertig?' }).click();
  assert.equal(await read('#total-xp'), '205');
  await custom.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByLabel('XP-Belohnung').fill('175');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  assert.equal(await read('#total-xp'), '295');
  await page.reload();
  await custom.waitFor();
  assert.equal(await read('#total-xp'), '295');
  assert.equal(await read('#linkedin'), '1');

  const downloadEvent = page.waitForEvent('download');
  await page.locator('#export').click();
  const download = await downloadEvent;
  const snapshot = await readFile(await download.path());
  await custom.getByRole('button', { name: 'Löschen', exact: true }).click();
  await page.getByRole('button', { name: 'Quest löschen', exact: true }).click();
  await custom.waitFor({ state: 'detached' });
  assert.equal(await read('#total-xp'), '120');
  await page.locator('#import-file').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await page.locator('#toast').getByText('Datei ist kein gültiger Spielstand').waitFor();
  assert.match(await read('#toast'), /kein gültiger Spielstand/);
  await page.locator('#import-file').setInputFiles({
    name: 'save.json', mimeType: 'application/json', buffer: snapshot,
  });
  await page.getByRole('button', { name: 'Sicherung laden', exact: true }).click();
  await custom.waitFor();
  assert.equal(await read('#total-xp'), '295');

  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await custom.waitFor();
  assert.equal(await read('#total-xp'), '295');
  assert.equal(await page.evaluate(() => document.fonts.check('700 18px Pixelify')), true);
  await context.setOffline(false);
  await page.locator('#reset').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Neu starten', exact: true }).click();
  await custom.waitFor({ state: 'detached' });
  assert.equal(await read('#total-xp'), '20');
  assert.equal(await custom.count(), 0);
  assert.deepEqual(errors, []);

  const mobile = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: 'chromium', reducedMotion: 'reduce' });
  const small = await mobile.newPage();
  await small.goto(url);
  await small.locator('.world').first().waitFor();
  for (const width of [320, 375, 390, 430, 620, 820]) {
    await small.setViewportSize({ width, height: 844 });
    assert.equal(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `horizontal overflow at ${width}px`);
  }
  await small.setViewportSize({ width: 390, height: 844 });
  if (process.env.SCREENSHOT_DIR) {
    await small.evaluate(() => document.fonts.ready);
    await small.screenshot({ path: `${process.env.SCREENSHOT_DIR}/aiq-mobile.png` });
  }
  await small.locator('.world').first().tap();
  assert.equal(await small.locator('.world').first().getAttribute('aria-pressed'), 'true');
  await small.locator('#add').tap();
  assert.equal(await small.getByRole('dialog').isVisible(), true);
  await small.getByRole('button', { name: 'Abbrechen' }).tap();
  assert.equal(await small.getByRole('dialog').isVisible(), false);

  const profile = await mkdtemp(resolve(tmpdir(), 'ai-cert-quest-test-'));
  let installedContext;
  try {
    installedContext = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROMIUM || undefined });
    const installPage = installedContext.pages()[0];
    await installPage.goto(url);
    await installPage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cdp = await installedContext.newCDPSession(installPage);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
  } finally {
    await installedContext?.close();
    await rm(profile, { recursive: true, force: true });
  }
  console.log('Passed Chromium desktop flow, iPhone-sized touch and viewport checks, PWA installability, and offline reload.');
} finally {
  await browser?.close();
  server.close();
}
