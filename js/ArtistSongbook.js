"use strict";

class ArtistSongbook {
  static #CHUNK_ID = "artist-songbook";

  #chunkLoader;

  constructor(chunkLoader) {
    this.#chunkLoader = chunkLoader;
  }

  async loadOtherSongs(songs) {
    const songsByArtist = await this.#chunkLoader.load(ArtistSongbook.#CHUNK_ID);
    const usedKeys = new Set();
    const artistIds = new Set();
    for (const song of songs) {
      if (song.source === undefined) {
        const songKey = this.#createSongKey(song.artistId, song.title);
        usedKeys.add(songKey);
        artistIds.add(song.artistId);
      }
    }

    const otherSongs = [];
    for (const artistId of artistIds) {
      for (const { id, title, artist } of songsByArtist[artistId] ?? []) {
        const songKey = this.#createSongKey(artistId, title);
        if (!usedKeys.has(songKey)) {
          usedKeys.add(songKey);
          otherSongs.push({ id, title, artist, artistId });
        }
      }
    }

    return otherSongs;
  }

  #createSongKey(artistId, title) {
    const titleWithoutNotes = title.replace(/(?<=\S)\s*[(\[].*$/u, "").replace(/\s+-\s+.*$/u, "");
    const plainTitle = titleWithoutNotes.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
    return `${artistId}:${plainTitle}`;
  }
}
