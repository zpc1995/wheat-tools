/**
 * Responsive layout audit for all 90 tool pages.
 *
 * The Fluent replacement introduced new Buttons, Inputs, Dropdowns and
 * MessageBars, and the mobile visual pass found seven pages where those
 * controls pushed a table or a whole column out of a 390px viewport. This check
 * pins the invariants so the same class of bug fails loudly instead of needing
 * another manual screenshot sweep:
 *
 *   - the emulated viewport width is actually applied (the harness carries the
 *     same viewport meta as index.html — without it "mobile" silently lays out
 *     at 980px and every screenshot is wrong);
 *   - `.wt-content` never scrolls horizontally;
 *   - visible content never extends past the viewport unless it sits inside an
 *     intentional horizontal scroller;
 *   - no text-bearing element is squeezed to 0px width (a collapsed grid column
 *     hides a whole panel without producing horizontal overflow);
 *   - no TabList overflows, no visible control is narrower than 24px, the page
 *     has an h1 and throws no runtime exception;
 *   - on mobile, every enabled Dropdown opens a popup fully inside the viewport.
 *
 * It checks 1440×900, 1024×768, 768×1024 and 390×844. Screenshots are not
 * saved here; a local visual pass can capture them from the same harness.
 *
 * Usage: npm run build && node scripts/check-layout.mjs
 */
