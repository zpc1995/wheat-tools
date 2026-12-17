/**
 * Interactive checks for the local UI kit (`src/ui`).
 *
 * The a11y and smoke checks prove that every tool renders and is keyboard
 * reachable, but they do not press the controls. The Fluent replacement shipped
 * a set of hand-written Dropdown, Tabs, Toast, Tooltip and Slider behaviours;
 * this script pins the parts that are easy to regress:
 *
 *   1. Tooltip renders a real floating bubble on hover/focus, positions it,
 *      links `description` tooltips via aria-describedby and closes on
 *      mouse-leave / Escape.
 *   2. Dropdown opens, selects an option, closes on Escape and outside click.
 *   3. TabList switches tabs by click and by arrow key, and the panel reacts.
 *   4. Slider/Switch expose their real accessible names and respond to the
 *      keyboard.
 *   5. Toast appears after an action, announces itself and auto-dismisses.
 *
 * Uses real mouse/keyboard events through CDP (not `.click()`), because
 * hit-testing, hover and keyboard default actions are part of what is tested.
 *
 * Usage: npm run build && node scripts/check-ui-kit.mjs
 */
import { spawn } from 'node:child_process';
import { readdirSync, unlinkSync, writeFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = `${ROOT}dist/`;
const PROFILE = '/tmp/wheat-tools-ui-kit-profile';
const PORT = 9488;

const assets = readdirSync(`${DIST}assets`);
const entry = assets.find((f) => /^index-.*\.js$/.test(f));
const css = assets.find((f) => f.endsWith('.css'));
if (!entry) {
  console.error('dist/assets 中找不到入口，请先执行 vite build');
  process.exit(1);
}

const FIXTURE = `${ROOT}.verify/ui-kit-fixture.png`;
writeFileSync(
  FIXTURE,
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
);

const pagePath = `${DIST}__ui-kit.html`;
writeFileSync(
  pagePath,
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">${
    css ? `<link rel="stylesheet" href="./assets/${css}">` : ''
  }</head><body><div id="root"></div>
<script type="module" src="./assets/${entry}"></script></body></html>`,
);
process.on('exit', () => {
  for (const file of [pagePath, FIXTURE]) {
    try {
      unlinkSync(file);
    } catch {
      // Already removed.
    }
  }
});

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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let ws;
let messageId = 0;
const pending = new Map();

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
    const found = await evaluate(
      `Boolean(document.querySelector(${JSON.stringify(selector)}))`,
    );
    if (found) return true;
    await sleep(120);
  }
  return false;
}

async function rectOf(selector) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom };
  })()`);
}

async function rectOfButtonText(text) {
  return evaluate(`(() => {
    const el = [...document.querySelectorAll('button')]
      .find((b) => b.textContent.trim() === ${JSON.stringify(text)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
}

/** A real pointer click, so hit-testing and outside-click handlers run. */
async function clickAt(x, y) {
  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
  await sleep(40);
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

async function clickSelector(selector) {
  const rect = await rectOf(selector);
  if (!rect) throw new Error(`找不到可点击元素: ${selector}`);
  await clickAt(rect.x, rect.y);
}

/** Moves the pointer onto a point (with an initial move so mouseenter fires). */
async function hoverAt(x, y) {
  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2, button: 'none' });
  await sleep(30);
  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
}

async function pressKey(key, code, vk) {
  await call('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk,
  });
  await call('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk,
  });
}

let passed = 0;
let failed = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed += 1;
  else failed += 1;
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${label}` +
      (ok ? '' : `\n        got      ${JSON.stringify(actual)}\n        expected ${JSON.stringify(expected)}`),
  );
}

