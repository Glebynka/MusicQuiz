"use strict";

const GuessKind = Object.freeze({
  SONG: "song",
  ARTIST: "artist",
  SOURCE: "source"
});

class SongCatalog {
  static #MODERN_AGE_YEARS = 5;
  static #MODERN_PROBABILITY = 0.5;
  static #TOP_GENRE_IDS = Object.freeze(["memes", "games", "movies", "series"]);
  static #SUGGESTION_LIMIT = 20;
  static #NAME_SUGGESTION_LIMIT = 2;
  static #MIX_ID = "mix";
  static #MIX_GENRE_COUNT = 4;
  static #SOURCE_ANSWER = "source";

  #genres = [];
  #seasonalGenres = [];
  #groupGenres = [];
  #chunkLoader;
  #genreName = "";
  #isSourceAnswer = false;
  #songs = [];
  #guessSongs = [];
  #artistGuesses = [];
  #sourceGuesses = [];
  #unplayedSongs = [];
  #usedArtistIds = new Set();
  #playedSongStorage;
  #updatedSongStorage;
  #artistSongbook;
  #regionFilter;
  #popularityFilter;
  #updatableGenres = [];

  constructor(genres, chunkLoader, seasonCalendar, playedSongStorage, updatedSongStorage, artistSongbook, regionFilter, popularityFilter) {
    this.#chunkLoader = chunkLoader;
    this.#playedSongStorage = playedSongStorage;
    this.#updatedSongStorage = updatedSongStorage;
    this.#artistSongbook = artistSongbook;
    this.#regionFilter = regionFilter;
    this.#popularityFilter = popularityFilter;
    const today = new Date();
    for (const genre of genres) {
      if (genre.group !== undefined) {
        this.#groupGenres.push(genre);
      } else if (genre.season === undefined) {
        this.#genres.push(genre);
      } else if (seasonCalendar.isActive(genre.season, today)) {
        this.#seasonalGenres.push(genre);
      }
    }
  }

  get genreName() {
    return this.#genreName;
  }

  get isSourceAnswer() {
    return this.#isSourceAnswer;
  }

  getGroupGenres(group) {
    const genres = [];
    for (const genre of this.#groupGenres) {
      if (genre.group === group && this.#regionFilter.hasEnoughArtists(genre)) {
        const songCount = this.#regionFilter.countSongs(genre);
        genres.push({ ...genre, songCount });
      }
    }

    return genres;
  }

  isGenreAvailable(genreId) {
    if (genreId === SongCatalog.#MIX_ID) {
      return true;
    }

    const [genre] = this.#findGenres(genreId);
    return this.#regionFilter.hasEnoughArtists(genre);
  }

