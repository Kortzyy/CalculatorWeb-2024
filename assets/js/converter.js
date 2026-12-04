/* =============================================
   converter.js — Unit Converter Logic
   Shared by the Speed and Time pages. Each page's
   own script (speed.js, time.js) lists its units and
   calls startConverter(). Every unit has its size in
   one base unit (m/s for speed, seconds for time), so
   any pair converts as: value × from.size ÷ to.size.
   ============================================= */

/* ── Settings ── */
const MAX_VALUE = 1e15;          // largest value accepted
const LOCALE    = "en-US";

/* ── Formatting ── */
const largeFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 6 });       // 1 and up
const smallFmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 7 });    // below 1
const inputFmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 15 });   // what was typed
const SUPERSCRIPT = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };

/** 1234.5 → "1,234.5"; 0.0000123 → "0.0000123"; 3.2e-11 → "3.168809 × 10⁻¹¹". */
function formatNumber(value) {
    value = Number(value.toPrecision(12));     // drop floating-point noise, e.g. 1.6093440000000001
    const abs = Math.abs(value);
    if (abs !== 0 && (abs < 1e-6 || abs >= MAX_VALUE)) {
        const [mantissa, exponent] = value.toExponential(6).split("e");
        const power = String(Number(exponent)).replace(/[-\d]/g, (c) => SUPERSCRIPT[c]);
        return `${Number(mantissa)} × 10${power}`;
    }
    return (abs >= 1 ? largeFmt : smallFmt).format(value);
}

/**
 * Starts the converter on the page.
 * @param {object}  config
 * @param {object}  config.units   - id → { symbol, name, size, prefix? } (size in the base unit;
 *                                   prefix: true writes the symbol first, as in "Mach 2")
 * @param {string}  config.from    - unit selected in From when the page opens
 * @param {string}  config.to      - unit selected in To when the page opens
 * @param {string}  config.noun    - what is converted, for messages ("speed", "duration")
 * @param {string}  config.example - example numbers for the error message ("100 or 62.5")
 */
