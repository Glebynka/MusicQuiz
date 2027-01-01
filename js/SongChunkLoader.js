"use strict";

const SONG_CHUNKS = {};

class SongChunkLoader {
  #version;

  constructor(version) {
    this.#version = version;
  }

  async load(genreId) {
    const script = document.createElement("script");
    const loading = Promise.withResolvers();
    script.addEventListener("load", loading.resolve);
    script.addEventListener("error", loading.reject);
    script.src = `songs/${genreId}.js?version=${this.#version}`;
    document.head.append(script);
    try {
      await loading.promise;
    } finally {
      script.remove();
    }

    const songs = SONG_CHUNKS[genreId];
    delete SONG_CHUNKS[genreId];
    return songs;
  }
}