  getRecordId(genreId) {
    const recordParts = [genreId];
    const isMix = genreId === SongCatalog.#MIX_ID;
    const isRegionChosen = this.#regionFilter.selectedOption !== MusicRegion.MIXED;
    if (isRegionChosen && (isMix || !this.#isWholeGenreIncluded(genreId))) {
      recordParts.push(this.#regionFilter.selectedOption);
    }

    const hasPopularityChoice = isMix || this.#hasPopularityChoice(genreId);
    if (hasPopularityChoice && !this.#popularityFilter.isEasiest) {
      recordParts.push(this.#popularityFilter.selectedOption);
    }

    return recordParts.join(":");
  }

  getGenreSummaries() {
    const mixCovers = [];
    for (const genre of this.#pickMixGenres(SongCatalog.#MIX_GENRE_COUNT - 1)) {
      mixCovers.push(genre.coverUrls[0]);
    }

    const mixSummary = { id: SongCatalog.#MIX_ID, name: language.pick("Микс случайных жанров", "Random genre mix"), coverUrls: mixCovers };
    const topGenres = [];
    const otherGenres = [];
    for (const genre of this.#genres) {
      const isTop = SongCatalog.#TOP_GENRE_IDS.includes(genre.id);
      const targetGenres = isTop ? topGenres : otherGenres;
      targetGenres.push(genre);
    }

    return [...topGenres, ...this.#seasonalGenres, mixSummary, ...otherGenres];
  }

  async selectGenre(genreId) {
    const genres = this.#findGenres(genreId);
    const names = [];
    const chunkLoads = [];
    for (const genre of genres) {
      names.push(language.getGenreName(genre));
      chunkLoads.push(this.loadSongs(genre.id));
    }

    const chunks = await Promise.all(chunkLoads);
    const uniqueSongs = new Map();
    for (const song of this.#selectPopularSongs(genres, chunks)) {
      uniqueSongs.set(song.id, song);
    }

    const songs = this.#regionFilter.selectSongs([...uniqueSongs.values()]);
    const otherSongs = await this.#artistSongbook.loadOtherSongs(songs);

    this.#updatableGenres = this.#selectUpdatableGenres(genres, chunks);
    this.#genreName = names.join(", ");
    this.#isSourceAnswer = genres.every(this.#hasSourceAnswer);
    this.#usedArtistIds.clear();
    this.#songs = songs;
    this.#guessSongs = [...songs, ...otherSongs].sort(this.#compareByTitle);
    this.#unplayedSongs = this.#playedSongStorage.selectUnplayed(this.#songs);
    this.#artistGuesses = this.#createArtistGuesses();
    this.#sourceGuesses = this.#createSourceGuesses();
  }

  getUpdatableGenres() {
    return [...this.#updatableGenres];
  }

  getArtistGenres() {
    const artistGenres = [];
    for (const genre of this.#genres) {
      const isSuitable = this.#isArtistBased(genre) && this.#regionFilter.hasEnoughArtists(genre);
      if (isSuitable) {
        artistGenres.push({ id: genre.id, name: language.getGenreName(genre) });
      }
    }

    return artistGenres;
  }

  async loadSongs(genreId) {
    const updatedSongs = await this.#updatedSongStorage.findSongs(genreId);
    return updatedSongs ?? await this.#chunkLoader.load(genreId);
  }

  #selectUpdatableGenres(genres, chunks) {
    const updatableGenres = [];
    for (let genreIndex = 0; genreIndex < genres.length; genreIndex++) {
      const genre = genres[genreIndex];
      const songs = chunks[genreIndex];
      const isArtistBased = this.#isArtistBased(genre);
      if (isArtistBased) {
        updatableGenres.push({ id: genre.id, songs });
      }
    }

    return updatableGenres;
  }

  takeRandomSong() {
    const availableSongs = this.#findAvailableSongs();
    const candidates = this.#selectCandidates(availableSongs);
    const song = this.#pickRandom(candidates);
    const unplayedIndex = this.#unplayedSongs.indexOf(song);
    this.#unplayedSongs.splice(unplayedIndex, 1);
    this.#usedArtistIds.add(song.artistId);
    this.#playedSongStorage.rememberSong(song);
    return song;
  }

  pickCoversExcept(excludedSong, coverCount) {
    const availableCovers = new Set();
    for (const song of this.#songs) {
      availableCovers.add(song.coverUrl);
    }

    availableCovers.delete(excludedSong.coverUrl);
    return this.#pickRandomItems(availableCovers, coverCount);
  }

  findSuggestions(query) {
    const queryWords = this.#splitIntoWords(query);
    if (queryWords.length === 0) {
      return [];
    }

    if (this.#isSourceAnswer) {
      return this.#findNames(this.#sourceGuesses, queryWords, SongCatalog.#SUGGESTION_LIMIT);
    }

    const nameLimit = SongCatalog.#NAME_SUGGESTION_LIMIT;
    const sources = this.#findNames(this.#sourceGuesses, queryWords, nameLimit);
    const artists = this.#findNames(this.#artistGuesses, queryWords, nameLimit);
    const songLimit = SongCatalog.#SUGGESTION_LIMIT - sources.length - artists.length;
    const songs = this.#findSongs(queryWords, songLimit);
    return [...sources, ...artists, ...songs];
  }

  #findNames(guesses, queryWords, limit) {
    const matches = [];
    for (const guess of guesses) {
      const isMatch = this.#matchesAllWords(guess.title, queryWords);
      if (isMatch && matches.length < limit) {
        matches.push(guess);
      }
    }

    return matches;
  }

  #compareByTitle(firstSong, secondSong) {
    return firstSong.title.localeCompare(secondSong.title);
  }

  #findSongs(queryWords, limit) {
    const matches = [];
    for (const song of this.#guessSongs) {
      const isMatch = this.#matchesAllWords(`${song.title} ${song.artist} ${song.source ?? ""}`, queryWords);
      if (isMatch && matches.length < limit) {
        matches.push(this.#createSongGuess(song));
      }
    }

    return matches;
  }

  #createSongGuess(song) {
    return {
      kind: GuessKind.SONG,
      title: song.title,
      subtitle: song.source === undefined ? song.artist : language.getSourceName(song.source),
      songId: song.id,
      artistId: song.artistId,
      source: song.source
    };
  }

  #createArtistGuesses() {
    const names = new Map();
    for (const song of this.#songs) {
      const knownName = names.get(song.artistId);
      if (knownName === undefined || song.artist.length < knownName.length) {
        names.set(song.artistId, song.artist);
      }
    }

    const guesses = [];
    for (const [artistId, title] of names) {
      guesses.push({ kind: GuessKind.ARTIST, title, subtitle: language.pick("Только артист", "Artist only"), artistId });
    }

    return guesses;
  }

  #createSourceGuesses() {
    const sources = new Set();
    for (const song of this.#songs) {
      if (song.source !== undefined) {
        sources.add(song.source);
      }
    }

    const subtitle = this.#isSourceAnswer ? language.pick("Мем", "Meme") : language.pick("Откуда эта музыка", "Where the music is from");
    const guesses = [];
    for (const source of sources) {
      guesses.push({ kind: GuessKind.SOURCE, title: language.getSourceName(source), subtitle, source });
    }

    return guesses;
  }

