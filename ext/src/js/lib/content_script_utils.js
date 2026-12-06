import preference from "../classes/pref";
import Week from "../classes/week";
import Filter from "../classes/filter";
import SimulcastCalendarFetcher from "../classes/simulcast_calendar_fetcher.js";
import {
    loader,
    removeLoaderAndPlaceholder,
    replaceLoaderWithMenu,
    showFilterMenuLoading
} from "../classes/loading_state_manager";
import {createInlineMenu, lockFilters, restoreUI} from "./ui_modifier";
import {restorePreference} from "./data_store";
import {detectLanguageFromBodyOrUrl, reflowHiddenCount} from "./utils";
import {
    CR_HEADER_DIV_SELECTOR_PATH,
    CRRS_FILTER_MENU_DIV_ID,
    CRRS_HIDDEN_COUNT_CLASS_NAME,
    ENGLISH_LANGUAGE_CODE,
    NEW_CAL_CELL_SELECTOR,
    NEW_CAL_DAY_SELECTOR,
    NEW_CAL_GRID_SELECTOR,
    NEW_CAL_HEADER_SELECTOR,
    NEW_CAL_PATH_REGEX,
    TWELVE_HOURS
} from "./constants.js";
import {loadStarred, setStarredChangeListener} from "./starred.js";

/**
 * Entry point used by both the Chrome and Firefox content scripts.
 * The content script is injected on every Crunchyroll page because the new
 * release calendar is a single-page app that can be reached without a page load.
 */
export const startContentScript = () => {
    const oldHeader = document.querySelector(CR_HEADER_DIV_SELECTOR_PATH);
    if (oldHeader) {
        // Legacy /simulcastcalendar page
        const loaderId = showFilterMenuLoading(oldHeader);
        if (document.readyState === "complete") {
            initializeContentScript(loaderId);
        } else {
            window.addEventListener("load", () => initializeContentScript(loaderId), {once: true});
        }
        return;
    }
    watchForNewCalendar();
};

const isNewCalendarRoute = () => NEW_CAL_PATH_REGEX.test(window.location.pathname);

let newCalInitInProgress = false;
let newCalInitializedHeader = null; // header the filter was set up for (menu may be hidden by the user)
let newCalWeekSignature = "";
let newCalShowHCount = true;
let newCalDebounce = null;

/**
 * Watches the page (SPA) and initialises / refreshes the filter whenever the
 * new release calendar is shown or its week content changes.
 */
const watchForNewCalendar = () => {
    const check = () => {
        if (!isNewCalendarRoute()) {
            return;
        }
        const header = document.querySelector(NEW_CAL_HEADER_SELECTOR);
        const grid = document.querySelector(NEW_CAL_GRID_SELECTOR);
        if (!header || !grid || !grid.querySelector(NEW_CAL_CELL_SELECTOR)) {
            return;
        }
        // Track initialisation separately from menu visibility: with "showFilter" off
        // there is no menu, but the calendar is still set up.
        const initialized = newCalInitializedHeader === header && header.isConnected;
        if (!initialized && !newCalInitInProgress) {
            initNewCalendar(header);
            return;
        }
        if (preference.crrsFilter && !newCalInitInProgress) {
            const signature = newCalendarSignature(grid);
            const countsMissing = newCalShowHCount
                && !grid.querySelector(`.${CRRS_HIDDEN_COUNT_CLASS_NAME}`);
            const starsMissing = grid.querySelectorAll(".cr-rs-star").length
                < grid.querySelectorAll('[data-t="series-page-link"]').length;
            if (signature !== newCalWeekSignature || countsMissing || starsMissing) {
                refreshNewCalendarWeek(grid, signature);
            }
        }
    };
    new MutationObserver(() => {
        clearTimeout(newCalDebounce);
        newCalDebounce = setTimeout(check, 200);
    }).observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ["aria-label"]});
    check();
};

/** A string that changes when the week (or a release's watchlist state) changes. */
const newCalendarSignature = (grid) =>
    [...grid.querySelectorAll(NEW_CAL_CELL_SELECTOR)].map(cell => {
        const href = cell.querySelector('[data-t="watch-page-link"]')?.getAttribute("href") || "";
        const wl = cell.querySelector('[data-t="add-to-watchlist-btn"]')?.getAttribute("aria-label") || "";
        return href + "|" + wl;
    }).join(";");

const initNewCalendar = (header) => {
    newCalInitInProgress = true;
    newCalInitializedHeader = header;
    preference.crrsFilter = null;
    document.querySelectorAll(".cr-rs-new-calendar-slot").forEach(e => e.remove());
    const slot = document.createElement("div");
    slot.className = "cr-rs-new-calendar-slot";
    header.after(slot);
    const loaderId = showFilterMenuLoading(slot);
    // Re-parse the week when a star is toggled so the Watchlist filter updates at once
    setStarredChangeListener(() => {
        const grid = document.querySelector(NEW_CAL_GRID_SELECTOR);
        if (grid && preference.crrsFilter) refreshNewCalendarWeek(grid, newCalendarSignature(grid));
    });
    Promise.all([restorePreference(), loadStarred()]).then(([items]) => {
        newCalShowHCount = items.showHCount;
        const grid = document.querySelector(NEW_CAL_GRID_SELECTOR);
        newCalWeekSignature = grid ? newCalendarSignature(grid) : "";
        processRestoredPreference(items, null, loaderId);
    }).catch(error => {
        console.error("Initialization error:", error);
        removeLoaderAndPlaceholder(loaderId);
    }).finally(() => {
        newCalInitInProgress = false;
    });
};