import { spawn } from 'node:child_process';
import { readdirSync, unlinkSync, writeFileSync, rmSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = `${ROOT}dist/`;
const PROFILE = '/tmp/wheat-tools-layout-profile';
const PORT = 9489;

const assets = readdirSync(`${DIST}assets`);
const entry = assets.find((f) => /^index-.*\.js$/.test(f));
const css = assets.find((f) => f.endsWith('.css'));
if (!entry) {
  console.error('dist/assets 中找不到入口，请先执行 vite build');
  process.exit(1);
}

const pagePath = `${DIST}__layout.html`;
writeFileSync(
  pagePath,
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${
    css ? `<link rel="stylesheet" href="./assets/${css}">` : ''
  }</head><body><div id="root"></div>
<script type="module" src="./assets/${entry}"></script></body></html>`,
);
process.on('exit', () => {
  try {
    unlinkSync(pagePath);
  } catch {
    // Already removed.
  }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let ws;
let messageId = 0;
const pending = new Map();
const runtimeExceptions = [];

function call(method, params = {}) {
  const id = ++messageId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${method}`)), 30000);
    pending.set(id, (message) => {
      clearTimeout(timer);
      resolve(message);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await call('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.result?.exceptionDetails) {
    throw new Error(`evaluate 失败: ${response.result.exceptionDetails.text}`);
  }
  return response.result?.result?.value;
}

async function waitFor(selector, timeout = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`)) {
      return true;
    }
    await sleep(120);
  }
  return false;
}

async function mouseClick(x, y) {
  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
  await sleep(35);
  await call('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x,
    y,
    button: 'left',
    clickCount: 1,
  });
  await call('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x,
    y,
    button: 'left',
    clickCount: 1,
  });
}

async function pressEscape() {
  for (const type of ['keyDown', 'keyUp']) {
    await call('Input.dispatchKeyEvent', {
      type,
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    });
  }
}

/** Collects layout metrics for the currently rendered tool page. */
const METRICS = `(() => {
  const content = document.querySelector('.wt-content');
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 || r.height > 0;
  };
  const describe = (el) => {
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      cls: typeof el.className === 'string' ? el.className.split(/\\s+/).slice(0, 2).join('.') : '',
      text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40),
      left: Math.round(r.left),
      right: Math.round(r.right),
      width: Math.round(r.width),
    };
  };
  const insideHorizontalScroller = (el) => {
    let p = el.parentElement;
    while (p && p !== content) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
      p = p.parentElement;
    }
    return false;
  };
  const inViewport = (el) => {
    const r = el.getBoundingClientRect();
    return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
  };

  const offenders = [];
  for (const el of document.querySelectorAll('.wt-content *')) {
    if (!visible(el)) continue;
    if (el.closest('[role=tooltip], .ui-toaster')) continue;
    if (insideHorizontalScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) offenders.push(describe(el));
  }

  const collapsed = [];
  for (const el of document.querySelectorAll('.wt-content *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width !== 0 || r.height === 0) continue;
    const text = (el.textContent || '').trim();
    if (text.length < 2) continue;
    const parentRect = el.parentElement ? el.parentElement.getBoundingClientRect() : null;
    if (!parentRect || parentRect.width > 0) collapsed.push(describe(el));
  }

  const controls = [...document.querySelectorAll(
    '.wt-content button, .wt-content a[href], .wt-content input, .wt-content select, .wt-content textarea, .wt-content [role=tab], .wt-content [role=combobox], .wt-content [role=switch], .wt-content [role=radio]',
  )].filter((el) => visible(el) && inViewport(el) && !insideHorizontalScroller(el) && !el.closest('label.ui-checkbox, label.ui-radio, label.ui-switch'));
  const narrow = controls.map(describe).filter((item) => item.width < 24);

  const tablists = [...document.querySelectorAll('.wt-content [role=tablist]')]
    .filter(visible)
    .map((el) => ({
      overflow: el.scrollWidth > el.clientWidth + 1,
      ...describe(el),
    }));

  return {
    innerWidth,
    ok: Boolean(content),
    contentOverflow: content ? content.scrollWidth - content.clientWidth : 0,
    offenders: offenders.slice(0, 8),
    collapsed: collapsed.slice(0, 6),
    narrow: narrow.slice(0, 6),
    tablistOverflow: tablists.filter((item) => item.overflow),
    h1: document.querySelector('.wt-content h1')?.textContent?.trim() || '',
    buttons: document.querySelectorAll('.wt-content button').length,
  };
})()`;

let passed = 0;
let failed = 0;
const failures = [];

function check(label, actual, expected) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) {
    passed += 1;
    return;
  }
  failed += 1;
  const detail = `FAIL  ${label}\n        got      ${JSON.stringify(actual)}\n        expected ${JSON.stringify(expected)}`;
  failures.push(detail);
  console.log(detail);
}

/** Opens every enabled mobile Dropdown (one at a time) and checks its popup. */
async function checkMobilePopups(toolId) {
  const visibleDropdowns = `[...document.querySelectorAll('.wt-content [role=combobox]')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.disabled;
  })`;
  const count = await evaluate(`(${visibleDropdowns}).length`);
  for (let index = 0; index < count; index += 1) {
    const trigger = await evaluate(`(() => {
      const el = (${visibleDropdowns})[${index}];
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      return el.getAttribute('aria-label') || el.textContent.trim().slice(0, 24) || 'dropdown';
    })()`);
    await sleep(120);
    const rect = await evaluate(`(() => {
      const el = (${visibleDropdowns})[${index}];
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    })()`);
    if (!rect) continue;
    await mouseClick(rect.x, rect.y);
    await sleep(320);
    const popup = await evaluate(`(() => {
      const list = document.querySelector('[role=listbox]');
      if (!list) return null;
      const r = list.getBoundingClientRect();
      return {
        inside:
          r.left >= -1 &&
          r.right <= innerWidth + 1 &&
          r.top >= -1 &&
          r.bottom <= innerHeight + 1,
        left: Math.round(r.left),
        right: Math.round(r.right),
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
      };
    })()`);
    check(
      `移动端弹层 ${toolId} ${trigger}`,
      popup === null ? '未打开' : popup.inside,
      true,
    );
    await pressEscape();
    await sleep(180);
    if (await evaluate(`Boolean(document.querySelector('[role=listbox]'))`)) {
      await mouseClick(rect.x, rect.y);
      await sleep(160);
    }
  }
}

try {
  rmSync(PROFILE, { recursive: true, force: true });
} catch {
  // A fresh profile is nice, not required.
}

const chrome = spawn(
  'chromium',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    `--user-data-dir=${PROFILE}`,
    `--remote-debugging-port=${PORT}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore'] },
);

const MODES = [
  { name: '桌面 1440×900', width: 1440, height: 900, popups: false },
  { name: '小桌面 1024×768', width: 1024, height: 768, popups: false },
  { name: '平板 768×1024', width: 768, height: 1024, popups: false },
  { name: '手机 390×844', width: 390, height: 844, popups: true },
];

