"use strict";

class BreakPanel {
  static #PHRASES = Object.freeze([
    language.pick("Перерыв! Зачилься, попей чайку", "Break time! Chill, have some tea"),
    language.pick("Разомни плечи, песни уже едут", "Stretch your shoulders, songs are on the way"),
    language.pick("Глоток чая, и продолжим", "One sip of tea and we go on"),
    language.pick("Дай ушам отдохнуть", "Give your ears a rest")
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
    this.#details.textContent = language.pick(`Обновляем песни: ${completedCount} из ${totalCount} артистов`, `Updating songs: ${completedCount} of ${totalCount} artists`);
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
      this.#showResult(language.pick("Чай допит, песни готовы", "Tea is finished, songs are ready"), this.#describeResult(newSongCount));
    } catch (error) {
      console.warn("Песни не обновились", error);
      this.#showResult(language.pick("Обновить песни не вышло", "Could not update the songs"), language.pick("Играть можно дальше, попробуем после следующей партии", "You can keep playing, we will try again after the next game"));
    } finally {
      this.#isUpdating = false;
      this.#panel.classList.remove("updating");
    }
  }

  #describeResult(newSongCount) {
    return newSongCount > 0 ? language.pick(`Новых песен: ${newSongCount}`, `New songs: ${newSongCount}`) : language.pick("Список уже был самым свежим", "The list was already up to date");
  }

  #showResult(titleText, detailsText) {
    this.#title.textContent = titleText;
    this.#details.textContent = detailsText;
  }
}
