/* =============================================
   menu.js — App shell: side menu and the drawer behaviour
   shared with History (history.js registers itself here)
   and the converters' Details sheet.

   Below 1024px the side menu is a drawer; from 1024px it is
   always shown. Details is always a sheet or dialog. A drawer
   that is open:
     · moves focus inside and keeps Tab there,
     · closes with Esc, the scrim or its close button,
     · gives focus back to the button that opened it,
     · locks page scroll and makes the rest of the page inert.
   A closed drawer is inert, so its links take no Tab stops.
   ============================================= */

const AppShell = (() => {
    const media = {
        desktop: window.matchMedia("(min-width: 1024px)"),   // persistent sidebar
        wide:    window.matchMedia("(min-width: 1280px)"),   // docked History
    };

    const root  = document.documentElement;
    const main  = document.querySelector(".main");
    const scrim = document.getElementById("scrim");

    const FOCUSABLE = [
        "a[href]", "button:not([disabled])", "input:not([disabled])", "select:not([disabled])",
        "textarea:not([disabled])", '[tabindex]:not([tabindex="-1"])',
    ].join(", ");

    /**
     * Registered panels, by name. Each one:
     *   panel   - the drawer element
     *   button  - the button that toggles it (gets aria-expanded)
     *   modal() - true when it opens as a drawer over the page right now
     *   docked()/setDocked(open) - optional: open state when it is not a drawer
     *   initialFocus() - optional: element to focus on open
     */
    const panels = {};
    let current = null;   // name of the open drawer
    let opener  = null;   // element to give focus back to

    const isModal = (name) => panels[name].modal();
    const isOpen  = (name) => current === name || (!isModal(name) && (panels[name].docked?.() ?? true));

    /** Visible-on-screen focusable elements inside a panel. */
    function focusables(panel) {
        return [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    }

    /** Applies inert, aria-expanded, the scrim and the scroll lock from the current state. */
    function sync() {
        for (const [name, p] of Object.entries(panels)) {
            const shown = current === name || (!isModal(name) && (p.docked?.() ?? true));
            p.panel.inert = !shown || (current !== null && current !== name);
            p.panel.classList.toggle("is-open", current === name);
            p.button?.setAttribute("aria-expanded", String(isOpen(name) && (current === name || p.docked !== undefined)));
        }
        if (main) main.inert = current !== null;
        scrim?.classList.toggle("is-visible", current !== null);
        root.classList.toggle("is-scroll-locked", current !== null);
    }

    function register(name, config) {
        panels[name] = config;
        sync();
    }

    function open(name, from) {
        const p = panels[name];
        if (!isModal(name)) {
            p.setDocked?.(true);
            sync();
            return;
        }
        if (current && current !== name) close(current, { returnFocus: false });
        current = name;
        opener  = from ?? p.button ?? document.activeElement;
        sync();
        const target = p.initialFocus?.() ?? focusables(p.panel)[0] ?? p.panel;
        target.focus();
    }

    function close(name, { returnFocus = true } = {}) {
        const p = panels[name];
        if (current !== name) {
            // Not a drawer right now: hide a docked panel instead
            if (!isModal(name) && p.setDocked) {
                const hadFocus = p.panel.contains(document.activeElement);
                p.setDocked(false);
                sync();
                if (returnFocus && hadFocus) p.button?.focus();
            }
            return;
        }
        current = null;
        sync();
        if (returnFocus) (opener ?? p.button)?.focus();
        opener = null;
    }

    function toggle(name, from) {
        if (isOpen(name) && (current === name || panels[name].docked)) close(name);
        else open(name, from);
    }

    /** Keeps Tab and Shift+Tab inside the open drawer. */
    function trapTab(e) {
        const items = focusables(panels[current].panel);
        if (!items.length) {
            e.preventDefault();
            return;
        }
        const first = items[0];
        const last  = items[items.length - 1];
        const inside = panels[current].panel.contains(document.activeElement);
        if (e.shiftKey && (!inside || document.activeElement === first)) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
            e.preventDefault();
            first.focus();
        }
    }

    // Registered before the page scripts, so Esc closes a drawer first and goes no further
    document.addEventListener("keydown", (e) => {
        if (!current) return;
        if (e.key === "Escape" && !e.defaultPrevented) {
            e.preventDefault();
            e.stopImmediatePropagation();
            close(current);
        } else if (e.key === "Tab") {
            trapTab(e);
        }
    });

    scrim?.addEventListener("click", () => current && close(current));

    // Crossing a breakpoint: a drawer that is no longer a drawer just closes
    function onBreakpoint() {
        if (current && !isModal(current)) {
            current = null;
            opener = null;
        }
        sync();
    }
    media.desktop.addEventListener("change", onBreakpoint);
    media.wide.addEventListener("change", onBreakpoint);

    /**
     * Should a page's keyboard shortcuts act on this keydown?
     * No when a drawer is open, when typing in a field, when focus is in the
     * sidebar or History, when a focused button or link uses the key itself
     * (Enter, Space), or with Ctrl, Alt or Meta held.
     */
    function acceptsKey(e) {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || current) return false;
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return true;
        if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return false;
        if (target.closest(".sidebar, .history-panel, .details-panel")) return false;
        if ((e.key === "Enter" || e.key === " ") && target.closest('button, a[href], [role="button"]')) return false;
        return true;
    }

    return { media, register, open, close, toggle, isOpen, acceptsKey, isDrawerOpen: () => current !== null };
})();

/* ── Side menu ── */
AppShell.register("menu", {
    panel:  document.getElementById("menu"),
    button: document.getElementById("menuBtn"),
    modal:  () => !AppShell.media.desktop.matches,
    initialFocus: () => document.querySelector('#menu [aria-current="page"]'),
});

document.getElementById("menuClose")?.addEventListener("click", () => AppShell.close("menu"));

/**
 * Opens or closes the side menu (below 1024px).
 * Called by the menu button's onclick in HTML.
 */
function toggleMenu() {
    AppShell.toggle("menu", document.getElementById("menuBtn"));
}

/* ── Details (converters): every unit, notes and sources, in a sheet or dialog ── */
(() => {
    const panel  = document.getElementById("detailsPanel");
    const button = document.getElementById("detailsBtn");
    if (!panel) return;
    AppShell.register("details", {
        panel,
        button,
        modal: () => true,
        initialFocus: () => document.getElementById("detailsClose"),
    });
    button?.addEventListener("click", () => AppShell.toggle("details", button));
    document.getElementById("detailsClose")?.addEventListener("click", () => AppShell.close("details"));
})();
