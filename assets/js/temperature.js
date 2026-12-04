/* =============================================
   temperature.js — Temperature Converter Logic
   Celsius, Fahrenheit and Kelvin. Every conversion
   goes through Celsius, so each unit only needs
   a formula to and from °C.
   ============================================= */

/* ── Settings ── */
const MAX_VALUE = 1e12;          // largest temperature accepted, in any unit
const DECIMALS  = 4;             // decimals shown in results
const LOCALE    = "en-US";

const UNITS = {
    C: { symbol: "°C", name: "Celsius",    zero: -273.15, toC: (v) => v,                fromC: (c) => c },
    F: { symbol: "°F", name: "Fahrenheit", zero: -459.67, toC: (v) => (v - 32) * 5 / 9, fromC: (c) => c * 9 / 5 + 32 },
    K: { symbol: "K",  name: "Kelvin",     zero: 0,       toC: (v) => v - 273.15,       fromC: (c) => c + 273.15 },
};

/** Shown under the result: the textbook formula for each pair. */
const FORMULAS = {
    "C>F": "°F = °C × 9/5 + 32",
    "F>C": "°C = (°F − 32) × 5/9",
    "C>K": "K = °C + 273.15",
    "K>C": "°C = K − 273.15",
    "F>K": "K = (°F − 32) × 5/9 + 273.15",
    "K>F": "°F = (K − 273.15) × 9/5 + 32",
};

const $ = (sel) => document.querySelector(sel);
const resultEl    = $("#result");
const operationEl = $("#operation");
const tempInput   = $("#tempInput");
const tempMsg     = $("#tempMsg");

/* ── State ── */
let fromUnit = $('input[name="fromUnit"]:checked').value;
let toUnit   = $('input[name="toUnit"]:checked').value;

/* ── Conversion ── */
/**
 * Converts a temperature from one unit to another.
 * The input is already checked to be at or above absolute zero, so a result
 * a hair below it is floating-point noise: clamp it to absolute zero.
 */
function convert(value, from, to) {
    if (from === to) return value;
    return Math.max(UNITS[to].fromC(UNITS[from].toC(value)), UNITS[to].zero);
}

/* ── Formatting ── */
const resultFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: DECIMALS });
const inputFmt  = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 10 });

/** 1234.5 → "1,234.5"; -40 → "−40"; a value that rounds to zero never shows as "−0". */
function formatNumber(value, fmt = resultFmt) {
    const text = fmt.format(value);
    return /^-0(\.0*)?$/.test(text) ? text.slice(1) : text.replace(/^-/, "−");
}

/** 25 → "25 °C", with a no-break space so the unit never wraps onto its own line. */
const withUnit = (value, unit, fmt) => `${formatNumber(value, fmt)}\u00a0${UNITS[unit].symbol}`;

/* ── Temperature input ── */
function readTemperature() {
    // Accept a typed or pasted minus sign (− or –) as well as "-"
    const text = tempInput.value.trim().replace(/^[−–]/, "-");
    if (text === "")               return { hint: "Enter a temperature to convert." };
    if (/^[-+]?\.?$/.test(text))   return { hint: "Finish typing the number." };
    // Allow thousands separators only in their proper places: -1,250.5
    const plain = /^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(text) ? text.replace(/,/g, "") : text;
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(plain)) return { error: "Enter a valid number, like 25, -40 or 98.6." };
    const value = Number(plain);
    const unit  = UNITS[fromUnit];
    if (value < unit.zero) {
        return { error: `That's below absolute zero (${withUnit(unit.zero, fromUnit)}), the lowest possible temperature.` };
    }
    if (value > MAX_VALUE) return { error: `Enter a temperature up to ${formatNumber(MAX_VALUE)}.` };
    return { value };
}

/** Adds the conversion on screen to History (on Enter, or when leaving the temperature box). */
function logConversion() {
    const temp = readTemperature();
    if (temp.value === undefined) return;
    const expression = withUnit(temp.value, fromUnit, inputFmt);
    const result     = withUnit(convert(temp.value, fromUnit, toUnit), toUnit);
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

function render() {
    const temp  = readTemperature();
    const valid = temp.value !== undefined;

    // Message under the box: a hint while empty or half-typed, an error when invalid
    tempMsg.textContent = temp.error ?? temp.hint ?? "";
    tempMsg.classList.toggle("is-error", Boolean(temp.error));
    tempInput.setAttribute("aria-invalid", String(Boolean(temp.error)));

    // Converted temperature
    if (valid) {
        operationEl.textContent = `${withUnit(temp.value, fromUnit, inputFmt)} =`;
        setResult(withUnit(convert(temp.value, fromUnit, toUnit), toUnit), false);
    } else {
        operationEl.textContent = "";
        setResult("—", true);
    }

    // Formula + the same temperature in every unit
    $("#formulaText").textContent = fromUnit === toUnit ? "Same unit, no conversion" : FORMULAS[`${fromUnit}>${toUnit}`];
    document.querySelectorAll(".tc-info [data-unit]").forEach((row) => {
        const unit = row.dataset.unit;
        const tag  = unit === fromUnit && unit === toUnit ? "From · To" : unit === fromUnit ? "From" : unit === toUnit ? "To" : "";
        row.querySelector(".tc-tag").textContent = tag;
        row.querySelector("dd").textContent = valid ? withUnit(convert(temp.value, fromUnit, unit), unit) : "—";
        row.classList.toggle("is-target", unit === toUnit);
    });
}

/* ── Events ── */
tempInput.addEventListener("input", render);
tempInput.addEventListener("change", logConversion);
tempInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") logConversion();
});

$("#fromUnits").addEventListener("change", (e) => {
    fromUnit = e.target.value;
    render();
});
$("#toUnits").addEventListener("change", (e) => {
    toUnit = e.target.value;
    render();
});

$("#swapBtn").addEventListener("click", () => {
    [fromUnit, toUnit] = [toUnit, fromUnit];
    $(`input[name="fromUnit"][value="${fromUnit}"]`).checked = true;
    $(`input[name="toUnit"][value="${toUnit}"]`).checked = true;
    render();
});

/* Small screens: history is an overlay, so close it when tapping outside */
document.addEventListener("click", (e) => {
    if (!matchMedia("(max-width: 1100px)").matches) return;
    if (!historyPanel.contains(e.target) && !e.target.closest(".history-toggle")) {
        historyPanel.classList.remove("active");
    }
});

/* ── Start ── */
render();
