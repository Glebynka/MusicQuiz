"use strict";

const MusicRegion = Object.freeze({
  FOREIGN: "foreign",
  MIXED: "mixed",
  RUSSIAN: "russian"
});

class RegionFilter {
  static #STORAGE_KEY = "music-quiz-region";
  static #MINIMUM_ARTIST_COUNT = 10;

  #russianArtistIds;
  #region;

  constructor(russianArtistIds) {
    this.#russianArtistIds = new Set(russianArtistIds);
    const storedRegion = localStorage.getItem(RegionFilter.#STORAGE_KEY);
    const isKnownRegion = Object.values(MusicRegion).includes(storedRegion);
    this.#region = isKnownRegion ? storedRegion : language.pick(MusicRegion.MIXED, MusicRegion.FOREIGN);
  }

  get selectedOption() {
    return this.#region;
  }

  selectOptionAndSave(option) {
    this.#region = option;
    localStorage.setItem(RegionFilter.#STORAGE_KEY, option);
  }

  hasEnoughArtists(genre) {
    if (this.#region === MusicRegion.MIXED) {
      return true;
    }

    return genre.regions[this.#region].artistCount >= RegionFilter.#MINIMUM_ARTIST_COUNT;
  }

  isWholeGenreIncluded(genre) {
    return this.countSongs(genre) === this.#countAllSongs(genre);
  }

  countSongs(genre) {
    if (this.#region === MusicRegion.MIXED) {
      return this.#countAllSongs(genre);
    }

    return genre.regions[this.#region].songCount;
  }

  selectSongs(songs) {
    if (this.#region === MusicRegion.MIXED) {
      return songs;
    }

    const isRussianRegion = this.#region === MusicRegion.RUSSIAN;
    const selectedSongs = [];
    for (const song of songs) {
      const isRussianSong = this.#russianArtistIds.has(song.artistId);
      if (isRussianSong === isRussianRegion) {
        selectedSongs.push(song);
      }
    }

    return selectedSongs;
  }

  #countAllSongs(genre) {
    return genre.regions.foreign.songCount + genre.regions.russian.songCount;
  }
}
