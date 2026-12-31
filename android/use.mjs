// Uses the app on the emulator as an owner does: makes an account, and teaches the agent an answer.
// Text is typed with the keyboard of the phone. The page is read through Chrome's debugging port.
import { execFileSync } from 'node:child_process';

const adb = (...words) => execFileSync('adb', words, { maxBuffer: 50_000_000 });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const picture = (name) =>
  execFileSync('sh', ['-c', `adb exec-out screencap -p > out/${name}.png`], { stdio: 'inherit' });

adb('forward', 'tcp:9222', 'localabstract:chrome_devtools_remote');
const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = pages.find(({ url }) => url.includes('ai-support-agent-web.onrender.com'));
if (!page) throw new Error('The app shows no page of the website.');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = () => reject(new Error('Chrome refused the connection.'));
});
const waiting = new Map();
socket.onmessage = ({ data }) => {
  const { id, result } = JSON.parse(data);
  waiting.get(id)?.(result);
};
let lastId = 0;
/** Runs code in the page and returns its value. */
async function run(expression) {
  const id = ++lastId;
  const answer = new Promise((resolve) => waiting.set(id, resolve));
  socket.send(
    JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, userGesture: true } }),
  );
  return (await answer).result.value;
}
async function until(what, expression) {
  for (let tries = 0; tries < 60; tries++) {
    if (await run(expression)) return console.log(`ok: ${what}`);
    await sleep(1000);
  }
  throw new Error(`This did not happen: ${what}`);
}
const shows = (text) => `document.body.innerText.includes(${JSON.stringify(text)})`;
const find = (selector, text) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})]` +
  `.find((element) => element.textContent.trim() === ${JSON.stringify(text)})`;
const press = async (text) => {
  await until(`"${text}" can be pressed`, `!!${find('a, button', text)}`);
  await run(`${find('a, button', text)}.click()`);
};
async function type(label, text) {
  await until(`the field "${label}" is there`, `!!${find('label', label)}`);
  await run(`${find('label', label)}.control.focus()`);
  await sleep(500);
  adb('shell', 'input', 'text', text.replaceAll(' ', '%s'));
  await until(
    `"${label}" holds what was typed`,
    `${find('label', label)}.control.value === ${JSON.stringify(text)}`,
  );
}

await until('no address bar', `matchMedia('(display-mode: standalone)').matches`);
await press('Create an account');
await type('Business name', 'Emulator Tea House');
await type('Email', `live-check-apk-${Date.now()}@example.com`);
await type('Password', 'a long test password');
picture('signup');
adb('shell', 'input', 'keyevent', 'KEYCODE_ESCAPE');
await press('Create account');
await until('the dashboard opens', shows('Overview'));
await sleep(1500);
picture('overview');
await press('More');
await sleep(500);
picture('more');
await press('Teach');
await type('Question', 'Do you wrap gifts');
await type('Answer', 'Yes, we wrap gifts for 20 taka.');
adb('shell', 'input', 'keyevent', 'KEYCODE_ESCAPE');
await press('Teach the agent');
await until('the answer is saved and ready', shows('Ready'));
picture('taught');
socket.close();
