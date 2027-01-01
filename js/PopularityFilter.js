"use strict";

class PopularityFilter {
  static #STORAGE_KEY = "music-quiz-popularity";
  static #OPTIONS = Object.freeze(["10", "20", "50", "100"]);
  static #EASIEST_OPTION = "10";
  static #DEFAULT_OPTION = "50";

  #selectedOption;

  constructor() {
    const storedOption = localStorage.getItem(PopularityFilter.#STORAGE_KEY);
    const isKnownOption = PopularityFilter.#OPTIONS.includes(storedOption);
    this.#selectedOption = isKnownOption ? storedOption : PopularityFilter.#DEFAULT_OPTION;
  }

  get selectedOption() {
    return this.#selectedOption;
  }

  get isEasiest() {
    return this.#selectedOption === PopularityFilter.#EASIEST_OPTION;
  }

  selectOptionAndSave(option) {
    this.#selectedOption = option;
    localStorage.setItem(PopularityFilter.#STORAGE_KEY, option);
  }

  selectPopularSongs(songs) {
    const songLimit = Number(this.#selectedOption);
    const songCounts = new Map();
    const popularSongs = [];
    for (const song of songs) {
      const songCount = songCounts.get(song.artistId) ?? 0;
      if (songCount < songLimit) {
        popularSongs.push(song);
      }

      songCounts.set(song.artistId, songCount + 1);
    }

    return popularSongs;
  }
}
