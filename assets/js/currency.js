/* =============================================
   currency.js — Currency Converter Logic
   Reference rates from the Frankfurter API (v2):
   free, no API key — https://www.frankfurter.dev/
   ============================================= */

/* ── Settings ── */
const API_BASE    = "https://api.frankfurter.dev/v2";
const TIMEOUT_MS  = 10000;                 // abort a request that takes longer than 10 s
const LIST_TTL    = 24 * 60 * 60 * 1000;   // currency list: re-fetch after one day
const RATE_TTL    = 10 * 60 * 1000;        // a pair's rate: reuse for 10 minutes, then re-fetch
const MAX_SAVED   = 30;                    // rates kept in localStorage
const MAX_AMOUNT  = 1e15;
const LOCALE      = "en-US";
const POPULAR     = ["USD", "PHP", "EUR", "GBP", "JPY", "KRW", "SGD", "AUD", "CAD", "CNY"];
const STORE_LIST  = "calculator.currency.list.v1";
const STORE_RATES = "calculator.currency.rates.v1";

const $ = (sel) => document.querySelector(sel);
const resultEl    = $("#result");
const operationEl = $("#operation");
const amountInput = $("#amount");
const amountMsg   = $("#amountMsg");
const statusEl    = $("#ccStatus");
const statusText  = $("#ccStatusText");
const retryBtn    = $("#retryBtn");
const refreshBtn  = $("#refreshBtn");

/* ── State ── */
let fromCode = "USD", toCode = "PHP";
let currencies  = [];          // [{ code, name }] A–Z, as listed by the API
let names       = new Map();   // code → full name
let listState   = "loading";   // loading | ready | error
let listError   = "";
let listRequest = null;        // promise while the list is loading

const rates   = loadSavedRates();   // "USD/PHP" → { rate, date, fetchedAt }
let shown     = null;               // rate on screen: { key, rate, date, fetchedAt, saved }
let rateError = "";
let inFlight  = null;               // rate request being waited on: { key, ctrl }

const pairKey = () => `${fromCode}/${toCode}`;

/* ── Formatting ── */
const numberFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 10 });
const dateFmt   = new Intl.DateTimeFormat(LOCALE, { weekday: "short", year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
const timeFmt   = new Intl.DateTimeFormat(LOCALE, { hour: "numeric", minute: "2-digit" });
const stampFmt  = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const moneyFmts = new Map();

/** Formats money with the currency's usual decimals (JPY 0, USD 2, KWD 3). */
function formatMoney(value, code) {
    if (!moneyFmts.has(code)) {
        let digits = 2;
        try {
            digits = new Intl.NumberFormat(LOCALE, { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits;
        } catch { /* code unknown to this browser: keep 2 decimals */ }
        moneyFmts.set(code, {
            digits,
            fixed: new Intl.NumberFormat(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
            tiny:  new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 4 }),
        });
    }
    const f = moneyFmts.get(code);
    // A tiny non-zero amount would round to 0.00, so show its first significant digits instead
    return value !== 0 && Number(value.toFixed(f.digits)) === 0 ? f.tiny.format(value) : f.fixed.format(value);
}

/** "2026-12-04" → "Fri, Dec 4, 2026" (the API date is a calendar day, so no time zone shift). */
function formatRateDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return dateFmt.format(Date.UTC(y, m - 1, d));
}

/** When this page last got the rate, in the user's local time. */
function formatFetched(ms) {
    const d = new Date(ms);
    return d.toDateString() === new Date().toDateString() ? `Today, ${timeFmt.format(d)}` : stampFmt.format(d);
}

const describeCurrency = (code) => (names.has(code) ? `${code} · ${names.get(code)}` : code);

/* ── Storage (optional: private mode or a full quota just skips caching) ── */
function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* caching is best-effort */ }
}

function loadSavedRates() {
    const map = new Map();
    const saved = readStore(STORE_RATES);
    if (!saved || typeof saved !== "object") return map;
    for (const [key, e] of Object.entries(saved)) {
        if (/^[A-Z]{3}\/[A-Z]{3}$/.test(key) && Number.isFinite(e?.rate) && e.rate > 0 &&
            /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Number.isFinite(e.fetchedAt)) {
            map.set(key, { rate: e.rate, date: e.date, fetchedAt: e.fetchedAt });
        }
    }
    return map;
}

function saveRate(key, entry) {
    rates.set(key, entry);
    const newest = [...rates].sort((a, b) => b[1].fetchedAt - a[1].fetchedAt).slice(0, MAX_SAVED);
    writeStore(STORE_RATES, Object.fromEntries(newest));
}

