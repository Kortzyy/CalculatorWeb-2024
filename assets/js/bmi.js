/* =============================================
   bmi.js — BMI Calculator Logic
   BMI = weight (kg) ÷ height (m)². US heights and
   weights are turned into metres and kilograms
   first, so both unit systems share one formula.
   Categories: WHO, for adults aged 20 and older.
   ============================================= */

/* ── Settings ── */
const LOCALE      = "en-US";
const KG_PER_LB   = 0.45359237;
const CM_PER_IN   = 2.54;
const SCALE_MIN   = 15;            // BMI at the left end of the scale bar
const SCALE_MAX   = 40;            // BMI at the right end
const HEALTHY_MIN = 18.5;          // healthy BMI range, used for the healthy weight range
const HEALTHY_MAX = 24.9;

/** Each unit system: its height and weight units and the values it accepts. */
const SYSTEMS = {
    metric: {
        formula: "BMI = kg ÷ m²",
        weightUnit: "kg",
        height: { min: 50, max: 280, error: "Enter a height between 50 and 280 cm." },   // cm
        weight: { min: 2,  max: 650, error: "Enter a weight between 2 and 650 kg." },    // kg
    },
    us: {
        formula: "BMI = 703 × lb ÷ in²",
        weightUnit: "lb",
        height: { min: 20, max: 110,  error: "Enter a height between 1 ft 8 in and 9 ft 2 in." },  // inches
        weight: { min: 5,  max: 1400, error: "Enter a weight between 5 and 1,400 lb." },          // lb
    },
};

/** WHO adult categories; each one starts at the previous one's limit. */
const CATEGORIES = [
    { id: "under",   name: "Underweight",    below: 18.5 },
    { id: "healthy", name: "Healthy weight", below: 25 },
    { id: "over",    name: "Overweight",     below: 30 },
    { id: "obese",   name: "Obesity",        below: Infinity },
];

const $ = (sel) => document.querySelector(sel);
const resultEl    = $("#result");
const operationEl = $("#operation");
const categoryEl  = $("#category");
const heightMsg   = $("#heightMsg");
const weightMsg   = $("#weightMsg");
const marker      = $("#marker");
const inputs = {
    cm: $("#heightCm"),
    ft: $("#heightFt"),
    in: $("#heightIn"),
    weight: $("#weight"),
};

/* ── State ── */
let system = $('input[name="units"]:checked').value;   // "metric" | "us"
let edited = false;          // typed into since the last unit switch?
const typed = {};            // what each system's boxes held when the user switched away from it

/* ── Formatting ── */
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt4 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 });
const bmiFmt = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const round1 = (value) => Math.round(value * 10) / 10;

/* ── Reading the boxes ── */
/** "65.5" → { value: 65.5 }; "" → { empty: true }; anything else → a hint or an error. */
function readNumber(input) {
    const text = input.value.trim();
    if (text === "")           return { empty: true };
    if (text === ".")          return { hint: "Finish typing the number." };
    if (/^[-−–]/.test(text))   return { error: "Enter a positive number." };
    if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return { error: "Enter a number, like 170 or 65.5." };
    return { value: Number(text) };
}

/** Height in cm, plus how to show it; or why it can't be read. `bad` lists the boxes to flag. */
function readHeight() {
    const limits = SYSTEMS[system].height;

    if (system === "metric") {
        const cm = readNumber(inputs.cm);
        if (cm.value === undefined) return { ...cm, bad: [inputs.cm] };
        if (cm.value < limits.min || cm.value > limits.max) return { error: limits.error, bad: [inputs.cm] };
        return { cm: cm.value, text: `${fmt4.format(cm.value)} cm` };
    }

    const ft = readNumber(inputs.ft);
    const inch = readNumber(inputs.in);
    if (ft.empty && inch.empty) return { empty: true, bad: [inputs.ft, inputs.in] };
    if (ft.error || ft.hint)     return { ...ft, bad: [inputs.ft] };
    if (inch.error || inch.hint) return { ...inch, bad: [inputs.in] };

    const feet = ft.value ?? 0;
    const inches = inch.value ?? 0;
    if (feet > 0 && inches >= 12) return { error: "Inches should be less than 12.", bad: [inputs.in] };

    const total = feet * 12 + inches;
    if (total < limits.min || total > limits.max) return { error: limits.error, bad: [inputs.ft, inputs.in] };

    const text = feet === 0 ? `${fmt4.format(inches)} in` : `${fmt4.format(feet)} ft ${fmt4.format(inches)} in`;
    return { cm: total * CM_PER_IN, inches: total, text };
}

