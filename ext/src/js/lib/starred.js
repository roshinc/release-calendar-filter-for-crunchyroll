// enable usage of browser. namespace
import "webextension-polyfill/dist/browser-polyfill.min";
import { CRRS_JSON_VERSION } from "./constants";

/**
 * Shows the user has starred on the new release calendar.
 * The new calendar does not expose Crunchyroll watchlist state, so the
 * "Watchlist" filter uses these stars instead. Stored in storage.sync so
 * stars follow the user between browsers signed in to the same profile.
 */
const STORAGE_KEY = "starredSeries";

let starred = {}; // seriesId -> series title
let onChangeListener = null;

/** Loads starred shows from storage. */
export const loadStarred = () =>
    browser.storage.sync.get({[STORAGE_KEY]: {}}).then(items => {
        starred = items[STORAGE_KEY] || {};
        return starred;
    });

// Keep in sync with changes made from other tabs / devices
browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || !changes[STORAGE_KEY]) return;
    const next = changes[STORAGE_KEY].newValue || {};
    if (JSON.stringify(next) === JSON.stringify(starred)) return;
    starred = next;
    onChangeListener?.();
});

export const isStarred = (seriesId) => !!seriesId && Object.prototype.hasOwnProperty.call(starred, seriesId);

/** Called after a star is toggled so the filter can be re-applied. */
export const setStarredChangeListener = (listener) => {
    onChangeListener = listener;
};

export const toggleStarred = (seriesId, title) => {
    if (!seriesId) return;
    const add = !isStarred(seriesId);
    // Update the in-memory copy at once for a responsive UI
    if (add) starred[seriesId] = title; else delete starred[seriesId];
    onChangeListener?.();
    // Re-read storage before writing so stars saved from another tab are not overwritten,
    // and store the schema version so preference initialisation doesn't wipe the stars.
    browser.storage.sync.get({[STORAGE_KEY]: {}}).then(items => {
        const latest = items[STORAGE_KEY] || {};
        if (add) latest[seriesId] = title; else delete latest[seriesId];
        starred = latest;
        return browser.storage.sync.set({[STORAGE_KEY]: latest, jsonVersion: CRRS_JSON_VERSION});
    });
};

/**
 * Adds (or updates) the star toggle on a new-calendar card.
 * @param {HTMLElement} card the [data-t="release-calendar-card"] element
 * @param {string} seriesId
 * @param {string} title
 */
export const ensureStarButton = (card, seriesId, title) => {
    if (!seriesId) return;
    let btn = card.querySelector(":scope > .cr-rs-star");
    if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cr-rs-class cr-rs-star";
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleStarred(btn.dataset.seriesId, btn.dataset.title);
        });
        card.appendChild(btn);
    }
    const on = isStarred(seriesId);
    btn.dataset.seriesId = seriesId;
    btn.dataset.title = title;
    btn.classList.toggle("cr-rs-star-on", on);
    const glyph = on ? "★" : "☆";
    if (btn.textContent !== glyph) btn.textContent = glyph; // avoid needless DOM mutations
    const label = on ? `Unstar ${title}` : `Star ${title} (shows it under Watchlist: Only)`;
    btn.title = label;
    btn.setAttribute("aria-pressed", String(on));
};