/* ── API ── */
class ApiError extends Error {
    constructor(kind, status = 0, detail = "") {
        super(kind);
        this.kind   = kind;     // offline | network | timeout | http | format | empty
        this.status = status;
        this.detail = detail;
    }
}

/**
 * GETs JSON from the Frankfurter API with a timeout.
 * Aborting `signal` cancels the request; the caller then ignores the result.
 */
async function apiGet(path, { signal, cache = "default" } = {}) {
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, TIMEOUT_MS);
    const relay = () => ctrl.abort();
    if (signal?.aborted) ctrl.abort();
    signal?.addEventListener("abort", relay);

    try {
        const res  = await fetch(API_BASE + path, { signal: ctrl.signal, cache });
        const body = await res.json().catch((err) => {
            if (ctrl.signal.aborted) throw err;
            return undefined;
        });
        if (!res.ok)            throw new ApiError("http", res.status, typeof body?.message === "string" ? body.message : "");
        if (body === undefined) throw new ApiError("format");
        return body;
    } catch (err) {
        if (err instanceof ApiError) throw err;
        if (timedOut)                throw new ApiError("timeout");
        if (signal?.aborted)         throw err;
        throw new ApiError(navigator.onLine === false ? "offline" : "network");
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", relay);
    }
}

/** Turns any failure into a short message for the user. */
function describeError(err, from = fromCode, to = toCode) {
    if (!(err instanceof ApiError)) return "Something went wrong while loading exchange rates.";
    switch (err.kind) {
        case "offline": return "No internet connection. Check your connection, then retry.";
        case "network": return "Couldn't reach the Frankfurter rate service. It may be down, or your network may be blocking it.";
        case "timeout": return "The rate service took too long to respond.";
        case "format":  return "The rate service sent a response that couldn't be read.";
        case "empty":   return err.detail;
    }
    const bad = /invalid currency:\s*([A-Z0-9]+)/i.exec(err.detail)?.[1]?.toUpperCase();
    if (bad)                                       return `${bad} isn't supported by the rate service.`;
    if (err.status === 404 || err.status === 422)  return `No exchange rate is available for ${from} → ${to}.`;
    if (err.status === 429)                        return "Too many requests to the rate service. Wait a moment, then retry.";
    if (err.status >= 500)                         return `The rate service is unavailable right now (error ${err.status}).`;
    return `The rate service returned an error (${err.status}).`;
}

/* ── Currency list ── */
function parseCurrencies(body) {
    if (!Array.isArray(body)) throw new ApiError("format");
    const list = body
        .filter((c) => c?.type === "currency" && /^[A-Z]{3}$/.test(c.iso_code))
        .map((c) => ({ code: c.iso_code, name: typeof c.name === "string" && c.name.trim() ? c.name.trim() : c.iso_code }))
        .sort((a, b) => a.code.localeCompare(b.code));
    if (!list.length) throw new ApiError("empty", 0, "The rate service returned no currencies.");
    return list;
}

function loadCurrencies() {
    if (listRequest) return listRequest;

    const saved     = readStore(STORE_LIST);
    const savedList = Array.isArray(saved?.list)
        ? saved.list.filter((c) => /^[A-Z]{3}$/.test(c?.code) && typeof c.name === "string")
        : [];
    const age = Date.now() - saved?.savedAt;
    if (savedList.length && age >= 0 && age < LIST_TTL) {
        setCurrencies(savedList);
        return Promise.resolve();
    }

    listState = "loading";
    listError = "";
    render();

    listRequest = apiGet("/currencies")
        .then(parseCurrencies)
        .then((list) => {
            writeStore(STORE_LIST, { savedAt: Date.now(), list });
            setCurrencies(list);
        })
        .catch((err) => {
            // An older saved list still works: currency names rarely change
            if (savedList.length) return setCurrencies(savedList);
            listState = "error";
            listError = describeError(err);
        })
        .finally(() => {
            listRequest = null;
            render();
        });
    return listRequest;
}

function setCurrencies(list) {
    currencies = list;
    names      = new Map(list.map((c) => [c.code, c.name]));
    listState  = "ready";
    listError  = "";

    // A selected code the API doesn't list can't be converted: switch to a supported one
    const supported = (code, other) => (names.has(code) ? code : POPULAR.find((c) => names.has(c) && c !== other) ?? list[0].code);
    const from = supported(fromCode, toCode);
    const to   = supported(toCode, from);
    if (from !== fromCode || to !== toCode) {
        fromCode = from;
        toCode   = to;
        loadRate();
    }
    render();
}