/** Weight in kg, plus how to show it; or why it can't be read. */
function readWeight() {
    const { weight: limits, weightUnit } = SYSTEMS[system];
    const w = readNumber(inputs.weight);
    if (w.value === undefined) return w;
    if (w.value < limits.min || w.value > limits.max) return { error: limits.error };
    return {
        kg: system === "metric" ? w.value : w.value * KG_PER_LB,
        amount: w.value,
        text: `${fmt4.format(w.value)} ${weightUnit}`,
    };
}

/* ── BMI ── */
/** BMI to one decimal, the precision the WHO categories are defined at. */
const computeBmi = (kg, cm) => round1(kg / (cm / 100) ** 2);

function categoryOf(bmi) {
    return CATEGORIES.find((c) => bmi < c.below);
}

/** "Obesity class II" for a BMI of 35 to 39.9, and so on (WHO obesity classes). */
function categoryName(cat, bmi) {
    if (cat.id !== "obese") return cat.name;
    return `${cat.name} class ${bmi < 35 ? "I" : bmi < 40 ? "II" : "III"}`;
}

/** The weights that give a healthy BMI at this height, in the current weight unit. */
function healthyRange(cm) {
    const m2 = (cm / 100) ** 2;
    const toUnit = (kg) => (system === "metric" ? kg : kg / KG_PER_LB);
    const low  = fmt1.format(toUnit(HEALTHY_MIN * m2));
    const high = fmt1.format(toUnit(HEALTHY_MAX * m2));
    return `${low} – ${high} ${SYSTEMS[system].weightUnit}`;
}

/** The sum behind the number, e.g. "65 kg ÷ (1.7 m)² =". */
function operationText(height, weight) {
    if (system === "metric") {
        return `${weight.text} ÷ (${fmt4.format(height.cm / 100)} m)² =`;
    }
    return `703 × ${weight.text} ÷ (${fmt4.format(height.inches)} in)² =`;
}

/* ── Render ── */
function showMessage(msgEl, read, boxes) {
    msgEl.textContent = read.error ?? read.hint ?? "";
    msgEl.classList.toggle("is-error", Boolean(read.error));
    for (const box of boxes) box.setAttribute("aria-invalid", "false");
    if (read.error) for (const box of read.bad ?? boxes) box.setAttribute("aria-invalid", "true");
}

function setResult(text, pending) {
    resultEl.textContent = text;
    resultEl.classList.toggle("is-pending", pending);
}

