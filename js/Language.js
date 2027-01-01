"use strict";

class Language {
  static #STORAGE_KEY = "music-quiz-language";
  static #ADDRESS_PARAMETER = "lang";
  static #RUSSIAN = "ru";
  static #ENGLISH = "en";
  static #RUSSIAN_SPEAKER_LOCALE = /^(?:ru|uk|be|kk)\b/iu;
  static #ENGLISH_SOURCE_NAME = /\(([^()\u0400-\u04ff]+)\)$/u;

  #code = this.#readAddress() ?? this.#readStorage() ?? this.#detect();
  #picker = document.getElementById("language-picker");

  constructor() {
    document.documentElement.lang = this.#code;
    this.#picker.querySelector(`[value="${this.#code}"]`).checked = true;
    this.#picker.addEventListener("change", this);
    if (this.isEnglish) {
      this.#translatePage();
    }
  }

  get isEnglish() {
    return this.#code === Language.#ENGLISH;
  }

  get locale() {
    return this.#code;
  }

  pick(russianValue, englishValue) {
    return this.isEnglish ? englishValue : russianValue;
  }

  getGenreName(genre) {
    if (!this.isEnglish) {
      return genre.name;
    }

    return ENGLISH_GENRE_NAMES[genre.id] ?? this.#getEnglishKeyName(genre.key) ?? genre.name;
  }

  getSourceName(source) {
    if (!this.isEnglish) {
      return source;
    }

    return ENGLISH_SOURCE_NAMES[source] ?? source.match(Language.#ENGLISH_SOURCE_NAME)?.[1] ?? source;
  }

  getFact(song) {
    return this.isEnglish ? ENGLISH_MEME_FACTS[song.gif] : song.fact;
  }

  handleEvent(event) {
    localStorage.setItem(Language.#STORAGE_KEY, event.target.value);
    location.replace(location.pathname);
  }

  #readAddress() {
    const code = new URLSearchParams(location.search).get(Language.#ADDRESS_PARAMETER);
    if (!this.#isKnown(code)) {
      return null;
    }

    localStorage.setItem(Language.#STORAGE_KEY, code);
    return code;
  }

  #readStorage() {
    const code = localStorage.getItem(Language.#STORAGE_KEY);
    return this.#isKnown(code) ? code : null;
  }

  #detect() {
    return Language.#RUSSIAN_SPEAKER_LOCALE.test(navigator.language) ? Language.#RUSSIAN : Language.#ENGLISH;
  }

  #isKnown(code) {
    return code === Language.#RUSSIAN || code === Language.#ENGLISH;
  }

  #getEnglishKeyName(key) {
    if (key === undefined) {
      return undefined;
    }

    const isMinor = key.endsWith("m");
    const note = key.replace("m", "").replace("#", "♯");
    return `${note} ${isMinor ? "minor" : "major"}`;
  }

  #translatePage() {
    for (const element of document.querySelectorAll("[data-en]")) {
      element.textContent = element.dataset.en;
    }

    for (const element of document.querySelectorAll("[data-en-label]")) {
      element.setAttribute("aria-label", element.dataset.enLabel);
    }
  }
}

const language = new Language();