/* ── Exchange rate ── */
function parseRate(body, from, to) {
    const rate = typeof body?.rate === "number" ? body.rate : NaN;
    if (!Number.isFinite(rate) || rate <= 0) {
        throw new ApiError("empty", 0, `No exchange rate was returned for ${from} → ${to}.`);
    }
    if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) throw new ApiError("format");
    if ((body.base && body.base !== from) || (body.quote && body.quote !== to)) throw new ApiError("format");
    return { rate, date: body.date };
}

function cancelRequest() {
    inFlight?.ctrl.abort();
    inFlight = null;
}

/**
 * Shows the rate for the selected pair.
 * Reuses a rate fetched in the last 10 minutes unless `force` (Refresh) is set.
 * Only the newest pair's request may update the screen: older ones are aborted.
 */
async function loadRate({ force = false } = {}) {
    const from = fromCode, to = toCode, key = pairKey();
    if (inFlight?.key === key) return;   // this pair is already loading: no duplicate request
    cancelRequest();

    const saved = rates.get(key);
    const age   = saved ? Date.now() - saved.fetchedAt : Infinity;
    if (!force && age >= 0 && age < RATE_TTL) {
        shown     = { key, ...saved, saved: false };
        rateError = "";
        render();
        return;
    }

    const ctrl = new AbortController();
    inFlight  = { key, ctrl };
    rateError = "";
    render();

    try {
        // "no-cache" asks the server again instead of reusing the browser's HTTP cache
        const body  = await apiGet(`/rate/${from}/${to}`, { signal: ctrl.signal, cache: "no-cache" });
        const entry = { ...parseRate(body, from, to), fetchedAt: Date.now() };
        saveRate(key, entry);
        if (ctrl.signal.aborted) return;
        shown = { key, ...entry, saved: false };
    } catch (err) {
        if (ctrl.signal.aborted) return;   // the user picked another pair meanwhile
        rateError = describeError(err, from, to);
        shown     = saved ? { key, ...saved, saved: true } : null;
    } finally {
        if (inFlight?.ctrl === ctrl) inFlight = null;
    }
    render();
}

/** Refresh Rates and Retry: re-fetch the rate, and the currency list if it failed. */
function refreshAll() {
    if (listState === "error") loadCurrencies();
    loadRate({ force: true });
}

function changePair() {
    render();
    loadRate();
}

/* ── Amount ── */
function readAmount() {
    const text = amountInput.value.trim();
    if (text === "")          return { error: "Enter an amount to convert.", empty: true };
    if (text.startsWith("-")) return { error: "Enter a positive amount." };
    // Allow thousands separators only in their proper places: 1,500.75
    const plain = /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(text) ? text.replace(/,/g, "") : text;
    if (!/^(\d+\.?\d*|\.\d+)$/.test(plain)) return { error: "Enter a valid number, like 1500 or 99.95." };
    const value = Number(plain);
    if (value === 0)          return { error: "Enter an amount greater than 0." };
    if (value > MAX_AMOUNT)   return { error: "Enter an amount up to 1,000,000,000,000,000." };
    return { value };
}

/** Adds the conversion on screen to History (on Enter, or when leaving the amount box). */
function logConversion() {
    const amount = readAmount();
    if (amount.error || shown?.key !== pairKey()) return;
    const expression = `${numberFmt.format(amount.value)} ${fromCode}`;
    const result     = `${formatMoney(amount.value * shown.rate, toCode)} ${toCode}`;
    if (history[0]?.expression === expression && history[0]?.result === result) return;
    addToHistory(expression, result);
}

/* ── Searchable currency picker ── */
const pickers = [];