function render() {
    const height = readHeight();
    const weight = readWeight();
    const heightBoxes = system === "metric" ? [inputs.cm] : [inputs.ft, inputs.in];

    showMessage(heightMsg, height, heightBoxes);
    showMessage(weightMsg, weight, [inputs.weight]);

    $("#formulaText").textContent = SYSTEMS[system].formula;
    $("#rangeText").textContent = height.cm !== undefined ? healthyRange(height.cm) : "—";

    const valid = height.cm !== undefined && weight.kg !== undefined;
    const bmi = valid ? computeBmi(weight.kg, height.cm) : null;
    const cat = valid ? categoryOf(bmi) : null;

    if (valid) {
        operationEl.textContent = operationText(height, weight);
        setResult(bmiFmt.format(bmi), false);
        categoryEl.textContent = categoryName(cat, bmi);
        categoryEl.dataset.cat = cat.id;
    } else {
        operationEl.textContent = "";
        setResult("—", true);
        // Say what's still missing; typing errors are already shown under their box
        const missing = [height.empty && "height", weight.empty && "weight"].filter(Boolean);
        categoryEl.textContent = missing.length ? `Enter your ${missing.join(" and ")} to see your BMI.` : "";
        delete categoryEl.dataset.cat;
    }

    // Scale bar marker
    marker.hidden = !valid;
    if (valid) {
        const pos = (Math.min(Math.max(bmi, SCALE_MIN), SCALE_MAX) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);
        marker.style.left = `${pos * 100}%`;
    }

    // Category rows: highlight the one the BMI falls in
    document.querySelectorAll(".bm-info [data-cat]").forEach((row) => {
        const current = valid && row.dataset.cat === cat.id;
        row.classList.toggle("is-current", current);
        row.querySelector(".bm-tag").textContent = current ? "Your BMI" : "";
    });
}

/** Adds the BMI on screen to History (on Enter, or when leaving the height and weight boxes). */
function logBmi() {
    const height = readHeight();
    const weight = readWeight();
    if (height.cm === undefined || weight.kg === undefined) return;
    const bmi = computeBmi(weight.kg, height.cm);
    const expression = `${height.text}, ${weight.text}`;
    const result = `BMI ${bmiFmt.format(bmi)} (${categoryName(categoryOf(bmi), bmi)})`;
    if (history[0]?.expression === expression && history[0]?.result === result) return;
    addToHistory(expression, result);
}

/* ── Unit switch ── */
/**
 * Copies the height and weight into the other unit system, so nothing has to be typed again.
 * A box that can't be read is left empty in the other system.
 */
function switchSystem(next) {
    const height = readHeight();
    const weight = readWeight();
    typed[system] = { cm: inputs.cm.value, ft: inputs.ft.value, in: inputs.in.value, weight: inputs.weight.value };

    if (!edited && typed[next]) {
        // Switching straight back: restore exactly what was typed, without rounding twice
        ({ cm: inputs.cm.value, ft: inputs.ft.value, in: inputs.in.value, weight: inputs.weight.value } = typed[next]);
    } else if (next === "us") {
        if (height.cm !== undefined) {
            const totalIn = round1(height.cm / CM_PER_IN);
            const feet = Math.floor(totalIn / 12);
            inputs.ft.value = String(feet);
            inputs.in.value = String(round1(totalIn - feet * 12));
        } else {
            inputs.ft.value = inputs.in.value = "";
        }
        inputs.weight.value = weight.kg !== undefined ? String(round1(weight.kg / KG_PER_LB)) : "";
    } else {
        inputs.cm.value = height.cm !== undefined ? String(round1(height.cm)) : "";
        inputs.weight.value = weight.kg !== undefined ? String(round1(weight.kg)) : "";
    }

    system = next;
    edited = false;
    $("#metricHeight").hidden = system !== "metric";
    $("#usHeight").hidden = system !== "us";
    $("#weightUnit").textContent = SYSTEMS[system].weightUnit;
    inputs.weight.placeholder = system === "metric" ? "e.g. 65" : "e.g. 143";
    render();
}

/* ── Events ── */
const boxes = Object.values(inputs);
for (const input of boxes) {
    input.addEventListener("input", () => {
        edited = true;
        render();
    });
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") logBmi();
    });
    // Moving between height and weight is still typing: log only when focus leaves them all
    input.addEventListener("blur", (e) => {
        if (!boxes.includes(e.relatedTarget)) logBmi();
    });
}

$("#unitSystem").addEventListener("change", (e) => switchSystem(e.target.value));

/* Small screens: history is an overlay, so close it when tapping outside */
document.addEventListener("click", (e) => {
    if (!matchMedia("(max-width: 1100px)").matches) return;
    if (!historyPanel.contains(e.target) && !e.target.closest(".history-toggle")) {
        historyPanel.classList.remove("active");
    }
});

/* ── Start ── */
render();
