// Native page elements
export const CR_HEADER_DIV_SELECTOR_PATH = "header.simulcast-calendar-header";

// New release calendar (crunchyroll.com/releasecalendar, React app, 2025+)
export const NEW_CAL_PATH_REGEX = /^\/(?:[a-z]{2}(?:-[a-z]{2,3})?\/)?releasecalendar\/?$/i;
export const NEW_CAL_HEADER_SELECTOR = ".erc-release-calendar .header";
export const NEW_CAL_GRID_SELECTOR = '[data-t="week-grid"]';
export const NEW_CAL_DAY_SELECTOR = '[data-t="day-column"]';
export const NEW_CAL_DAY_HEADER_SELECTOR = ".day-header";
export const NEW_CAL_CELL_SELECTOR = '[data-t="release-cell"]';
export const NEW_CAL_CARD_SELECTOR = '[data-t="release-calendar-card"]';
// Audio language codes shown on the new calendar -> dub language names used by the filter
export const AUDIO_CODE_TO_LANGUAGE = {
    EN: "English", "EN-IN": "English-IN", ES: "Spanish", "ES-ES": "Castilian", "ES-419": "Spanish",
    CA: "Catalan", PT: "Portuguese", "PT-BR": "Portuguese", "PT-PT": "European-Portuguese",
    FR: "French", DE: "German", IT: "Italian", PL: "Polish", RU: "Russian", AR: "Arabic",
    HI: "Hindi", TA: "Tamil", TE: "Telugu", TH: "Thai", ZH: "Mandarin", KO: "Korean",
    ID: "Indonesian", MS: "Malay", VI: "Vietnamese", TR: "Turkish", TL: "Filipino", FIL: "Filipino",
};
// The original (subbed) audio language
export const ORIGINAL_AUDIO_CODE = "JA";

// Common class
export const CRRS_CLASS = "cr-rs-class";

// The Menu
export const CRRS_FILTER_MENU_DIV_ID = "cr-rs-filter-menu";

// Show Dubs Toggle
// export const CRRS_FILTER_MENU_SHOW_DUBS_INPUT_ID = "cr-rs-filter-menu-show-dubs";

// Dubs Picker
export const CRRS_FILTER_MENU_PICK_DUBS_DIV_ID = "cr-rs-filter-menu-pick-dubs";
export const CRRS_FILTER_MENU_PICK_DUBS_INPUT_ID_PREFIX =
    "cr-rs-filter-menu-pick-dubs-lang-";

// Radio Groups
export const CRRS_FILTER_MENU_DUBS_RADIO_GROUP_NAME = "dubbed-switch";
export const CRRS_FILTER_MENU_QUEUE_RADIO_GROUP_NAME = "in-queue-switch";
export const CRRS_FILTER_MENU_PERMIERE_RADIO_GROUP_NAME = "premiere-switch";

// Radio Group Values & Indexes
export const CRRS_FILTER_MENU_RADIO_GROUP_ONLY_VALUE = "Only";
export const CRRS_FILTER_MENU_RADIO_GROUP_ONLY_INDEX = 0;
export const CRRS_FILTER_MENU_RADIO_GROUP_SHOW_VALUE = "Show";
export const CRRS_FILTER_MENU_RADIO_GROUP_SHOW_INDEX = 1;
export const CRRS_FILTER_MENU_RADIO_GROUP_HIDE_VALUE = "Hide";
export const CRRS_FILTER_MENU_RADIO_GROUP_HIDE_INDEX = 2;

// End Button Group
export const CRRS_FILTER_MENU_LOCK_BTN_ID = "cr-rs-filter-menu-lock-filters";

// Hidden count class
export const CRRS_HIDDEN_COUNT_CLASS_NAME = "cr-rs-filter-hidden-count";

// Define a json version for the saved data
export const CRRS_JSON_VERSION = 2;

// Constants for the filter menu quick pick dubs
export const ALL_DUB_LANGUAGES = [
    "Arabic",
    "Castilian",
    "Catalan",
    "English",
    "English-IN",
    "European-Portuguese",
    "French",
    "German",
    "Hindi",
    "Italian",
    "Mandarin",
    "Polish",
    "Portuguese",
    "Russian",
    "Spanish",
    "Tamil",
    "Thai",
];
export const DEFAULT_DUB_LANGUAGES = ["English", "Spanish", "French", "German"];

export const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
export const TWELVE_HOURS = 12 * 60 * 60 * 1000; // 12 hours in milliseconds

export const ENGLISH_LANGUAGE_CODE = "en-us";

