// Synthetic fixtures only; all external requests are intercepted.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const base = 'http://127.0.0.1:4192';
const api = 'https://api.ermao.net/get_apple_id';
const out = process.env.EVIDENCE_DIR || 'artifacts/apple-region-filter';
const entry = (region, name) => ({ region, email: `${name}@example.invalid`, password: `fake-${name}` });
const initial = [
  entry('美国', 'us-one'), entry(' 美国 ', 'us-two'), entry('日本', 'jp'),
  entry('  ', 'unknown-empty'), entry('未标注', 'unknown-labelled'),
  entry('加拿大', 'ca'), entry('英国', 'gb'), entry('德国', 'de'),
  { region: '占位地区', email: '请购买 VIP 通道获取', password: 'not-an-account' },
];

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', '4192', '--bind', '127.0.0.1', '--directory', 'docs/.vuepress/dist'], { stdio: 'ignore' });
  let browser;
  const results = [];
  try {
    for (let i = 0; ; i++) {
      try { assert.equal((await fetch(base, { method: 'HEAD' })).status, 200); break; }
      catch (error) { if (i > 30) throw error; await new Promise(resolve => setTimeout(resolve, 100)); }
    }
    browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      let accounts = initial, fail = false, requests = 0;
      await context.route('**/*', route => {
        const url = route.request().url();
        if (url === api) {
          requests++;
          return fail ? route.fulfill({ status: 503, body: 'synthetic failure' }) : route.fulfill({
            status: 200, contentType: 'application/json', body: JSON.stringify({ accounts, updated_at: 'synthetic fixture' }),
          });
        }
        return url.startsWith(base + '/') ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      await page.goto(base + '/blog/freeappleid/', { waitUntil: 'networkidle' });
      const group = page.locator('.account-region-filters');
      const button = label => group.getByRole('button', { name: new RegExp('^' + label + '（\\d+）$') });
      const initialCounts = { '全部': 8, '美国': 2, '日本': 1, '未标注': 2, '加拿大': 1, '英国': 1, '德国': 1 };
      const counts = async () => Object.fromEntries((await group.locator('.account-region-btn').allTextContents()).map(text => {
        const match = text.trim().match(/^(.+)（(\d+)）$/);
        assert(match, `missing account count in filter label: ${text.trim()}`);
        return [match[1], Number(match[2])];
      }));
      const cards = page.locator('.account-grid:not(.account-grid-skeleton) > *');
      const emails = () => cards.evaluateAll(nodes => nodes.map(node => node.querySelector('code').textContent.trim()));
      const refresh = async () => {
        await Promise.all([page.waitForResponse(api), page.locator('.refresh-btn').click()]);
        await page.waitForFunction(() => document.querySelector('.account-pool').getAttribute('aria-busy') === 'false');
      };
      await page.waitForFunction(() => document.querySelector('.account-pool').getAttribute('aria-busy') === 'false');
      assert.equal(await cards.count(), 8);
      assert.equal(await button('全部').getAttribute('aria-pressed'), 'true');
      assert.deepEqual((await group.locator('.account-region-btn').allTextContents()).map(text => text.trim()), ['全部（8）', '美国（2）', '日本（1）', '未标注（2）', '加拿大（1）', '英国（1）', '德国（1）']);
      assert.deepEqual(await counts(), initialCounts);
      const geometry = await group.evaluate(el => {
        const buttons = [...el.querySelectorAll('button')].map(button => button.getBoundingClientRect());
        return { overflow: el.scrollWidth > el.clientWidth, heights: buttons.map(rect => rect.height), tops: buttons.map(rect => rect.top), pageOverflow: document.documentElement.scrollWidth > innerWidth + 2 };
      });
      assert.equal(geometry.pageOverflow, false);
      assert(geometry.heights.every(height => height >= 44));
      assert(geometry.tops.every(top => Math.abs(top - geometry.tops[0]) < 1), 'filter buttons must stay in one row');
      if (width === 390) assert(geometry.overflow, 'mobile filter row should scroll instead of widening the page');

      await button('美国').click();
      assert.deepEqual(await emails(), ['us-one@example.invalid', 'us-two@example.invalid']);
      assert.equal(await button('美国').getAttribute('aria-pressed'), 'true');
      await button('日本').focus();
      await page.keyboard.press('Enter');
      assert.deepEqual(await emails(), ['jp@example.invalid']);
      assert.equal(await button('日本').getAttribute('aria-pressed'), 'true');
      assert.equal(await button('美国').getAttribute('aria-pressed'), 'false');
      assert.deepEqual(await counts(), initialCounts, 'counts must describe all accounts while one region is selected');
      await page.evaluate(() => {
        window.regionFilterCopies = [];
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => window.regionFilterCopies.push(text) } });
      });
      await page.locator('.copy-btn').nth(0).click();
      await page.locator('.copy-btn').nth(1).click();
      assert.deepEqual(await page.evaluate(() => window.regionFilterCopies), ['jp@example.invalid', 'fake-jp']);
      await group.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${out}/${width}-japan.png` });
      await button('未标注').click();
      assert.deepEqual(await emails(), ['unknown-empty@example.invalid', 'unknown-labelled@example.invalid']);
      await button('全部').click();
      assert.equal(await cards.count(), 8);

      await button('美国').click();
      accounts = [entry('美国', 'us-refreshed'), entry('日本', 'jp')];
      await refresh();
      assert.equal(await button('美国').getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await emails(), ['us-refreshed@example.invalid']);
      assert.deepEqual(await counts(), { '全部': 2, '美国': 1, '日本': 1 });
      accounts = [entry('日本', 'jp-only'), entry('', 'unknown-only')];
      await refresh();
      assert.equal(await button('全部').getAttribute('aria-pressed'), 'true');
      assert.equal(await button('美国').count(), 0);
      assert.deepEqual(await emails(), ['jp-only@example.invalid', 'unknown-only@example.invalid']);
      assert.deepEqual(await counts(), { '全部': 2, '日本': 1, '未标注': 1 });

      accounts = [];
      await refresh();
      assert.equal(await cards.count(), 0);
      assert.match(await page.locator('.account-pool').innerText(), /当前列表为空/);
      assert.deepEqual(await counts(), { '全部': 0 });
      fail = true;
      await refresh();
      assert(await page.locator('.account-error').isVisible());
      assert.deepEqual(await counts(), { '全部': 0 });
      fail = false;
      accounts = initial;
      await refresh();
      assert.equal(await cards.count(), 8);
      assert.equal(await button('全部').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.account-error').count(), 0);
      assert.deepEqual(await counts(), initialCounts);
      assert(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)));
      results.push({ width, requests, defaultAll: true, regionFiltering: true, regionCounts: true, globalCountsWhileFiltered: true, unknownRegionsMerged: true, keyboardAndCopy: true, selectionRetained: true, missingRegionReset: true, emptyAndErrorRecovery: true, horizontalOverflow: false });
      await context.close();
    }
    fs.writeFileSync(out + '/results.json', JSON.stringify(results, null, 2));
    console.log('PASS', results.length, 'region-filter viewport runs');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