  #selectPopularSongs(genres, chunks) {
    const popularSongs = [];
    for (let genreIndex = 0; genreIndex < genres.length; genreIndex++) {
      const songs = chunks[genreIndex];
      const isArtistBased = this.#isArtistBased(genres[genreIndex]);
      const selectedSongs = isArtistBased ? this.#popularityFilter.selectPopularSongs(songs) : songs;
      popularSongs.push(...selectedSongs);
    }

    return popularSongs;
  }

  #isArtistBased(genre) {
    return genre.season === undefined && genre.group === undefined && genre.isFixed === undefined && genre.hasSources === undefined;
  }

  #hasPopularityChoice(genreId) {
    const [genre] = this.#findGenres(genreId);
    return this.#isArtistBased(genre);
  }

  #isWholeGenreIncluded(genreId) {
    const [genre] = this.#findGenres(genreId);
    return this.#regionFilter.isWholeGenreIncluded(genre);
  }

  #hasSourceAnswer(genre) {
    return genre.answer === SongCatalog.#SOURCE_ANSWER;
  }

  #pickMixGenres(count) {
    const mixGenres = [];
    for (const genre of this.#genres) {
      const isSuitable = !this.#hasSourceAnswer(genre) && this.#regionFilter.hasEnoughArtists(genre);
      if (isSuitable) {
        mixGenres.push(genre);
      }
    }

    return this.#pickRandomItems(mixGenres, count);
  }

  #findAvailableSongs() {
    const unplayedSongs = this.#selectNewArtistSongs(this.#unplayedSongs);
    if (unplayedSongs.length > 0) {
      return unplayedSongs;
    }

    const playedSongs = this.#selectNewArtistSongs(this.#songs);
    if (playedSongs.length > 0) {
      this.#restoreSongs(playedSongs);
      return playedSongs;
    }

    if (this.#unplayedSongs.length === 0) {
      this.#restoreSongs(this.#songs);
    }

    return this.#unplayedSongs;
  }

  #selectNewArtistSongs(songs) {
    const newArtistSongs = [];
    for (const song of songs) {
      if (!this.#usedArtistIds.has(song.artistId)) {
        newArtistSongs.push(song);
      }
    }

    return newArtistSongs;
  }

  #restoreSongs(songs) {
    this.#playedSongStorage.forgetSongs(songs);
    this.#unplayedSongs.push(...songs);
  }

  #selectCandidates(availableSongs) {
    const modernSongs = this.#selectModernSongs(availableSongs);
    const shouldPickModern = Math.random() < SongCatalog.#MODERN_PROBABILITY;
    if (shouldPickModern && modernSongs.length > 0) {
      return modernSongs;
    }

    return availableSongs;
  }

  #selectModernSongs(songs) {
    const currentYear = new Date().getFullYear();
    const oldestModernYear = currentYear - SongCatalog.#MODERN_AGE_YEARS;
    const modernSongs = [];
    for (const song of songs) {
      if (song.releaseYear >= oldestModernYear) {
        modernSongs.push(song);
      }
    }

    return modernSongs;
  }

  #findGenres(genreId) {
    if (genreId === SongCatalog.#MIX_ID) {
      return this.#pickMixGenres(SongCatalog.#MIX_GENRE_COUNT);
    }

    for (const genre of [...this.#seasonalGenres, ...this.#genres, ...this.#groupGenres]) {
      if (genre.id === genreId) {
        return [genre];
      }
    }

    throw new Error(`Неизвестный жанр: ${genreId}`);
  }

  #pickRandomItems(items, count) {
    const availableItems = [...items];
    const pickedItems = [];
    while (pickedItems.length < count && availableItems.length > 0) {
      const index = Math.floor(Math.random() * availableItems.length);
      const [item] = availableItems.splice(index, 1);
      pickedItems.push(item);
    }

    return pickedItems;
  }

  #pickRandom(items) {
    const index = Math.floor(Math.random() * items.length);
    return items[index];
  }

  #matchesAllWords(text, queryWords) {
    const textWords = this.#splitIntoWords(text);
    const spacedText = textWords.join(" ");
    const compactText = textWords.join("");
    for (const word of queryWords) {
      if (!spacedText.includes(word) && !compactText.includes(word)) {
        return false;
      }
    }

    return true;
  }

  #splitIntoWords(text) {
    const normalizedText = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return normalizedText.match(/[\p{L}\p{N}]+/gu) ?? [];
  }
}
