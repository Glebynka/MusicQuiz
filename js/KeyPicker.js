"use strict";

class KeyPicker extends EventTarget {
  static #GROUP = "key";
  static #NOTES = Object.freeze(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]);

  #screen = document.getElementById("key-screen");
  #circle = document.getElementById("key-circle");
  #majorButton = document.getElementById("key-major");
  #minorButton = document.getElementById("key-minor");
  #name = document.getElementById("key-name");
  #details = document.getElementById("key-details");
  #startButton = document.getElementById("key-start");
  #catalog;
  #tonePlayer;
  #genres = new Map();
  #note = "A";
  #isMinor = true;

  constructor(catalog, tonePlayer) {
    super();
    this.#tonePlayer = tonePlayer;
    this.#catalog = catalog;
    this.#createNotes();
    this.#circle.addEventListener("click", this);
    this.#majorButton.addEventListener("click", this);
    this.#minorButton.addEventListener("click", this);
    this.#startButton.addEventListener("click", this);
  }

  handleEvent(event) {
    switch (event.currentTarget) {
      case this.#circle:
        if (event.target.dataset.note === undefined) {
          return;
        }

        this.#note = event.target.dataset.note;
        break;
      case this.#majorButton:
        this.#isMinor = false;
        break;
      case this.#minorButton:
        this.#isMinor = true;
        break;
      case this.#startButton:
        this.#startSelectedGenre();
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
    this.#genres.clear();
    for (const genre of this.#catalog.getGroupGenres(KeyPicker.#GROUP)) {
      this.#genres.set(genre.key, genre);
    }
  }

  #playSelection() {
    const noteIndex = KeyPicker.#NOTES.indexOf(this.#note);
    this.#tonePlayer.playCadence(noteIndex, this.#isMinor);
  }

  #createNotes() {
    for (let index = 0; index < KeyPicker.#NOTES.length; index++) {
      const note = KeyPicker.#NOTES[index];
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.note = note;
      button.textContent = note.replace("#", "♯");
      button.style.setProperty("--angle", `${index * 30}deg`);
      this.#circle.append(button);
    }
  }

  #startSelectedGenre() {
    const genre = this.#getSelectedGenre();
    this.dispatchEvent(new CustomEvent("genrechosen", { detail: genre.id }));
  }

  #getSelectedGenre() {
    const suffix = this.#isMinor ? "m" : "";
    return this.#genres.get(`${this.#note}${suffix}`);
  }

  #renderSelection() {
    const genre = this.#getSelectedGenre();
    const isAvailable = genre !== undefined;
    this.#name.textContent = isAvailable ? language.getGenreName(genre) : language.pick("Мало песен", "Too few songs");
    this.#details.textContent = isAvailable ? `${language.pick("Песен", "Songs")}: ${genre.songCount}` : language.pick("Выбери другую ноту или лад", "Pick another note or mode");
    this.#startButton.disabled = !isAvailable;
    this.#majorButton.setAttribute("aria-pressed", String(!this.#isMinor));
    this.#minorButton.setAttribute("aria-pressed", String(this.#isMinor));
    for (const button of this.#circle.querySelectorAll("button")) {
      const isSelected = button.dataset.note === this.#note;
      button.setAttribute("aria-pressed", String(isSelected));
    }
  }
}
