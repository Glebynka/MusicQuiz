"use strict";

class SoundtrackShuffler {
  static #IDLE_TEXT = language.pick("Перемешать саундтреки", "Shuffle soundtracks");
  static #CANCEL_TEXT = language.pick("Отменить", "Cancel");

  #button = document.getElementById("shuffle-soundtracks");
  #progress = document.getElementById("shuffle-progress");
  #status = document.getElementById("shuffle-status");
  #catalog;
  #updater;
  #cancellation = new AbortController();
  #isShuffling = false;
  #genreName = "";
  #completedGenreCount = 0;
  #totalGenreCount = 0;
  #newSongCount = 0;

  constructor(catalog, updater) {
    this.#catalog = catalog;
    this.#updater = updater;
    this.#button.textContent = SoundtrackShuffler.#IDLE_TEXT;
    this.#button.addEventListener("click", this);
    this.#updater.addEventListener("updateprogress", this);
  }

  async handleEvent(event) {
    if (event.type === "updateprogress") {
      this.#renderProgress(event.detail);
      return;
    }

    if (this.#isShuffling) {
      this.#cancellation.abort();
      return;
    }

    if (this.#updater.isUpdating) {
      this.#status.textContent = language.pick("Песни уже обновляются после партии, попробуй через минуту", "Songs are already updating after your game, try again in a minute");
      return;
    }

    await this.#shuffleSoundtracks();
  }

  async #shuffleSoundtracks() {
    this.#cancellation = new AbortController();
    const cancellationSignal = this.#cancellation.signal;
    this.#showStart();
    try {
      await this.#updateAvailableGenres(cancellationSignal);
      this.#status.textContent = `${language.pick("Готово", "Done")}. ${this.#describeNewSongs()}`;
    } catch (error) {
      this.#showInterruption(error, cancellationSignal.aborted);
    } finally {
      this.#isShuffling = false;
      this.#progress.hidden = true;
      this.#button.textContent = SoundtrackShuffler.#IDLE_TEXT;
    }
  }

  async #updateAvailableGenres(cancellationSignal) {
    const genres = this.#catalog.getArtistGenres();
    this.#totalGenreCount = genres.length;
    for (const { id, name } of genres) {
      cancellationSignal.throwIfAborted();
      this.#genreName = name;
      const songs = await this.#catalog.loadSongs(id);
      this.#newSongCount += await this.#updater.updateGenres([{ id, songs }], cancellationSignal);
      this.#completedGenreCount++;
    }
  }

  #showStart() {
    this.#isShuffling = true;
    this.#completedGenreCount = 0;
    this.#newSongCount = 0;
    this.#progress.value = 0;
    this.#progress.hidden = false;
    this.#status.textContent = language.pick("Начинаем…", "Starting…");
    this.#button.textContent = SoundtrackShuffler.#CANCEL_TEXT;
  }

  #showInterruption(error, isCancelled) {
    const savedText = `${language.pick("Сохранено жанров", "Genres saved")}: ${this.#completedGenreCount}/${this.#totalGenreCount}. ${this.#describeNewSongs()}`;
    if (isCancelled) {
      this.#status.textContent = `${language.pick("Отменено", "Cancelled")}. ${savedText}`;
      return;
    }

    console.warn("Саундтреки не перемешались", error);
    this.#status.textContent = `${language.pick("Apple Music не отвечает, попробуй позже", "Apple Music is not responding, try later")}. ${savedText}`;
  }

  #describeNewSongs() {
    return `${language.pick("Новых песен", "New songs")}: ${this.#newSongCount}`;
  }

  #renderProgress({ completedCount, totalCount }) {
    if (!this.#isShuffling) {
      return;
    }

    const genreShare = totalCount > 0 ? completedCount / totalCount : 0;
    const totalShare = (this.#completedGenreCount + genreShare) / this.#totalGenreCount;
    const percent = Math.floor(totalShare * 100);
    const genreNumber = this.#completedGenreCount + 1;
    this.#progress.value = totalShare;
    this.#status.textContent = language.pick(`${percent}% · ${this.#genreName}, жанр ${genreNumber} из ${this.#totalGenreCount}, артистов ${completedCount} из ${totalCount}. Можно играть`, `${percent}% · ${this.#genreName}, genre ${genreNumber} of ${this.#totalGenreCount}, artists ${completedCount} of ${totalCount}. You can keep playing`);
  }
}
