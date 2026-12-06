/*
 * All JS in this file will be run on any pages that match the pattern defined in manifest.
 */
import {startContentScript} from "../../src/js/lib/content_script_utils.js";

// Handles both the legacy /simulcastcalendar page and the new /releasecalendar page
startContentScript();
