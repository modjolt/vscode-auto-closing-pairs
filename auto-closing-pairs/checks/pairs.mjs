// Starts the built VS Code's own web server with a throwaway profile and opens a file in headless Chrome.
// Characters are typed with real key events on an empty line, and the line's text and where the cursor is are
// read back; for wrapping, a word is selected with Shift+arrows first. The workbench is the same code as in the
// desktop app.
//
//   node pairs.mjs stock     in Markdown, without the setting: ( closes, ` and * do not  (guard)
//   node pairs.mjs markdown  "[markdown]": { "editor.language.autoClosingPairs": [["(", ")"], ["`", "`"],
//                            ["*", "*"]] }: ` and * close, ( still closes, [ no longer does (the list replaces the
//                            language's own), and _ still wraps a selected word (Markdown's own wrapping is kept)  (proof)
//   node pairs.mjs keep      with the same setting, Markdown's own wrapping pairs still wrap a selected word: _, ~
//                            and " (none of them is in the list)  (proof)
//   node pairs.mjs wrap      "[plaintext]": { "editor.language.autoClosingPairs": [["*", "*"]] }: in plain text *
//                            closes, and * on a selected word wraps it  (proof)
//   node pairs.mjs off       "[javascript]": { "editor.language.autoClosingPairs": [] }: in JavaScript, ( and "
//                            no longer close  (proof)
//   node pairs.mjs live      the setting added while the file is open applies at once  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "markdown", "keep", "wrap", "off", "live"].includes(mode)) {
  console.error("usage: node pairs.mjs stock|markdown|keep|wrap|off|live");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "ap-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ap-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
// the folder and the shared settings beside it: in the temporary folder, outside the app
const root = fs.mkdtempSync(path.join(os.tmpdir(), "ap-ws-"));
const work = path.join(root, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "notes.md"), "# Notes\n\n"); fs.writeFileSync(path.join(work, "app.js"), "\n"); fs.writeFileSync(path.join(work, "notes.txt"), "Notes\n\n");
const machine = path.dirname(settings);
const json = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2)); };
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true, "git.enabled": false,
  "security.workspace.trust.enabled": false,
};
if (mode === "user") {
  json(path.join(machine, "base.json"), { "window.title": "from-base ${activeEditorShort}", "workbench.statusBar.visible": false });
  json(settings, { ...base, "extends": "./base.json", "workbench.statusBar.visible": true });
} else if (mode === "folder") {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}" });
  const shared = path.join(root, "shared");
  json(path.join(shared, "team.json"), { "extends": ["./company.json"], "files.exclude": { "**/hidden.txt": true }, "editor.detectIndentation": false, "[plaintext]": { "editor.tabSize": 7 } });
  // extends team.json back: a loop must not hang or fail
  json(path.join(shared, "company.json"), { "extends": "./team.json", "[plaintext]": { "editor.tabSize": 3 } });
  json(path.join(work, ".vscode/settings.json"), { "extends": "../../shared/team.json", "[plaintext]": { "editor.insertSpaces": false } });
} else {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}", "editor.detectIndentation": false, "editor.tabSize": 5 });
  json(path.join(work, ".vscode/settings.json"), { "files.exclude": { "**/hidden.txt": true }, "[plaintext]": { "editor.tabSize": 6, "editor.insertSpaces": false } });
}

const PAIRS = { "editor.language.autoClosingPairs": [["(", ")"], ["`", "`"], ["*", "*"]] };
const MODE_SETTINGS = { stock: {}, markdown: { "[markdown]": PAIRS }, keep: { "[markdown]": PAIRS }, off: { "[javascript]": { "editor.language.autoClosingPairs": [] } }, wrap: { "[plaintext]": { "editor.language.autoClosingPairs": [["*", "*"]] } }, live: {} };
json(settings, { ...base, "window.title": "pairs ${activeEditorShort}", ...MODE_SETTINGS[mode] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms", "--disable-workspace-trust",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile, root]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, ({ off: "app.js", wrap: "notes.txt" }[mode] ?? "notes.md"));
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");
const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y, button = "left", clickCount = 1) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : (button === "middle" ? 4 : 1), clickCount });
const click = async (b, { button = "left", count = 1 } = {}) => {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (let c = 1; c <= count; c++) { await mouse("mousePressed", x, y, button, c); await mouse("mouseReleased", x, y, button, c); }
};

