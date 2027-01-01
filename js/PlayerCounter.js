"use strict";

class PlayerCounter {
  static #SERVICE_URL = "https://abacus.jasoncameron.dev";
  static #COUNTER_PATH = "glebynka-musicquiz/players";
  static #SITE_HOST = "glebynka.github.io";
  static #STORAGE_KEY = "music-quiz-counted";
  static #REQUEST_TIMEOUT = 6000;
  static #MINIMUM_SHOWN_COUNT = 2;

  #label = document.getElementById("player-count");

  async showCount() {
    await this.#requestCount("get");
  }

  async countPlayer() {
    const isCounted = localStorage.getItem(PlayerCounter.#STORAGE_KEY) !== null;
    if (isCounted || location.hostname !== PlayerCounter.#SITE_HOST) {
      return;
    }

    localStorage.setItem(PlayerCounter.#STORAGE_KEY, "true");
    await this.#requestCount("hit");
  }

  async #requestCount(action) {
    try {
      const signal = AbortSignal.timeout(PlayerCounter.#REQUEST_TIMEOUT);
      const response = await fetch(`${PlayerCounter.#SERVICE_URL}/${action}/${PlayerCounter.#COUNTER_PATH}`, { signal });
      if (response.ok) {
        const { value } = await response.json();
        this.#render(value);
      }
    } catch (error) {
      console.info("Счётчик игроков недоступен", error);
    }
  }

  #render(count) {
    const formattedCount = count.toLocaleString(language.locale);
    this.#label.textContent = language.pick(`Нас уже ${formattedCount}`, `${formattedCount} players so far`);
    this.#label.hidden = count < PlayerCounter.#MINIMUM_SHOWN_COUNT;
  }
}
