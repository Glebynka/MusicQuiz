"use strict";

class HintPanel extends EventTarget {
  #yearButton = document.getElementById("hint-year");
  #lettersButton = document.getElementById("hint-letters");
  #factButton = document.getElementById("hint-fact");
  #text = document.getElementById("hint-text");

  #game;
  #hintProvider;

  constructor(game, hintProvider) {
    super();
    this.#game = game;
    this.#hintProvider = hintProvider;
    this.#yearButton.addEventListener("click", this);
    this.#lettersButton.addEventListener("click", this);
    this.#factButton.addEventListener("click", this);
  }

  async handleEvent(event) {
    const button = event.currentTarget;
    const song = this.#game.song;
    button.disabled = true;
    switch (button) {
      case this.#yearButton:
        this.#showHint(this.#hintProvider.getYear(song));
        break;
      case this.#lettersButton:
        this.#showHint(this.#hintProvider.getArtistLetters(song));
        break;
      case this.#factButton:
        await this.#requestFact(song);
        break;
    }
  }

  reset() {
    this.#text.replaceChildren();
  }

  setEnabled(isEnabled) {
    this.#yearButton.disabled = !isEnabled;
    this.#lettersButton.disabled = !isEnabled;
    this.#factButton.disabled = !isEnabled;
  }

  updateCosts() {
    for (const button of [this.#yearButton, this.#lettersButton, this.#factButton]) {
      button.querySelector("small").textContent = `−${this.#game.hintCost}`;
    }
  }

  async #requestFact(song) {
    let fact = null;
    try {
      fact = await this.#hintProvider.findFact(song);
    } catch (error) {
      console.warn("Факт не загрузился", error);
    }

    if (this.#game.song !== song || this.#game.isRoundFinished) {
      return;
    }

    if (fact === null) {
      this.#addLine(language.pick("Факт не нашёлся, очки не списаны", "No fact found, no points taken"));
      return;
    }

    this.#showHint(fact);
  }

  #showHint(text) {
    this.#game.useHint();
    this.#addLine(text);
    this.dispatchEvent(new Event("hintused"));
  }

  #addLine(text) {
    const line = document.createElement("p");
    line.textContent = text;
    this.#text.append(line);
  }
}
