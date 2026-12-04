/* =============================================
   programmer.js — Programmer Calculator Logic
   BigInt-based: 8/16/32/64-bit (signed)
   ============================================= */

const $ = (sel) => document.querySelector(sel);
const resultEl    = $("#result");
const operationEl = $("#operation");

const RADIX  = { HEX: 16, DEC: 10, OCT: 8, BIN: 2 };
const PREFIX = { HEX: "0x", DEC: "", OCT: "0o", BIN: "0b" };
const SYMBOL = { "&": "AND", "|": "OR", "^": "XOR", "<<": "<<", ">>": ">>", "*": "×", "/": "÷", "+": "+", "-": "−" };

let base = "DEC", width = 32;
const signed = true;   // always signed (two's complement)
let tokens = [];      // e.g. ["FF", "+", "1"] — numbers are whole strings
let lastValue = 0n;   // result of the last "="
let hasError = false;

/* ── Helpers ── */
const isOp  = (t) => Object.hasOwn(SYMBOL, t);
const show  = (t) => (isOp(t) ? SYMBOL[t] : t.toUpperCase());
const wrap  = (v) => (signed ? BigInt.asIntN(width, v) : BigInt.asUintN(width, v));
const parse = (s, b = base) => BigInt(PREFIX[b] + s);
const fmt   = (v, b = base) => (b === "DEC" ? v : BigInt.asUintN(width, v)).toString(RADIX[b]).toUpperCase();
const group = (s) => s.replace(/\B(?=(.{4})+$)/g, " ");

const lastIsNum = () => tokens.length > 0 && !isOp(tokens.at(-1));
const current = () => {
    const nums = tokens.filter((t) => !isOp(t));
    return nums.length ? wrap(parse(nums.at(-1))) : lastValue;
};

/* ── Input ── */
function addDigit(d) {
    if (lastIsNum()) tokens[tokens.length - 1] += d;
    else tokens.push(d);
}

function addOp(op) {
    if (!tokens.length) tokens.push(fmt(lastValue));
    if (isOp(tokens.at(-1))) tokens[tokens.length - 1] = op;
    else tokens.push(op);
}

function backspace() {
    if (!tokens.length) return;
    const last = tokens.at(-1);
    const next = last.slice(0, -1);
    if (isOp(last) || next === "" || next === "-") tokens.pop();
    else tokens[tokens.length - 1] = next;
}

function setValue(v) {
    if (lastIsNum()) tokens[tokens.length - 1] = fmt(v);
    else tokens.push(fmt(v));
}

function calculate() {
    if (!tokens.length) return;
    if (isOp(tokens.at(-1))) tokens.pop();
    try {
        const expr = tokens.map((t) => (isOp(t) ? t : wrap(parse(t)) + "n")).join(" ");
        const out = wrap(eval(expr));
        addToHistory(`${tokens.map(show).join(" ")} (${base})`, fmt(out));
        lastValue = out;
    } catch {
        hasError = true;
        lastValue = 0n;
    }
    tokens = [];
}

/* ── Render ── */
function render() {
    const v = current();

    operationEl.textContent = tokens.map(show).join(" ");
    resultEl.textContent = hasError ? "Error" : lastIsNum() ? tokens.at(-1).toUpperCase() : fmt(v);

    // Step the result down a size when it is long (the sizes are in calculator.css)
    const len = resultEl.textContent.length;
    resultEl.dataset.size = len > 18 ? "s" : len > 13 ? "m" : len > 10 ? "l" : "xl";

    for (const b in RADIX) {
        const s = fmt(v, b);
        $(`#${b.toLowerCase()}Display`).textContent = b === "HEX" || b === "BIN" ? group(s) : s;
    }
    document.querySelectorAll(".readout").forEach((r) => r.classList.toggle("active-base", r.dataset.base === base));

    document.querySelectorAll(".keypad [data-num]").forEach((b) => {
        b.disabled = parseInt(b.dataset.num, 16) >= RADIX[base];
    });
}

/* ── Events ── */
$(".keypad").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    hasError = false;

    const { num, op, action } = btn.dataset;
    if (num !== undefined)          addDigit(num);
    else if (op !== undefined)      addOp(op);
    else if (action === "clear")    { tokens = []; lastValue = 0n; }
    else if (action === "delete")   backspace();
    else if (action === "not")      setValue(wrap(~current()));
    else if (action === "equal")    calculate();

    render();
});

$(".mode-bar").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const prev = base;
    const { base: b, width: w } = btn.dataset;
    if (!b && !w) return;   // a copy button in a readout row
    if (b) base = b;
    if (w) width = Number(w);

    // One choice per group: the readout rows pick the base, the segmented row the bit width
    btn.closest(".mode-group").querySelectorAll(b ? "button[data-base]" : "button[data-width]").forEach((x) => {
        x.classList.toggle("active", x === btn);
        x.setAttribute("aria-pressed", String(x === btn));
    });

    lastValue = wrap(lastValue);
    tokens = tokens.map((t) => (isOp(t) ? t : fmt(wrap(parse(t, prev)))));
    render();
});

/* Copy buttons are icons: the result shows as a class (check or alert icon) and a spoken message */
const copyStatus = $("#copyStatus");
const copyTimers = new Map();

$(".readouts").addEventListener("click", async (e) => {
    const btn = e.target.closest(".copy-btn");
    if (!btn) return;
    const baseName = btn.closest(".readout").dataset.base;
    const text = $(`#${btn.dataset.copy}`).textContent.replace(/\s/g, "");
    let ok = true;
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        ok = false;
    }
    btn.classList.toggle("is-copied", ok);
    btn.classList.toggle("is-failed", !ok);
    copyStatus.textContent = ok ? `${baseName} value copied` : `Couldn't copy the ${baseName} value`;
    clearTimeout(copyTimers.get(btn));
    copyTimers.set(btn, setTimeout(() => btn.classList.remove("is-copied", "is-failed"), 1200));
});

/* ── Keyboard: 0–9 and A–F, operators, Enter, Backspace, Esc ── */
const KEY_OPS = { "+": "+", "-": "-", "*": "*", "/": "/", "&": "&", "|": "|", "^": "^", "<": "<<", ">": ">>" };

document.addEventListener("keydown", (e) => {
    // Leave the key to an open drawer, a text field, or a focused button that uses it itself (menu.js)
    if (!AppShell.acceptsKey(e)) return;

    const k = e.key;
    let selector = null;
    if (/^[0-9a-f]$/i.test(k))           selector = `[data-num="${k.toUpperCase()}"]`;
    else if (KEY_OPS[k])                 selector = `[data-op="${KEY_OPS[k]}"]`;
    else if (k === "Enter" || k === "=") selector = '[data-action="equal"]';
    else if (k === "Backspace")          selector = '[data-action="delete"]';
    else if (k === "Escape")             selector = '[data-action="clear"]';
    else if (k === "~")                  selector = '[data-action="not"]';
    if (!selector) return;

    // Press the matching key, so digits the current base can't use stay disabled
    const btn = document.querySelector(`.keypad ${selector}`);
    if (!btn) return;
    e.preventDefault();
    btn.click();
});

render();