const refreshNewCalendarWeek = (grid, signature) => {
    newCalWeekSignature = signature;
    grid.querySelectorAll(`.${CRRS_HIDDEN_COUNT_CLASS_NAME}`).forEach(e => e.remove());
    const week = parseWeek(grid.querySelectorAll(NEW_CAL_DAY_SELECTOR), null, newCalShowHCount);
    preference.crrsFilter.setWeekAndReapply(week);
};

/**
 * Initialize the content script with shared functionality
 */
export const initializeContentScript = (passedInFilterLoaderId) => {

    // Use the passed in filter loader id if available, otherwise create a new one
    let filterLoaderId = passedInFilterLoaderId;
    if (!filterLoaderId) {
        const header = document.querySelector(CR_HEADER_DIV_SELECTOR_PATH);
        // Show loading state where the filter menu will appear
        filterLoaderId = showFilterMenuLoading(header);
    }

    // we don't need to spend time creating the fetcher if the page is in English
    const detectedLanguage = detectLanguageFromBodyOrUrl(window.location.href);
    if (detectedLanguage === ENGLISH_LANGUAGE_CODE) {
        console.log("English language detected, skipping fetcher initialization.");
        // restore and apply filter and other preference
        restorePreference()
            .then(items => {
                processRestoredPreference(items, null, filterLoaderId);
            });
    } else {
        console.log("Non-English language detected: ", detectedLanguage);
        // Create a fetcher instance
        const fetcher = new SimulcastCalendarFetcher({
            maxCacheSize: 20,              // Cache up to 20 different URLs (20 weeks)
            cacheTTL: TWELVE_HOURS // 12 hours cache expiration
        });
        // Fetch TinyContent objects, passing the detected language so that we don't have to parse the page again
        fetcher.fetchTinyContents(detectedLanguage).then(tinyContents => {
            if (tinyContents) {
                console.log("TinyContent objects retrieved successfully.");
            } else {
                console.log("No TinyContent objects fetched, no data available.");
            }

            // restore and apply filter and other preference
            restorePreference()
                .then(items => {
                    processRestoredPreference(items, tinyContents, filterLoaderId);
                });
        }).catch(error => {
            console.error('Initialization error:', error);
            removeLoaderAndPlaceholder(filterLoaderId);
            loader.showToast('Failed to initialize filter. Please refresh the page.', 'error', 3000);
        });
    }

};

/**
 * Function to process the restored preferences
 * @param {Object} items - The restored preferences from storage
 * @param {Array<TinyContent>} tinyContents - The fetched TinyContent objects, could be null
 * @param {string} filterLoaderId - The ID of the loader for the filter menu
 */
const processRestoredPreference = (items, tinyContents, filterLoaderId) => {
    if (items.showFilter) {

        // Create the filter menu (but don't insert it yet)
        const tempContainer = document.createElement('div');
        createInlineMenu(tempContainer, items.savedShownLanguages);
        const filterMenu = tempContainer.firstChild;

        // Replace loader with the actual menu
        console.log("Replacing loader with menu");
        replaceLoaderWithMenu(filterLoaderId, filterMenu);
    } else {
        // Just remove the loader if the filter is not shown
        console.log("Hiding loader");
        removeLoaderAndPlaceholder(filterLoaderId);
    }

    processWeek(items, tinyContents);
};

/**
 * Function to process the week
 * @param {Object} items - The restored preferences from storage
 * @param {Array<TinyContent>} tinyContents - The fetched TinyContent objects, could be null
 */
const processWeek = (items, tinyContents) => {
    // parse week synchronously
    const newCalendarDays = document.querySelectorAll(NEW_CAL_DAY_SELECTOR);
    const week = parseWeek(
        newCalendarDays.length > 0 ? newCalendarDays : document.querySelectorAll(".day"),
        tinyContents,
        items.showHCount
    );

    // if reflow is enabled or not
    preference.reflowEnabled = items.reflowHCount;

    // get saved show languages for dubs
    preference.savedLanguages = items.savedShownLanguages;

    // global filter holder
    preference.crrsFilter = new Filter(week, preference.savedLanguages);

    // restore filter
    if (items.filter != null) {
        if (items.filter !== preference.crrsFilter.createJson()) {
            reflowHiddenCount();
            // modify ui only if the filter is shown
            if (items.showFilter) {
                restoreUI(items.filter);
            }
            preference.crrsFilter.restore(items.filter);
        }
        // if the filter is not null, the ui should show as locked
        lockFilters(true);
    }
};

/**
 * Function to parse the week from the day elements
 * @param {NodeList} dayElements - The elements representing the days of the week
 * @param {Array<TinyContent>} tinyContents - The fetched TinyContent objects, could be null
 * @param {boolean} showHCount - Flag to indicate whether to show hidden count
 * @return {Week} - Returns a Week object
 */
const parseWeek = (dayElements, tinyContents, showHCount) => {
    // Synchronous execution for now
    return new Week(dayElements, tinyContents, showHCount);
};