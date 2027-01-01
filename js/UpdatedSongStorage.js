"use strict";

class UpdatedSongStorage {
  static #DATABASE_NAME = "music-quiz";
  static #STORE_NAME = "updated-songs";
  static #OUTDATED_KEY_PREFIX = "music-quiz-songs-";
  static #FRESH_MILLISECONDS = 24 * 60 * 60 * 1000;

  #version;
  #opening = Promise.withResolvers();

  constructor(version) {
    this.#version = version;
    this.#removeOutdatedKeys();
    const request = indexedDB.open(UpdatedSongStorage.#DATABASE_NAME, 1);
    request.addEventListener("upgradeneeded", this);
    request.addEventListener("success", this);
    request.addEventListener("error", this);
  }

  handleEvent(event) {
    const request = event.target;
    switch (event.type) {
      case "upgradeneeded":
        request.result.createObjectStore(UpdatedSongStorage.#STORE_NAME);
        break;
      case "success":
        this.#opening.resolve(request.result);
        break;
      case "error":
        console.warn("Хранилище песен недоступно", request.error);
        this.#opening.resolve(null);
        break;
    }
  }

  async findSongs(genreId) {
    const update = await this.#readUpdate(genreId);
    return update === null ? null : update.songs;
  }

  async isFresh(genreId) {
    const update = await this.#readUpdate(genreId);
    return update !== null && Date.now() - update.savedAt < UpdatedSongStorage.#FRESH_MILLISECONDS;
  }

  async saveSongs(genreId, songs) {
    const database = await this.#opening.promise;
    if (database === null) {
      throw new Error("Хранилище песен недоступно");
    }

    const update = { version: this.#version, savedAt: Date.now(), songs };
    const transaction = database.transaction(UpdatedSongStorage.#STORE_NAME, "readwrite");
    const store = transaction.objectStore(UpdatedSongStorage.#STORE_NAME);
    const request = store.put(update, genreId);
    await this.#waitForResult(request);
  }

  async #readUpdate(genreId) {
    const database = await this.#opening.promise;
    if (database === null) {
      return null;
    }

    const transaction = database.transaction(UpdatedSongStorage.#STORE_NAME, "readonly");
    const store = transaction.objectStore(UpdatedSongStorage.#STORE_NAME);
    const request = store.get(genreId);
    await this.#waitForResult(request);
    const update = request.result;
    return update !== undefined && update.version === this.#version ? update : null;
  }

  #waitForResult(request) {
    const waiting = Promise.withResolvers();
    request.addEventListener("success", waiting.resolve);
    request.addEventListener("error", waiting.reject);
    return waiting.promise;
  }

  #removeOutdatedKeys() {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(UpdatedSongStorage.#OUTDATED_KEY_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  }
}
