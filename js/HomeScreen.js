"use strict";

class HomeScreen extends EventTarget {
  static #FEATURED_GENRE_IDS = Object.freeze(["mix", "memes", "tiktok", "hits2000", "boomer", "genx", "millennial", "zoomer", "eurodance", "europe", "niche", "games", "movies", "series"]);

  #screen = document.getElementById("home-screen");
  #message = document.getElementById("home-message");
  #grid = document.getElementById("genre-grid");
  #tempoButton = document.getElementById("open-tempo");
  #keyButton = document.getElementById("open-key");
  #catalog;
  #records;
  #paletteReader;
  #recordLabels = new Map();

  constructor(catalog, records, paletteReader, regionPicker, popularityPicker) {
    super();
    this.#catalog = catalog;
    this.#records = records;
    this.#paletteReader = paletteReader;
    this.#grid.addEventListener("load", this, { capture: true });
    this.#grid.addEventListener("click", this);
    this.#tempoButton.addEventListener("click", this);
    this.#keyButton.addEventListener("click", this);
    regionPicker.addEventListener("optionchanged", this);
    popularityPicker.addEventListener("optionchanged", this);
    this.#createCards();
  }

  handleEvent(event) {
    if (event.type === "load") {
      this.#tintCard(event.target);
      return;
    }

    if (event.type === "optionchanged") {
      this.#updateAvailability();
      this.#updateRecords();
      return;
    }

    if (event.currentTarget === this.#tempoButton) {
      this.dispatchEvent(new Event("tempochosen"));
      return;
    }

    if (event.currentTarget === this.#keyButton) {
      this.dispatchEvent(new Event("keychosen"));
      return;
    }

    const card = event.target.closest("button");
    if (card !== null) {
      this.dispatchEvent(new CustomEvent("genrechosen", { detail: card.dataset.genreId }));
    }
  }

  show() {
    this.#updateAvailability();
    this.#updateRecords();
    this.#screen.hidden = false;
  }

  hide() {
    this.#screen.hidden = true;
  }

  showLoading(genreId) {
    for (const card of this.#grid.children) {
      const isLoading = card.dataset.genreId === genreId;
      card.classList.toggle("loading", isLoading);
      card.setAttribute("aria-busy", String(isLoading));
    }
  }

  hideLoading() {
    for (const card of this.#grid.children) {
      card.classList.remove("loading");
      card.setAttribute("aria-busy", "false");
    }
  }

  showMessage(message) {
    this.#message.textContent = message;
  }

  #createCards() {
    const summaries = this.#catalog.getGenreSummaries();
    for (let order = 0; order < summaries.length; order++) {
      const card = this.#createCard(summaries[order], order);
      this.#grid.append(card);
    }
  }

  #createCard(summary, order) {
    const card = document.createElement("button");
    const name = document.createElement("span");
    const record = document.createElement("small");
    const covers = document.createElement("span");
    card.type = "button";
    card.className = "genre-card";
    card.dataset.genreId = summary.id;
    card.style.setProperty("--order", order);
    const isSeasonal = summary.season !== undefined;
    const isFeatured = isSeasonal || HomeScreen.#FEATURED_GENRE_IDS.includes(summary.id);
    card.classList.toggle("featured", isFeatured);
    name.className = "genre-name";
    name.textContent = language.getGenreName(summary);
    covers.className = "genre-covers";
    for (const coverUrl of summary.coverUrls) {
      const cover = this.#createCover(coverUrl);
      covers.append(cover);
    }

    card.append(name, record, covers);
    this.#recordLabels.set(summary.id, record);
    return card;
  }

  #createCover(coverUrl) {
    const cover = document.createElement("img");
    cover.crossOrigin = "anonymous";
    cover.alt = "";
    cover.loading = "lazy";
    cover.src = coverUrl.replace("400x400bb", "160x160bb");
    return cover;
  }

  #tintCard(cover) {
    if (cover.nextElementSibling !== null) {
      return;
    }

    const card = cover.closest("button");
    const palette = this.#paletteReader.readImage(cover);
    card.style.setProperty("--card-tone", palette.tones[0]);
    card.style.setProperty("--card-tone-end", palette.tones[1]);
  }

  #updateAvailability() {
    for (const card of this.#grid.children) {
      card.hidden = !this.#catalog.isGenreAvailable(card.dataset.genreId);
    }

    this.#tempoButton.hidden = this.#catalog.getGroupGenres("tempo").length === 0;
    this.#keyButton.hidden = this.#catalog.getGroupGenres("key").length === 0;
  }

  #updateRecords() {
    for (const [genreId, label] of this.#recordLabels) {
      const record = this.#records.getRecord(this.#catalog.getRecordId(genreId));
      label.textContent = record > 0 ? `${language.pick("Рекорд", "Record")} ${record}` : "";
    }
  }
}