function createPicker(field, onPick) {
    const trigger = field.querySelector(".cc-trigger");
    const codeEl  = field.querySelector(".cc-code");
    const nameEl  = field.querySelector(".cc-name");
    const popup   = field.querySelector(".cc-popup");
    const search  = field.querySelector(".cc-search");
    const listbox = field.querySelector(".cc-options");
    const label   = field.querySelector(".cc-label").textContent;
    let options = [];   // listed options: { code, el }
    let active  = -1;
    let value   = "";

    function update(code, state) {
        value = code;
        codeEl.textContent = code;
        nameEl.textContent = names.get(code) ?? (state === "loading" ? "Loading…" : "");
        trigger.disabled = state !== "ready";
        trigger.setAttribute("aria-label", `${label} currency: ${describeCurrency(code)}`);
        if (trigger.disabled) close();
    }

    function open() {
        if (trigger.disabled) return;
        pickers.forEach((p) => p.close());
        popup.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        search.value = "";
        renderOptions();
        search.focus();
    }

    function close(returnFocus = false) {
        if (popup.hidden) return;
        popup.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        search.removeAttribute("aria-activedescendant");
        if (returnFocus) trigger.focus();
    }

    function addHeading(text) {
        const li = document.createElement("li");
        li.className = "cc-group";
        li.setAttribute("role", "presentation");
        li.textContent = text;
        listbox.append(li);
    }

    function addOption(c) {
        const li = document.createElement("li");
        li.id = `${listbox.id}-${options.length}`;
        li.className = "cc-option";
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(c.code === value));
        li.dataset.code = c.code;

        const code = document.createElement("span");
        code.className = "cc-opt-code";
        code.textContent = c.code;
        const name = document.createElement("span");
        name.className = "cc-opt-name";
        name.textContent = c.name;

        li.append(code, name);
        listbox.append(li);
        options.push({ code: c.code, el: li });
    }

    /** Best matches first: exact code, code prefix, name prefix, word prefix, anywhere. */
    function matches(q) {
        const scored = [];
        for (const c of currencies) {
            const code = c.code.toLowerCase(), name = c.name.toLowerCase();
            const score = code === q ? 0
                : code.startsWith(q) ? 1
                : name.startsWith(q) ? 2
                : name.split(/[\s()'-]+/).some((w) => w.startsWith(q)) ? 3
                : name.includes(q) ? 4 : -1;
            if (score >= 0) scored.push([score, c]);
        }
        return scored.sort((a, b) => a[0] - b[0]).map(([, c]) => c);
    }

    function renderOptions() {
        const q = search.value.trim().toLowerCase();
        listbox.textContent = "";
        options = [];
        active  = -1;

        if (q) {
            matches(q).forEach(addOption);
        } else {
            const popular = POPULAR.filter((code) => names.has(code)).map((code) => ({ code, name: names.get(code) }));
            if (popular.length) {
                addHeading("Popular");
                popular.forEach(addOption);
            }
            addHeading("All currencies");
            currencies.forEach(addOption);
        }

        if (!options.length) {
            const li = document.createElement("li");
            li.className = "cc-empty";
            li.setAttribute("role", "presentation");
            li.textContent = `No currency matches “${search.value.trim()}”`;
            listbox.append(li);
        }
        listbox.scrollTop = 0;
        setActive(q ? 0 : Math.max(0, options.findIndex((o) => o.code === value)));
    }

    function setActive(i, scroll = true) {
        options[active]?.el.classList.remove("is-active");
        active = options.length ? Math.max(0, Math.min(i, options.length - 1)) : -1;
        const opt = options[active];
        if (!opt) {
            search.removeAttribute("aria-activedescendant");
            return;
        }
        opt.el.classList.add("is-active");
        search.setAttribute("aria-activedescendant", opt.el.id);
        if (!scroll) return;
        // Scroll inside the list only, so the page itself doesn't jump
        const top = opt.el.offsetTop, bottom = top + opt.el.offsetHeight;
        if (top < listbox.scrollTop) listbox.scrollTop = top - 28;
        else if (bottom > listbox.scrollTop + listbox.clientHeight) listbox.scrollTop = bottom - listbox.clientHeight;
    }

    function pick(code) {
        close(true);
        if (code !== value) onPick(code);
    }

    trigger.addEventListener("click", () => (popup.hidden ? open() : close()));
    // The list opens over the card, so it has its own close button (Esc works too)
    field.querySelector(".cc-close")?.addEventListener("click", () => close(true));
    trigger.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            open();
        }
    });

    search.addEventListener("input", renderOptions);
    search.addEventListener("keydown", (e) => {
        const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
        if (step) {
            e.preventDefault();
            setActive(active + step);
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (options[active]) pick(options[active].code);
        } else if (e.key === "Escape") {
            e.preventDefault();
            close(true);
        } else if (e.key === "Tab") {
            close();
        }
    });

    // Keep focus in the search box while clicking or scrolling the list
    popup.addEventListener("mousedown", (e) => {
        if (e.target !== search) e.preventDefault();
    });
    listbox.addEventListener("click", (e) => {
        const li = e.target.closest(".cc-option");
        if (li) pick(li.dataset.code);
    });
    listbox.addEventListener("mousemove", (e) => {
        const i = options.findIndex((o) => o.el === e.target.closest(".cc-option"));
        if (i >= 0 && i !== active) setActive(i, false);
    });

    // Close when clicking or tabbing anywhere else
    document.addEventListener("click", (e) => {
        if (!field.contains(e.target)) close();
    });
    field.addEventListener("focusout", (e) => {
        if (!field.contains(e.relatedTarget)) close();
    });

    const picker = { update, close };
    pickers.push(picker);
    return picker;
}

