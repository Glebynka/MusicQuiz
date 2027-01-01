"use strict";

class OptionPicker extends EventTarget {
  #container;
  #filter;

  constructor(containerId, filter) {
    super();
    this.#container = document.getElementById(containerId);
    this.#filter = filter;
    this.#checkSavedOption();
    this.#container.addEventListener("change", this);
  }

  handleEvent(event) {
    this.#filter.selectOptionAndSave(event.target.value);
    this.dispatchEvent(new Event("optionchanged"));
  }

  #checkSavedOption() {
    for (const option of this.#container.querySelectorAll("input")) {
      option.checked = option.value === this.#filter.selectedOption;
    }
  }
}
