"use strict";

class VolumeControl {
  static #STORAGE_KEY = "music-quiz-volume";
  static #DEFAULT_VOLUME = "70";

  #slider = document.getElementById("volume");
  #players;

  constructor(players) {
    this.#players = players;
    this.#slider.value = localStorage.getItem(VolumeControl.#STORAGE_KEY) ?? VolumeControl.#DEFAULT_VOLUME;
    this.#slider.addEventListener("input", this);
    this.#applyVolume();
  }

  handleEvent() {
    this.#applyVolume();
    localStorage.setItem(VolumeControl.#STORAGE_KEY, this.#slider.value);
  }

  #applyVolume() {
    const volumeShare = this.#slider.valueAsNumber / 100;
    for (const player of this.#players) {
      player.setVolume(volumeShare);
    }
    this.#slider.style.setProperty("--volume", `${this.#slider.value}%`);
  }
}
