import Day from "./day";
import { createHiddenCount } from "../lib/ui_modifier";
import {
  NEW_CAL_CELL_SELECTOR,
  NEW_CAL_DAY_HEADER_SELECTOR,
} from "../lib/constants";

export default class Week {
  #weekStart;
  #daysOfTheWeek = [];

  constructor(content, tinyContents, showHiddenCount = true) {
    // destructuring the content and looping through it
    [...content].forEach((day, index) => {
      // New React release calendar: <section data-t="day-column"> with a .day-header
      const newDayHeader = day.querySelector(NEW_CAL_DAY_HEADER_SELECTOR);
      if (newDayHeader) {
        this.#daysOfTheWeek[index] = new Day(
          new Date(),
          showHiddenCount ? createHiddenCount(newDayHeader) : null,
          day.querySelectorAll(NEW_CAL_CELL_SELECTOR),
          null
        );
        return;
      }
      let dateElem = day.querySelector(".specific-date");
      let time = new Date();
      time.setTime(Date.parse(dateElem.querySelector("time").dateTime));

      if (index == 0) {
        this.#weekStart = time;
      }
      this.#daysOfTheWeek[index] = new Day(
        time,
        showHiddenCount ? createHiddenCount(dateElem.parentNode) : null,
        day.querySelectorAll("li"),
        tinyContents
      );
    });
  }

  show(
    hideAllSubs,
    hideAllDubs,
    allowedDubs,
    hideInQueue,
    showInQueueOnly,
    hidePremiere,
    showPremiereOnly
  ) {
    this.#daysOfTheWeek.forEach((day, index) => {
      day.show(
        hideAllSubs,
        hideAllDubs,
        allowedDubs,
        hideInQueue,
        showInQueueOnly,
        hidePremiere,
        showPremiereOnly
      );
    });
  }
}
