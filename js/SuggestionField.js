"use strict";

class SuggestionField extends EventTarget {
  #input = document.getElementById("guess");
  #list = document.getElementById("suggestions");
  #catalog;
  #game;
  #guesses = [];
  #activeIndex = -1;

  constructor(catalog, game) {
    super();
    this.#catalog = catalog;
    this.#game = game;
    this.#input.addEventListener("input", this);
    this.#input.addEventListener("focus", this);
    this.#input.addEventListener("blur", this);
    this.#input.addEventListener("keydown", this);
    this.#list.addEventListener("pointerdown", this);
    this.#list.addEventListener("click", this);
  }

  handleEvent(event) {
    switch (event.type) {
      case "input":
      case "focus":
        this.#showSuggestions();
        break;
      case "blur":
        this.#hideSuggestions();
        break;
      case "keydown":
        this.#handleKey(event);
        break;
      case "pointerdown":
        event.preventDefault();
        break;
      case "click":
        this.#chooseClickedGuess(event.target);
        break;
    }
  }

  showQuestion() {
    const question = this.#game.isSourceAnswer ? language.pick("Какой это мем?", "Which meme is it?") : language.pick("Название песни или артист", "Song title or artist");
    this.#input.placeholder = question;
    this.#input.setAttribute("aria-label", question);
  }

  setEnabled(isEnabled) {
    this.#input.disabled = !isEnabled;
  }

  clear() {
    this.#input.value = "";
    this.#hideSuggestions();
  }

  #showSuggestions() {
    this.#guesses = this.#catalog.findSuggestions(this.#input.value);
    this.#activeIndex = this.#guesses.length > 0 ? 0 : -1;
    this.#list.replaceChildren();
    for (let guessIndex = 0; guessIndex < this.#guesses.length; guessIndex++) {
      const option = this.#createOption(guessIndex);
      this.#list.append(option);
    }

    const hasGuesses = this.#guesses.length > 0;
    this.#list.hidden = !hasGuesses;
    this.#list.scrollTop = 0;
    this.#input.setAttribute("aria-expanded", String(hasGuesses));
    this.#renderActiveOption();
  }

  #hideSuggestions() {
    this.#guesses = [];
    this.#activeIndex = -1;
    this.#list.hidden = true;
    this.#input.setAttribute("aria-expanded", "false");
    this.#input.removeAttribute("aria-activedescendant");
  }

  #createOption(guessIndex) {
    const guess = this.#guesses[guessIndex];
    const option = document.createElement("li");
    const title = document.createElement("b");
    const subtitle = document.createElement("span");
    const points = document.createElement("em");
    option.id = `suggestion-${guessIndex}`;
    option.dataset.guessIndex = guessIndex;
    option.setAttribute("role", "option");
    title.textContent = guess.title;
    subtitle.textContent = guess.subtitle;
    points.textContent = `+${this.#game.getGuessPoints(guess)}`;
    option.append(title, subtitle, points);
    return option;
  }

  #handleKey(event) {
    if (this.#guesses.length === 0) {
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        this.#moveActiveOption(1);
        break;
      case "ArrowUp":
        this.#moveActiveOption(-1);
        break;
      case "Enter":
        this.#chooseGuess(this.#activeIndex);
        break;
      case "Escape":
        this.#hideSuggestions();
        break;
      default:
        return;
    }

    event.preventDefault();
  }

  #moveActiveOption(offset) {
    const guessCount = this.#guesses.length;
    this.#activeIndex = (this.#activeIndex + offset + guessCount) % guessCount;
    this.#renderActiveOption();
  }

  #renderActiveOption() {
    const options = this.#list.children;
    for (let index = 0; index < options.length; index++) {
      const isActive = index === this.#activeIndex;
      options[index].setAttribute("aria-selected", String(isActive));
    }

    if (this.#activeIndex >= 0) {
      this.#input.setAttribute("aria-activedescendant", options[this.#activeIndex].id);
      options[this.#activeIndex].scrollIntoView({ block: "nearest" });
    }
  }

  #chooseClickedGuess(clickedElement) {
    const option = clickedElement.closest("li");
    if (option !== null) {
      this.#chooseGuess(Number(option.dataset.guessIndex));
    }
  }

  #chooseGuess(guessIndex) {
    const guess = this.#guesses[guessIndex];
    this.clear();
    this.dispatchEvent(new CustomEvent("guesschosen", { detail: guess }));
  }
}
