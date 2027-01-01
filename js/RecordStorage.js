"use strict";

class RecordStorage {
  static #STORAGE_KEY = "music-quiz-records";

  #records;

  constructor() {
    const storedRecords = localStorage.getItem(RecordStorage.#STORAGE_KEY);
    this.#records = JSON.parse(storedRecords) ?? {};
  }

  getRecord(genreId) {
    return this.#records[genreId] ?? 0;
  }

  saveIfBetter(genreId, score) {
    const currentRecord = this.getRecord(genreId);
    if (score <= currentRecord) {
      return false;
    }

    this.#records[genreId] = score;
    const serializedRecords = JSON.stringify(this.#records);
    localStorage.setItem(RecordStorage.#STORAGE_KEY, serializedRecords);
    return true;
  }
}