const fromPicker = createPicker($("#fromField"), (code) => { fromCode = code; changePair(); });
const toPicker   = createPicker($("#toField"),   (code) => { toCode = code; changePair(); });

/* ── Render ── */
function setResult(text, pending) {
    resultEl.textContent = text;
    resultEl.classList.toggle("is-pending", pending);
    const len = text.length;
    resultEl.dataset.size = len > 18 ? "s" : len > 13 ? "m" : len > 10 ? "l" : "xl";
}

function renderStatus(rate, loading) {
    let kind = "", text = "";
    if (loading) {
        kind = "loading";
        text = rate ? "Refreshing the rate…" : "Getting the latest rate…";
    } else if (rateError && rate) {
        kind = "warning";
        text = `${rateError} Showing a saved rate from ${formatRateDate(rate.date)}. It may be outdated.`;
    } else if (rateError) {
        kind = "error";
        text = rateError;
    } else if (listState === "error") {
        kind = "error";
        text = `Couldn't load the currency list. ${listError}`;
    } else if (listState === "loading") {
        kind = "loading";
        text = "Loading currencies…";
    }
    statusEl.hidden        = !kind;
    statusEl.className     = kind ? `cc-status is-${kind}` : "cc-status";
    statusText.textContent = text;
    retryBtn.hidden        = kind !== "error" && kind !== "warning";
}

function render() {
    const key     = pairKey();
    const rate    = shown?.key === key ? shown : null;
    const loading = inFlight?.key === key;
    const amount  = readAmount();

    // Amount message: a hint when empty, an error when invalid
    const invalid = Boolean(amount.error) && !amount.empty;
    amountMsg.textContent = amount.error ?? "";
    amountMsg.classList.toggle("is-error", invalid);
    amountInput.setAttribute("aria-invalid", String(invalid));

    $("#amountUnit").textContent = fromCode;

    // Converted amount
    if (amount.error) {
        operationEl.textContent = "";
        setResult("—", true);
    } else {
        operationEl.textContent = `${numberFmt.format(amount.value)} ${fromCode} =`;
        if (rate) setResult(`${formatMoney(amount.value * rate.rate, toCode)} ${toCode}`, loading);
        else      setResult(loading ? "…" : "—", true);
    }

    // Exchange rate details
    $("#rateText").textContent    = rate ? `1 ${fromCode} = ${numberFmt.format(rate.rate)} ${toCode}` : "—";
    $("#fromText").textContent    = describeCurrency(fromCode);
    $("#toText").textContent      = describeCurrency(toCode);
    $("#dateText").textContent    = rate ? formatRateDate(rate.date) + (rate.saved ? " (saved)" : "") : "—";
    $("#fetchedText").textContent = rate ? formatFetched(rate.fetchedAt) : "—";
    $("#ccInfo").classList.toggle("is-saved", Boolean(rate?.saved));

    // While the first rate for this pair loads, its places show a skeleton
    const skeleton = loading && !rate;
    resultEl.classList.toggle("is-loading", skeleton && !amount.error);
    $("#ccInfo").classList.toggle("is-loading", skeleton);

    fromPicker.update(fromCode, listState);
    toPicker.update(toCode, listState);

    renderStatus(rate, loading);

    refreshBtn.disabled = loading;
    refreshBtn.setAttribute("aria-busy", String(loading));
    refreshBtn.querySelector(".cc-refresh-label").textContent = loading ? "Refreshing…" : "Refresh Rates";
}

/* ── Events ── */
amountInput.addEventListener("input", render);
amountInput.addEventListener("change", logConversion);
amountInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") logConversion();
});

$("#swapBtn").addEventListener("click", () => {
    [fromCode, toCode] = [toCode, fromCode];
    changePair();
});

refreshBtn.addEventListener("click", refreshAll);
retryBtn.addEventListener("click", refreshAll);

// Back online after a failure: try again on its own
window.addEventListener("online", () => {
    if (rateError || listState === "error") refreshAll();
});

/* ── Start ── */
render();
loadCurrencies();
loadRate();
