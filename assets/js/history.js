/* =============================================
   history.js — History panel: entries, copy, open and close
   Below 1280px History is a drawer (a bottom sheet on phones);
   from 1280px it docks as a right-hand column that the History
   button shows or hides. The drawer behaviour itself lives in
   menu.js (AppShell).
   ============================================= */

const historyPanel = document.getElementById("historyPanel");
const historyList  = document.getElementById("historyList");

/** In-memory history array — most recent first. Page scripts read history[0]. */
let history = [];

const historyUi = (() => {
    const STORE_KEY = "calculator.history.panel";   // docked panel: "open" | "closed"
    const root      = document.documentElement;
    const button    = document.getElementById("historyBtn");
    const emptyEl   = document.getElementById("historyEmpty");
    const clearBtn  = document.getElementById("clearHistoryBtn");
    const statusEl  = document.getElementById("historyStatus");
    const copyTimers = new Map();

    AppShell.register("history", {
        panel:  historyPanel,
        button,
        modal:  () => !AppShell.media.wide.matches,
        docked: () => root.dataset.history !== "closed",
        setDocked(open) {
            root.dataset.history = open ? "open" : "closed";
            try { localStorage.setItem(STORE_KEY, root.dataset.history); } catch { /* best-effort */ }
        },
        initialFocus: () => document.getElementById("historyClose"),
    });

    document.getElementById("historyClose").addEventListener("click", () => AppShell.close("history"));

    /** Announces a short message to screen readers. */
    function announce(text) {
        statusEl.textContent = "";
        requestAnimationFrame(() => { statusEl.textContent = text; });
    }

    /** Copies text, with a fallback for browsers without the async clipboard. */
    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch { /* fall through */ }
        const active = document.activeElement;
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.className = "sr-only";
        document.body.append(area);
        area.select();
        let ok = false;
        try { ok = document.execCommand("copy"); } catch { ok = false; }
        area.remove();
        active?.focus?.();
        return ok;
    }

    function entry(item) {
        const li  = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "history-entry";
        btn.dataset.result = String(item.result);
        btn.setAttribute("aria-describedby", "historyHint");

        const expr = document.createElement("span");
        expr.className = "history-expr";
        expr.textContent = item.expression;

        const sep = document.createElement("span");
        sep.className = "sr-only";
        sep.textContent = ", result ";

        const result = document.createElement("span");
        result.className = "history-result";
        result.textContent = item.result;

        const badge = document.createElement("span");
        badge.className = "history-copied";
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = "Copied";

        btn.append(expr, sep, result, badge);
        li.append(btn);
        return li;
    }

    function render() {
        historyList.replaceChildren(...history.map(entry));
        const empty = history.length === 0;
        historyList.hidden = empty;
        emptyEl.hidden = !empty;
        clearBtn.disabled = empty;
    }

    // Select an entry (click, Enter or Space) to copy its result
    historyList.addEventListener("click", async (e) => {
        const btn = e.target.closest(".history-entry");
        if (!btn) return;
        const ok = await copyText(btn.dataset.result);
        const badge = btn.querySelector(".history-copied");
        badge.textContent = ok ? "Copied" : "Couldn't copy";
        btn.classList.toggle("is-failed", !ok);
        btn.classList.add("is-copied");
        announce(ok ? `Copied ${btn.dataset.result}` : "Couldn't copy the result");
        clearTimeout(copyTimers.get(btn));
        copyTimers.set(btn, setTimeout(() => btn.classList.remove("is-copied", "is-failed"), 1600));
    });

    clearBtn.addEventListener("click", () => {
        history = [];
        render();
        announce("History cleared");
        historyPanel.focus();
    });

    render();
    return { render };
})();

/**
 * Opens or closes History.
 * Called by the History button's onclick in HTML.
 */
function toggleHistory() {
    AppShell.toggle("history", document.getElementById("historyBtn"));
}

/**
 * Adds an entry to history and re-renders the list.
 * @param {string} expression - The full expression string (e.g. "3 + 5")
 * @param {number|string} result - The computed result
 */
function addToHistory(expression, result) {
    history.unshift({ expression, result });
    renderHistory();
}

/**
 * Renders the current history array into the list (textContent only, never innerHTML).
 */
function renderHistory() {
    historyUi.render();
}