const title = () => js("document.title");
const typeKey = async (ch) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, text: ch, unmodifiedText: ch }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch }); await sleep(150); };
const key = async (k, code, kc, modifiers = 0) => { await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: kc, modifiers }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc, modifiers }); await sleep(100); };
// the text of the line the cursor is on (indentation left out), with | where the cursor is (from the status bar column)
const lineText = async () => (await js(`(() => { const cur = document.querySelector(".monaco-editor .cursors-layer .cursor"); const top = cur?.style.top; const line = [...document.querySelectorAll(".monaco-editor .view-lines .view-line")].find(v => v.style.top === top); return line ? line.textContent.replace(/ /g, " ") : null; })()`)) ?? "";
const column = async () => Number(/Col (\d+)/.exec(await js(`document.querySelector("#status\\\\.editor\\\\.selection")?.textContent ?? ""`) ?? "")?.[1] ?? 0);
const withCursor = async () => { const t = await lineText(), c = await column(); return (t.slice(0, c - 1) + "|" + t.slice(c - 1)).trimStart(); };
// a new empty line after the line being typed on (End with no modifier: the same on macOS, Linux and Windows)
const fresh = async () => { await key("End", "End", 35); await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(200); };
const tryType = async (ch) => { await fresh(); await typeKey(ch); return withCursor(); };

const wrapWord = async (ch) => {
  await fresh();
  await send("Input.insertText", { text: "bold" }); await sleep(200);
  for (let i = 0; i < 4; i++) await key("ArrowLeft", "ArrowLeft", 37, 8);
  await typeKey(ch);
  return (await lineText()).trim();
};

const fileName = ({ off: "app.js", wrap: "notes.txt" }[mode] ?? "notes.md");
await until("the editor did not open", 90, async () => (await title())?.includes(fileName));
await sleep(1500);
await click(await box(`document.querySelector(".monaco-editor .view-lines")`));
await sleep(300);

if (mode === "stock") {
  const paren = await tryType("("), tick = await tryType("`"), star = await tryType("*");
  if (paren !== "(|)" || tick !== "`|" || star !== "*|") await fail(`without the setting Markdown should close ( only: ( gave ${paren}, \` gave ${tick}, * gave ${star}`);
  console.log(`OK stock: in Markdown ( gives ${paren}, \` gives ${tick}, * gives ${star}`);
  await end(0);
}

if (mode === "keep") {
  const got = [await wrapWord("_"), await wrapWord("~"), await wrapWord('"')];
  if (got.join(" ") !== '_bold_ ~bold~ "bold"') await fail("Markdown's own wrapping was lost with the setting: _ ~ \" on a selected word gave " + got.join(" "));
  console.log(`OK keep: with the setting, Markdown's own pairs still wrap a selected word: ${got.join(" ")}`);
  await end(0);
}

if (mode === "wrap") {
  const star = await tryType("*"), wrapped = await wrapWord("*");
  if (star !== "*|*" || wrapped !== "*bold*") await fail(`in plain text with [["*", "*"]] expected *|* and *bold*: got ${star} and ${wrapped}`);
  console.log(`OK wrap: in plain text * gives ${star}, and * on the selected word gives ${wrapped}`);
  await end(0);
}

if (mode === "off") {
  const paren = await tryType("("), quote = await tryType('"');
  if (paren !== "(|" || quote !== '"|') await fail(`with an empty list ( and " should not close in JavaScript: ( gave ${paren}, " gave ${quote}`);
  console.log(`OK off: in JavaScript with an empty list, ( gives ${paren} and " gives ${quote}`);
  await end(0);
}

if (mode === "live") {
  const before = await tryType("`");
  if (before !== "`|") await fail("before the setting ` already closes: " + before);
  json(settings, { ...base, "window.title": "pairs ${activeEditorShort}", "[markdown]": PAIRS });
  await sleep(1500);
  const after = await until("the setting added while the file is open did not make ` close", 15, async () => { const t = await tryType("`"); return t === "`|`" ? t : null; });
  console.log(`OK live: before the setting \` gave ${before}; added while the file is open, \` gives ${after}`);
  await end(0);
}

// markdown
const tick = await tryType("`"), star = await tryType("*"), paren = await tryType("("), bracket = await tryType("[");
if (tick !== "`|`" || star !== "*|*" || paren !== "(|)" || bracket !== "[|") await fail(`expected \`|\`, *|*, (|) and [|: got ${tick}, ${star}, ${paren}, ${bracket}`);
// Markdown's own wrapping is kept: _ is not in the list but still wraps
const wrapped = await wrapWord("_");
if (wrapped !== "_bold_") await fail("Markdown's own wrapping was lost: _ on the selected word gave " + wrapped);
console.log(`OK markdown: \` gives ${tick}, * gives ${star}, ( gives ${paren}, [ gives ${bracket} (the list replaces Markdown's own pairs), and _ on the selected word still gives ${wrapped}`);
await end(0);
