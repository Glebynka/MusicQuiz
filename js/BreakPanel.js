"use strict";

class BreakPanel {
  static #PHRASES = Object.freeze([
    "Перерыв! Зачилься, попей чайку",
    "Разомни плечи, песни уже едут",
    "Глоток чая, и продолжим",
    "Дай ушам отдохнуть"
  ]);

  #panel = document.getElementById("break-panel");
  #title = document.getElementById("break-title");
  #progress = document.getElementById("break-progress");
  #details = document.getElementById("break-details");
  #updater;
  #cancellation = new AbortController();
  #isUpdating = false;
  #phraseIndex = 0;

  constructor(updater) {
    this.#updater = updater;
    this.#updater.addEventListener("updateprogress", this);
  }

  handleEvent(event) {
    if (!this.#isUpdating) {
      return;
    }

    const { completedCount, totalCount } = event.detail;
    this.#title.textContent = BreakPanel.#PHRASES[this.#phraseIndex];
    this.#phraseIndex = (this.#phraseIndex + 1) % BreakPanel.#PHRASES.length;
    this.#progress.max = totalCount;
    this.#progress.value = completedCount;
    this.#details.textContent = `Обновляем песни: ${completedCount} из ${totalCount} артистов`;
  }

  async updateSongs(genres) {
    if (this.#updater.isUpdating) {
      this.#panel.hidden = !this.#isUpdating;
      return;
    }

    const outdatedGenres = await this.#updater.selectOutdatedGenres(genres);
    this.#panel.hidden = outdatedGenres.length === 0;
    if (outdatedGenres.length === 0) {
      return;
    }

    this.#isUpdating = true;
    this.#panel.classList.add("updating");
    try {
      const newSongCount = await this.#updater.updateGenres(outdatedGenres, this.#cancellation.signal);
      this.#showResult("Чай допит, песни готовы", this.#describeResult(newSongCount));
    } catch (error) {
      console.warn("Песни не обновились", error);
      this.#showResult("Обновить песни не вышло", "Играть можно дальше, попробуем после следующей партии");
    } finally {
      this.#isUpdating = false;
      this.#panel.classList.remove("updating");
    }
  }

  #describeResult(newSongCount) {
    return newSongCount > 0 ? `Новых песен: ${newSongCount}` : "Список уже был самым свежим";
  }

  #showResult(titleText, detailsText) {
    this.#title.textContent = titleText;
    this.#details.textContent = detailsText;
  }
}