try {
  let wsUrl = null;
  for (let attempt = 0; attempt < 80 && !wsUrl; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const targets = await response.json();
      wsUrl = targets.find((t) => t.type === 'page')?.webSocketDebuggerUrl ?? null;
    } catch {
      // Not listening yet.
    }
    if (!wsUrl) await sleep(300);
  }
  if (!wsUrl) throw new Error('无法连接到 Chromium 调试端口');

  ws = new WebSocket(wsUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params?.exceptionDetails;
      runtimeExceptions.push(
        String(details?.exception?.description ?? details?.text ?? 'unknown').slice(0, 240),
      );
    }
  });

  await call('Page.enable');
  await call('Runtime.enable');

  await call('Page.navigate', { url: `file://${pagePath}` }).catch(() => undefined);
  await waitFor('.wt-tool-card');
  await sleep(900);
  await evaluate(`try { localStorage.setItem('wheat-tools:locale', 'zh-CN'); } catch {} true`);
  await call('Page.reload', {}).catch(() => undefined);
  await waitFor('.wt-tool-card');
  await sleep(800);

  const tools = await evaluate(`(() => [...document.querySelectorAll('.wt-tool-card__link')]
    .map((a) => a.getAttribute('href').split('/tools/')[1])
    .filter(Boolean))()`);

  for (const mode of MODES) {
    await call('Emulation.setDeviceMetricsOverride', {
      width: mode.width,
      height: mode.height,
      deviceScaleFactor: 1,
      mobile: mode.width < 500,
    });
    // Reload so the viewport meta is applied to a fresh document.
    await call('Page.navigate', { url: `file://${pagePath}` }).catch(() => undefined);
    await waitFor('.wt-tool-card');
    await sleep(800);

    let modePassed = 0;
    for (const toolId of tools) {
      runtimeExceptions.length = 0;
      await evaluate(`location.hash = '#/tools/${toolId}'; true`);
      const mounted = await waitFor('.wt-page');
      await sleep(600);
      let metrics;
      try {
        metrics = await evaluate(METRICS);
      } catch (error) {
        metrics = { ok: false, error: String(error) };
      }
      const issues = [];
      if (!mounted || !metrics?.ok) issues.push('页面未挂载');
      if (metrics?.innerWidth !== mode.width) {
        issues.push(`视口宽度 ${metrics?.innerWidth} ≠ ${mode.width}`);
      }
      if ((metrics?.contentOverflow ?? 0) > 1) {
        issues.push(`内容区横向溢出 ${metrics.contentOverflow}px`);
      }
      for (const item of metrics?.offenders ?? []) {
        issues.push(`元素超出视口: ${item.tag}.${item.cls} [${item.left},${item.right}] "${item.text}"`);
      }
      for (const item of metrics?.collapsed ?? []) {
        issues.push(`内容被压成 0 宽: ${item.tag}.${item.cls} "${item.text}"`);
      }
      for (const item of metrics?.narrow ?? []) {
        issues.push(`控件过窄(<24px): ${item.tag}.${item.cls} w=${item.width} "${item.text}"`);
      }
      for (const item of metrics?.tablistOverflow ?? []) {
        issues.push(`TabList 溢出: "${item.text}"`);
      }
      if (!metrics?.h1) issues.push('缺少 h1');
      if (!metrics?.buttons) issues.push('缺少按钮');
      if (runtimeExceptions.length > 0) {
        issues.push(`运行时异常: ${runtimeExceptions.join(' | ')}`);
      }
      check(`${mode.name} ${toolId}`, issues, []);
      if (issues.length === 0) modePassed += 1;

      if (mode.popups) {
        await checkMobilePopups(toolId);
      }
    }
    console.log(`${mode.name}: ${modePassed}/${tools.length} 个工具布局正常`);
    await evaluate(`location.hash = '#/'; true`);
    await waitFor('.wt-tool-card');
    await sleep(300);
  }
} catch (error) {
  failed += 1;
  const detail = `FAIL  运行中断: ${error?.stack ?? error}`;
  failures.push(detail);
  console.log(detail);
} finally {
  try {
    ws?.close();
  } catch {
    // Ignore.
  }
  chrome.kill();
}

console.log(`\n${passed}/${passed + failed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed > 0) {
  console.log('\n失败详情：');
  for (const failure of failures.slice(0, 30)) console.log(`\n${failure}`);
}
process.exit(failed === 0 ? 0 : 1);
