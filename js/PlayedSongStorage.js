"use strict";

class PlayedSongStorage {
  static #STORAGE_KEY = "music-quiz-played-songs";
  static #SONG_LIMIT = 20000;

  #songIds;

  constructor() {
    const storedSongIds = localStorage.getItem(PlayedSongStorage.#STORAGE_KEY) ?? "[]";
    this.#songIds = new Set(JSON.parse(storedSongIds));
  }

  selectUnplayed(songs) {
    const unplayedSongs = [];
    for (const song of songs) {
      const isPlayed = this.#songIds.has(song.id);
      if (!isPlayed) {
        unplayedSongs.push(song);
      }
    }

    return unplayedSongs;
  }

  rememberSong(song) {
    this.#songIds.add(song.id);
    if (this.#songIds.size > PlayedSongStorage.#SONG_LIMIT) {
      const [oldestSongId] = this.#songIds;
      this.#songIds.delete(oldestSongId);
    }

    this.#save();
  }

  forgetSongs(songs) {
    for (const song of songs) {
      this.#songIds.delete(song.id);
    }

    this.#save();
  }

  #save() {
    const serializedSongIds = JSON.stringify([...this.#songIds]);
    localStorage.setItem(PlayedSongStorage.#STORAGE_KEY, serializedSongIds);
  }
}
