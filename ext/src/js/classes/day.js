import Content from "./content";
import { ALL_DUB_LANGUAGES } from "../lib/constants";
export default class Day {
  #today;
  #todaysContentList = [];
  #todaysDubsList = [];
  #todaysSubsList = [];
  #todaysInQueue = [];
  #todaysPremiere = [];
  #todaysDubsThatShouldBeShownInSubOnlyAlso = [];

  #hiddenCount;
  #numOfHiddenContent;
  #numOfShownContent;

  constructor(today, hiddenCount, content, tinyContents) {
    this.#today = today;
    this.#hiddenCount = hiddenCount;
    this.#parseContent(content, tinyContents);
  }

  #parseContent(content, tinyContents) {
    [...content].forEach((content, index) => {
      const aContent = new Content(content, index, tinyContents);
      this.#todaysContentList[index] = aContent;
      if (aContent.isDubed) {
        this.#todaysDubsList.push(aContent);
      }
      if (!aContent.isDubed) {
        this.#todaysSubsList.push(aContent);
      }
      if (aContent.isInQueue) {
        this.#todaysInQueue.push(aContent);
      }
      if (aContent.isPremiere) {
        this.#todaysPremiere.push(aContent);
      }
      if (aContent.isForceShowInSubOnlyAlso) {
        this.#todaysDubsThatShouldBeShownInSubOnlyAlso.push(aContent);
      }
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
    let hiddenContent = [];

    // Decide sub/dub visibility per content. A release on the new calendar can be
    // both subbed and dubbed (e.g. "Audio languages: EN, JA"), so it stays visible
    // if any of its audio tracks is allowed.
    const isOtherAllowed = allowedDubs.includes("others");
    const knownDubsLangs = ALL_DUB_LANGUAGES.map((x) => x.toLowerCase());
    const isDubLangAllowed = (lang) => {
      const l = lang.toLowerCase();
      if (allowedDubs.length === 0) return true;
      if (allowedDubs.includes(l)) return true;
      return isOtherAllowed && !knownDubsLangs.includes(l);
    };
    this.#todaysContentList.forEach((content) => {
      const subVisible = content.isSub && !hideAllSubs;
      const dubVisible =
        content.isDubed &&
        ((content.isForceShowInSubOnlyAlso && hideAllDubs) ||
          (!hideAllDubs && content.dubLangs.some(isDubLangAllowed)));
      if (!subVisible && !dubVisible) {
        hiddenContent.push(content);
      }
    });
    if (hideInQueue) {
      hiddenContent.push.apply(hiddenContent, this.#todaysInQueue);
    }

    if (hidePremiere) {
      hiddenContent.push.apply(hiddenContent, this.#todaysPremiere);
    }
    const seen = new Set();
    let uniqueListToHide = hiddenContent.filter((el) => {
      const duplicate = seen.has(el.id);
      seen.add(el.id);
      return !duplicate;
    });

    let toShow = this.#todaysContentList.filter(
      (x) => !uniqueListToHide.includes(x)
    );

    if (showInQueueOnly && showPremiereOnly) {
      toShow = toShow.filter((x) => x.isInQueue || x.isPremiere);
      uniqueListToHide = this.#todaysContentList.filter(
        (x) => !toShow.includes(x)
      );
    } else if (showInQueueOnly) {
      toShow = toShow.filter((x) => x.isInQueue);
      uniqueListToHide = this.#todaysContentList.filter(
        (x) => !toShow.includes(x)
      );
    } else if (showPremiereOnly) {
      toShow = toShow.filter((x) => x.isPremiere);
      uniqueListToHide = this.#todaysContentList.filter(
        (x) => !toShow.includes(x)
      );
    }

    this.#hideContentInArray(uniqueListToHide);
    this.#showContentInArray(toShow);
    if (this.#hiddenCount != null) {
      this.#hiddenCount.state.count = uniqueListToHide.length;
      this.#hiddenCount.state.changed =
        !(this.#todaysContentList.length == 0) &&
        (this.#numOfHiddenContent != uniqueListToHide.length ||
          this.#numOfShownContent != toShow.length);

      this.#numOfHiddenContent = uniqueListToHide.length;
    }
    this.#numOfShownContent = toShow.length;
  }

  #hideContentInArray(contents) {
    contents.forEach((content, index) => {
      content.hide();
    });
  }

  #showContentInArray(contents) {
    contents.forEach((content, index) => {
      content.show();
    });
  }
}
