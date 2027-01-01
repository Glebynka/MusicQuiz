"use strict";

class TempoPicker extends EventTarget {
  static #GROUP = "tempo";

  #screen = document.getElementById("tempo-screen");
  #slider = document.getElementById("tempo-slider");
  #pulse = document.getElementById("tempo-pulse");
  #number = document.getElementById("tempo-number");
  #details = document.getElementById("tempo-details");
  #startButton = document.getElementById("tempo-start");
  #genres = [];
  #catalog;
  #tonePlayer;

  constructor(catalog, tonePlayer) {
    super();
    this.#tonePlayer = tonePlayer;
    this.#catalog = catalog;
    this.#slider.addEventListener("input", this);
    this.#pulse.addEventListener("click", this);
    this.#startButton.addEventListener("click", this);
  }

  handleEvent(event) {
    if (event.currentTarget === this.#startButton) {
      const genre = this.#getSelectedGenre();
      this.dispatchEvent(new CustomEvent("genrechosen", { detail: genre.id }));
      return;
    }

    this.#renderSelection();
    this.#playSelection();
  }

  show() {
    this.#updateGenres();
    this.#renderSelection();
    this.#screen.hidden = false;
    this.#playSelection();
  }

  hide() {
    this.#screen.hidden = true;
    this.#tonePlayer.stop();
  }

  #updateGenres() {
    const previousCount = this.#genres.length;
    this.#genres = this.#catalog.getGroupGenres(TempoPicker.#GROUP);
    this.#slider.max = this.#genres.length - 1;
    if (this.#genres.length !== previousCount) {
      this.#slider.value = Math.floor(this.#genres.length / 2);
    }
  }

  #playSelection() {
    const genre = this.#getSelectedGenre();
    this.#tonePlayer.playMetronome(genre.tempo);
    for (const animation of this.#pulse.getAnimations()) {
      animation.currentTime = 0;
    }
  }

  #getSelectedGenre() {
    return this.#genres[this.#slider.valueAsNumber];
  }

  #renderSelection() {
    const genre = this.#getSelectedGenre();
    const lastIndex = Math.max(1, this.#genres.length - 1);
    const share = this.#slider.valueAsNumber / lastIndex;
    this.#number.textContent = genre.tempo;
    this.#details.textContent = `${genre.name}, ${language.pick("песен", "songs")}: ${genre.songCount}`;
    this.#slider.setAttribute("aria-valuetext", genre.name);
    this.#slider.style.setProperty("--volume", `${share * 100}%`);
    this.#pulse.style.setProperty("--beat", `${60 / genre.tempo}s`);
  }
}
