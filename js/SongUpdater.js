"use strict";

class SongUpdater extends EventTarget {
  static #ARTISTS_PER_REQUEST = 10;
  static #NEW_SONGS_PER_ARTIST = 30;
  static #PAUSE_MILLISECONDS = 3000;
  static #COVER_SIZE = "400x400bb.jpg";
  static #EXCLUDED_TITLE = /([([]|\s-\s).*\b(live|remix|mix|karaoke|instrumental|acoustic|sped up|slowed|demo|commentary|cover|a cappella|reprise|orchestral)\b|\b(christmas|xmas|santa|navidad|interlude|skit)\b/i;

  #client;
  #storage;
  #isUpdating = false;

  constructor(client, storage) {
    super();
    this.#client = client;
    this.#storage = storage;
  }

  get isUpdating() {
    return this.#isUpdating;
  }

  async selectOutdatedGenres(genres) {
    const outdatedGenres = [];
    for (const genre of genres) {
      const isFresh = await this.#storage.isFresh(genre.id);
      if (!isFresh) {
        outdatedGenres.push(genre);
      }
    }

    return outdatedGenres;
  }

  async updateGenres(genres, cancellationSignal) {
    this.#isUpdating = true;
    try {
      return await this.#updateAndSaveGenres(genres, cancellationSignal);
    } finally {
      this.#isUpdating = false;
    }
  }

  async #updateAndSaveGenres(genres, cancellationSignal) {
    const songGroups = genres.map(this.#groupSongsByArtist, this);
    const artistIds = this.#collectArtistIds(songGroups);
    const tracksByArtist = await this.#loadTracks(artistIds, cancellationSignal);
    let newSongCount = 0;
    for (let genreIndex = 0; genreIndex < genres.length; genreIndex++) {
      const oldSongs = genres[genreIndex].songs;
      const updatedSongs = this.#createUpdatedSongs(songGroups[genreIndex], tracksByArtist);
      await this.#storage.saveSongs(genres[genreIndex].id, updatedSongs);
      newSongCount += this.#countNewSongs(oldSongs, updatedSongs);
    }

    return newSongCount;
  }

  #groupSongsByArtist(genre) {
    return Map.groupBy(genre.songs, this.#getArtistId);
  }

  #getArtistId(song) {
    return song.artistId;
  }

  #collectArtistIds(songGroups) {
    const artistIds = new Set();
    for (const songsByArtist of songGroups) {
      for (const artistId of songsByArtist.keys()) {
        artistIds.add(artistId);
      }
    }

    return [...artistIds];
  }

  async #loadTracks(artistIds, cancellationSignal) {
    const tracks = [];
    this.#reportProgress(0, artistIds.length);
    for (let startIndex = 0; startIndex < artistIds.length; startIndex += SongUpdater.#ARTISTS_PER_REQUEST) {
      if (startIndex > 0) {
        await this.#pause(cancellationSignal);
      }

      const endIndex = Math.min(startIndex + SongUpdater.#ARTISTS_PER_REQUEST, artistIds.length);
      const requestedIds = artistIds.slice(startIndex, endIndex);
      const loadedTracks = await this.#client.findPopularTracks(requestedIds, cancellationSignal);
      tracks.push(...loadedTracks);
      this.#reportProgress(endIndex, artistIds.length);
    }

    return Map.groupBy(tracks, this.#getArtistId);
  }

  async #pause(cancellationSignal) {
    cancellationSignal.throwIfAborted();
    const pause = Promise.withResolvers();
    const timeoutId = setTimeout(pause.resolve, SongUpdater.#PAUSE_MILLISECONDS);
    cancellationSignal.addEventListener("abort", pause.reject);
    try {
      await pause.promise;
    } finally {
      clearTimeout(timeoutId);
      cancellationSignal.removeEventListener("abort", pause.reject);
    }
  }

  #reportProgress(completedCount, totalCount) {
    const detail = { completedCount, totalCount };
    this.dispatchEvent(new CustomEvent("updateprogress", { detail }));
  }

  #createUpdatedSongs(songsByArtist, tracksByArtist) {
    const updatedSongs = [];
    for (const [artistId, oldSongs] of songsByArtist) {
      const loadedSongs = this.#createSuitableSongs(tracksByArtist.get(artistId) ?? []);
      const refreshedSongs = this.#refreshSongs(oldSongs, loadedSongs);
      const newSongs = this.#pickNewSongs(oldSongs, loadedSongs);
      updatedSongs.push(...refreshedSongs, ...newSongs);
    }

    return updatedSongs;
  }

  #createSuitableSongs(tracks) {
    const songs = [];
    for (const track of tracks) {
      const isSuitable = this.#isSuitable(track);
      if (isSuitable) {
        songs.push(this.#createSong(track));
      }
    }

    return songs;
  }

  #refreshSongs(oldSongs, loadedSongs) {
    const loadedSongsById = new Map();
    for (const song of loadedSongs) {
      loadedSongsById.set(song.id, song);
    }

    const refreshedSongs = [];
    for (const song of oldSongs) {
      refreshedSongs.push(loadedSongsById.get(song.id) ?? song);
    }

    return refreshedSongs;
  }

  #pickNewSongs(oldSongs, loadedSongs) {
    const usedTitles = new Set();
    for (const song of oldSongs) {
      usedTitles.add(this.#createTitleKey(song.title));
    }

    const newSongs = [];
    for (const song of loadedSongs) {
      const titleKey = this.#createTitleKey(song.title);
      const isNew = !usedTitles.has(titleKey);
      if (isNew && newSongs.length < SongUpdater.#NEW_SONGS_PER_ARTIST) {
        usedTitles.add(titleKey);
        newSongs.push(song);
      }
    }

    return newSongs;
  }

  #createTitleKey(title) {
    const titleWithoutNotes = title.replace(/\s*[([].*$/, "").replace(/\s+-\s+.*$/, "");
    return titleWithoutNotes.trim().toLowerCase();
  }

  #isSuitable(track) {
    const isPlayable = track.kind === "song" && Boolean(track.previewUrl) && Boolean(track.releaseDate);
    return isPlayable && !SongUpdater.#EXCLUDED_TITLE.test(track.trackName);
  }

  #createSong(track) {
    const releaseDate = new Date(track.releaseDate);
    return {
      id: track.trackId,
      title: track.trackName,
      artist: track.artistName,
      artistId: track.artistId,
      releaseYear: releaseDate.getFullYear(),
      coverUrl: track.artworkUrl100.replace(/100x100bb\.\w+$/, SongUpdater.#COVER_SIZE),
      previewUrl: track.previewUrl,
      storeUrl: track.trackViewUrl.replace(/&uo=\d+$/, "")
    };
  }

  #countNewSongs(oldSongs, updatedSongs) {
    const oldSongIds = new Set();
    for (const song of oldSongs) {
      oldSongIds.add(song.id);
    }

    let newSongCount = 0;
    for (const song of updatedSongs) {
      if (!oldSongIds.has(song.id)) {
        newSongCount++;
      }
    }

    return newSongCount;
  }
}