try {
  let wsUrl = null;
  for (let attempt = 0; attempt < 60 && !wsUrl; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const targets = await response.json();
      wsUrl = targets.find((t) => t.type === 'page')?.webSocketDebuggerUrl ?? null;
    } catch {
      // Not listening yet.
    }
    if (!wsUrl) await sleep(500);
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
  });

  await call('Page.enable');
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await call('Page.navigate', { url: `file://${pagePath}` }).catch(() => undefined);
  await waitFor('.wt-tool-card');
  await sleep(800);
  // Pin the interface language so text assertions are deterministic.
  await evaluate(`try { localStorage.setItem('wheat-tools:locale', 'zh-CN'); } catch {} true`);
  await call('Page.reload', {}).catch(() => undefined);
  await waitFor('.wt-tool-card');
  await sleep(700);

  // ---- 1. Tooltip: label relationship ------------------------------------
  console.log('--- Tooltip（label）：悬停/聚焦/定位/Escape ---');
  const toggle = await rectOf('.wt-nav-toggle');
  await hoverAt(toggle.x, toggle.y);
  await sleep(450);
  const labelTip = await evaluate(`(() => {
    const tip = document.querySelector('[role=tooltip]');
    if (!tip) return null;
    const r = tip.getBoundingClientRect();
    const anchor = document.querySelector('.wt-nav-toggle').getBoundingClientRect();
    const gap = r.top >= anchor.bottom ? r.top - anchor.bottom : anchor.top - r.bottom;
    return {
      text: tip.textContent.trim(),
      visible: getComputedStyle(tip).visibility === 'visible',
      adjacent: gap >= 6 && gap <= 12,
      inViewport: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      pointerEvents: getComputedStyle(tip).pointerEvents,
      nativeTitle: document.querySelector('.wt-nav-toggle').getAttribute('title'),
    };
  })()`);
  check('悬停打开 label Tooltip 气泡', labelTip?.visible, true);
  check('气泡文本取自 content', labelTip?.text, '收起侧边栏');
  check('气泡自动避让并紧邻触发元素（上方或下方，间距约 8px）', labelTip?.adjacent, true);
  check('气泡完整落在视口内', labelTip?.inViewport, true);
  check('气泡不拦截鼠标（pointer-events: none）', labelTip?.pointerEvents, 'none');
  check('不再用原生 title 重复提示', labelTip?.nativeTitle, null);

  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 420, button: 'none' });
  await sleep(300);
  check('鼠标移出后关闭气泡', await evaluate(`!document.querySelector('[role=tooltip]')`), true);

  await evaluate(`document.querySelector('.wt-nav-toggle').focus()`);
  await sleep(180);
  check(
    '键盘聚焦立即显示气泡',
    await evaluate(
      `(() => { const t = document.querySelector('[role=tooltip]'); return t ? getComputedStyle(t).visibility : 'none'; })()`,
    ),
    'visible',
  );
  check(
    'label Tooltip 不改写触发按钮自己的 aria-label',
    await evaluate(`document.querySelector('.wt-nav-toggle').getAttribute('aria-label')`),
    '展开或收起侧边栏',
  );
  await pressKey('Escape', 'Escape', 27);
  await sleep(180);
  check('Escape 关闭气泡', await evaluate(`!document.querySelector('[role=tooltip]')`), true);
  await evaluate(`document.querySelector('.wt-nav-toggle').blur()`);

  // ---- 2. Tooltip: description + Dropdown --------------------------------
  console.log('\n--- Tooltip（description）与 Dropdown ---');
  await evaluate(`location.hash = '#/tools/json-formatter'; true`);
  await waitFor('[aria-label="默认展开层级"]');
  await sleep(450);

  const depth = await rectOf('[aria-label="默认展开层级"]');
  await hoverAt(depth.x, depth.y);
  await sleep(450);
  const descTip = await evaluate(`(() => {
    const tip = document.querySelector('[role=tooltip]');
    const trigger = document.querySelector('[aria-label="默认展开层级"]');
    return {
      visible: tip ? getComputedStyle(tip).visibility === 'visible' : false,
      text: tip ? tip.textContent.trim() : null,
      tipId: tip ? tip.id : null,
      describedBy: trigger ? trigger.getAttribute('aria-describedby') : null,
      describedNodeExists: trigger && trigger.getAttribute('aria-describedby')
        ? Boolean(document.getElementById(trigger.getAttribute('aria-describedby')))
        : false,
    };
  })()`);
  check('悬停显示 description Tooltip', descTip?.visible, true);
  check('description 文本正确', descTip?.text, '展开层级数，数字越大默认展开越深');
  check('aria-describedby 指向气泡 id', descTip?.describedBy, descTip?.tipId);
  check('aria-describedby 指向真实存在的节点', descTip?.describedNodeExists, true);

  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 420, button: 'none' });
  await sleep(300);
  check('移出后气泡与 aria-describedby 一并清理', await evaluate(`(() => {
    return !document.querySelector('[role=tooltip]') &&
      !document.querySelector('[aria-label="默认展开层级"]').hasAttribute('aria-describedby');
  })()`), true);

  await evaluate(`document.querySelector('[aria-label="默认展开层级"]').focus()`);
  await sleep(220);
  check('聚焦 Dropdown 也显示 description Tooltip', await evaluate(`(() => {
    const tip = document.querySelector('[role=tooltip]');
    return tip ? getComputedStyle(tip).visibility : 'none';
  })()`), 'visible');
  await evaluate(`document.querySelector('[aria-label="默认展开层级"]').blur()`);
  await sleep(300);
  check('失焦后 description Tooltip 关闭', await evaluate(`!document.querySelector('[role=tooltip]')`), true);

  // Dropdown: open, pick option, Escape, outside click.
  await clickSelector('[aria-label="缩进方式"]');
  await sleep(250);
  check('点击 Dropdown 打开 listbox', await evaluate(`(() => {
    const l = document.querySelector('[role=listbox]');
    return Boolean(l && l.getBoundingClientRect().height > 0);
  })()`), true);
  check('aria-expanded 同步为 true', await evaluate(`document.querySelector('[aria-label="缩进方式"]').getAttribute('aria-expanded')`), 'true');

  const optionRect = await evaluate(`(() => {
    const el = [...document.querySelectorAll('[role=option]')]
      .find((o) => o.textContent.trim() === '4 空格');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  await clickAt(optionRect.x, optionRect.y);
  await sleep(250);
  check('选择选项后触发器文本更新', await evaluate(`document.querySelector('[aria-label="缩进方式"]').textContent.trim()`), '4 空格');
  check('选择后 listbox 关闭', await evaluate(`!document.querySelector('[role=listbox]')`), true);

  await clickSelector('[aria-label="缩进方式"]');
  await sleep(200);
  await pressKey('Escape', 'Escape', 27);
  await sleep(220);
  check('Escape 关闭 Dropdown', await evaluate(`!document.querySelector('[role=listbox]')`), true);

  await clickSelector('[aria-label="缩进方式"]');
  await sleep(200);
  const heading = await rectOf('h1');
  await clickAt(heading.x, heading.y);
  await sleep(220);
  check('点击外部关闭 Dropdown', await evaluate(`!document.querySelector('[role=listbox]')`), true);

  // ---- 3. Tabs -----------------------------------------------------------
  console.log('\n--- TabList：点击 / 方向键 / 面板联动 ---');
  await evaluate(`location.hash = '#/tools/sql-formatter'; true`);
  await waitFor('[role=tablist][aria-label="输出模式"]');
  await sleep(450);
  check(
    '默认选中「美化」',
    await evaluate(`document.querySelector('[role=tab][aria-selected="true"]')?.textContent.trim()`),
    '美化',
  );
  const compactRect = await evaluate(`(() => {
    const el = [...document.querySelectorAll('[role=tab]')]
      .find((t) => t.textContent.trim() === '压缩成单行');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  await clickAt(compactRect.x, compactRect.y);
  await sleep(300);
  const afterTabClick = await evaluate(`(() => ({
    selected: document.querySelector('[role=tab][aria-selected="true"]')?.textContent.trim(),
    indentDisabled: document.querySelector('[aria-label="缩进宽度"]')?.disabled ?? null,
  }))()`);
  check('点击 Tab 切换选中项', afterTabClick.selected, '压缩成单行');
  check('Tab 切换驱动面板状态（缩进下拉被禁用）', afterTabClick.indentDisabled, true);

  await evaluate(`document.querySelector('[role=tab][aria-selected="true"]').focus()`);
  await pressKey('ArrowLeft', 'ArrowLeft', 37);
  await sleep(300);
  check(
    '方向键切回上一个 Tab',
    await evaluate(`document.querySelector('[role=tab][aria-selected="true"]')?.textContent.trim()`),
    '美化',
  );

  // ---- 4. Slider / Switch labels and keyboard ----------------------------
  console.log('\n--- Slider / Switch：可访问名称与键盘 ---');
  await evaluate(`location.hash = '#/tools/password-generator'; true`);
  await waitFor('input[type=range]');
  await sleep(450);
  check(
    '密码长度 Slider 有真实可访问名称',
    await evaluate(`[...document.querySelectorAll('input[type=range]')].map((el) => el.getAttribute('aria-label'))`),
    ['密码长度（字符数）'],
  );
  const sliderBefore = await evaluate(`document.querySelector('input[type=range]').value`);
  await evaluate(`document.querySelector('input[type=range]').focus()`);
  await pressKey('ArrowRight', 'ArrowRight', 39);
  await sleep(200);
  const sliderAfter = await evaluate(`document.querySelector('input[type=range]').value`);
  check('Slider 方向键可调节数值', Number(sliderAfter) > Number(sliderBefore), true);

  await clickSelector('input[role=switch]');
  await sleep(350);
  check(
    '切换 Switch 后显示单词数量 Slider 且名称正确',
    await evaluate(`[...document.querySelectorAll('input[type=range]')].map((el) => el.getAttribute('aria-label'))`),
    ['单词数量'],
  );

  await evaluate(`location.hash = '#/tools/image-tool'; true`);
  await waitFor('input[type=file]');
  await sleep(400);
  // The quality slider only renders once an image is loaded. Feed the hidden
  // file input a real 1x1 PNG through CDP so the check exercises the actual UI.
  await call('DOM.enable');
  const documentNode = await call('DOM.getDocument');
  const fileNode = await call('DOM.querySelector', {
    nodeId: documentNode.result.root.nodeId,
    selector: 'input[type=file]',
  });
  await call('DOM.setFileInputFiles', {
    nodeId: fileNode.result.nodeId,
    files: [FIXTURE],
  });
  await waitFor('[aria-label="图片质量（百分比）"]');
  check(
    '图片压缩质量 Slider 有真实可访问名称',
    await evaluate(`Boolean(document.querySelector('[aria-label="图片质量（百分比）"]'))`),
    true,
  );

  // ---- 5. Toast ----------------------------------------------------------
  console.log('\n--- Toast：出现 / 文案 / 自动消失 ---');
  await evaluate(`location.hash = '#/tools/uuid-generator'; true`);
  await waitFor('.wt-uuid-value');
  await sleep(500);
  const copyButton = await rectOfButtonText('复制');
  await clickAt(copyButton.x, copyButton.y);
  await sleep(320);
  const toast = await evaluate(`(() => {
    const t = document.querySelector('.ui-toast');
    return t ? { text: t.textContent.trim(), role: t.getAttribute('role'), live: t.getAttribute('aria-live') } : null;
  })()`);
  check('点击复制后出现 Toast', Boolean(toast), true);
  check('Toast 文案是复制结果', /已复制 UUID|复制失败/.test(toast?.text ?? ''), true);
  check('Toast 带 role="status"', toast?.role, 'status');
  await sleep(1900);
  check('Toast 超时后自动消失', await evaluate(`!document.querySelector('.ui-toast')`), true);
} catch (error) {
  failed += 1;
  console.log(`FAIL  运行中断: ${error?.stack ?? error}`);
} finally {
  try {
    ws?.close();
  } catch {
    // Ignore.
  }
  chrome.kill();
}

console.log(`\n${passed}/${passed + failed} passed${failed ? `, ${failed} FAILED` : ''}`);
process.exit(failed === 0 ? 0 : 1);