function startConverter({ units, from, to, noun, example }) {
    const $ = (sel) => document.querySelector(sel);
    const resultEl    = $("#result");
    const operationEl = $("#operation");
    const valueInput  = $("#valueInput");
    const valueMsg    = $("#valueMsg");
    const fromSelect  = $("#fromUnit");
    const toSelect    = $("#toUnit");
    const table       = $("#unitTable");

    let fromUnit = from;
    let toUnit   = to;

    /** 100 km/h → "100 km/h"; Mach goes first: "Mach 2". The no-break space keeps them together. */
    function withUnit(text, id) {
        const unit = units[id];
        return unit.prefix ? `${unit.symbol} ${text}` : `${text} ${unit.symbol}`;
    }

    const convert = (value, a, b) => (a === b ? value : value * units[a].size / units[b].size);

    /* ── Build the pickers and the every-unit list ── */
    for (const select of [fromSelect, toSelect]) {
        for (const [id, unit] of Object.entries(units)) {
            select.add(new Option(`${unit.symbol} · ${unit.name}`, id));
        }
    }
    for (const [id, unit] of Object.entries(units)) {
        const row = document.createElement("div");
        row.dataset.unit = id;
        row.innerHTML = `<dt>${unit.name} <span class="uc-tag"></span></dt><dd>—</dd>`;
        table.append(row);
    }

    /* ── Value input ── */
    function readValue() {
        const text = valueInput.value.trim();
        if (text === "")             return { hint: `Enter a ${noun} to convert.` };
        if (/^[-+]?\.?$/.test(text)) return { hint: "Finish typing the number." };
        if (/^[-−–]/.test(text))     return { error: `Enter a ${noun} of 0 or more.` };
        // Allow thousands separators only in their proper places: 1,250.5
        const plain = /^\+?\d{1,3}(,\d{3})+(\.\d*)?$/.test(text) ? text.replace(/,/g, "") : text;
        if (!/^\+?(\d+\.?\d*|\.\d+)$/.test(plain)) return { error: `Enter a valid number, like ${example}.` };
        const value = Number(plain);
        if (value > MAX_VALUE) return { error: `Enter a ${noun} up to ${largeFmt.format(MAX_VALUE)}.` };
        return { value };
    }

    /** "km/h = mph × 1.609344", or "÷" when the factor is below 1: "m/s = km/h ÷ 3.6". */
    function formulaText() {
        if (fromUnit === toUnit) return "Same unit, no conversion";
        const ratio = units[fromUnit].size / units[toUnit].size;
        const a = units[fromUnit].symbol;
        const b = units[toUnit].symbol;
        return ratio >= 1 ? `${b} = ${a} × ${formatNumber(ratio)}` : `${b} = ${a} ÷ ${formatNumber(1 / ratio)}`;
    }

    /** Adds the conversion on screen to History (on Enter, or when leaving the value box). */
    function logConversion() {
        const read = readValue();
        if (read.value === undefined) return;
        const expression = withUnit(inputFmt.format(read.value), fromUnit);
        const result     = withUnit(formatNumber(convert(read.value, fromUnit, toUnit)), toUnit);
        if (history[0]?.expression === expression && history[0]?.result === result) return;
        addToHistory(expression, result);
    }

    /* ── Render ── */
    function setResult(text, pending) {
        resultEl.textContent = text;
        resultEl.classList.toggle("is-pending", pending);
        const len = text.length;
        resultEl.style.fontSize = len > 22 ? "1.2rem" : len > 16 ? "1.5rem" : len > 12 ? "1.8rem" : "2.2rem";
    }

    /** The visible box over each picker: symbol in bold, full name below. */
    function showPicked(select, id) {
        select.value = id;
        const box = select.nextElementSibling;
        box.querySelector(".uc-symbol").textContent = units[id].symbol;
        box.querySelector(".uc-name").textContent = units[id].name;
    }

    function render() {
        const read  = readValue();
        const valid = read.value !== undefined;

        // Message under the box: a hint while empty or half-typed, an error when invalid
        valueMsg.textContent = read.error ?? read.hint ?? "";
        valueMsg.classList.toggle("is-error", Boolean(read.error));
        valueInput.setAttribute("aria-invalid", String(Boolean(read.error)));

        showPicked(fromSelect, fromUnit);
        showPicked(toSelect, toUnit);

        if (valid) {
            operationEl.textContent = `${withUnit(inputFmt.format(read.value), fromUnit)} =`;
            setResult(withUnit(formatNumber(convert(read.value, fromUnit, toUnit)), toUnit), false);
        } else {
            operationEl.textContent = "";
            setResult("—", true);
        }

        // Formula + the same value in every unit
        $("#formulaText").textContent = formulaText();
        table.querySelectorAll("[data-unit]").forEach((row) => {
            const id  = row.dataset.unit;
            const tag = id === fromUnit && id === toUnit ? "From · To" : id === fromUnit ? "From" : id === toUnit ? "To" : "";
            row.querySelector(".uc-tag").textContent = tag;
            row.querySelector("dd").textContent = valid ? withUnit(formatNumber(convert(read.value, fromUnit, id)), id) : "—";
            row.classList.toggle("is-target", id === toUnit);
        });
    }

    /* ── Events ── */
    valueInput.addEventListener("input", render);
    valueInput.addEventListener("change", logConversion);
    valueInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") logConversion();
    });

    fromSelect.addEventListener("change", () => {
        fromUnit = fromSelect.value;
        render();
    });
    toSelect.addEventListener("change", () => {
        toUnit = toSelect.value;
        render();
    });

    $("#swapBtn").addEventListener("click", () => {
        [fromUnit, toUnit] = [toUnit, fromUnit];
        render();
    });

    /* Small screens: history is an overlay, so close it when tapping outside */
    document.addEventListener("click", (e) => {
        if (!matchMedia("(max-width: 1100px)").matches) return;
        if (!historyPanel.contains(e.target) && !e.target.closest(".history-toggle")) {
            historyPanel.classList.remove("active");
        }
    });

    render();
}
