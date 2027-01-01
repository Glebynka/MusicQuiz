"use strict";

class HintProvider {
  static #ENCYCLOPEDIA_URL = `https://${language.locale}.wikipedia.org/w/api.php`;
  static #REQUEST_TIMEOUT = 6000;
  static #MINIMUM_MASKED_WORD_LENGTH = 3;
  static #MINIMUM_INFLECTED_WORD_LENGTH = 5;
  static #PAGE_LIMIT = 3;
  static #WORK_PATTERN = language.pick(/альбом|сингл|песня|композиция|фильм|список|дискография|(?<!\p{L})турн?е?(?!\p{L})/iu, /\b(?:albums?|singles?|songs?|compositions?|films?|list|discography|tours?|soundtrack)\b/iu);
  static #PERFORMER_PATTERN = language.pick(/групп|пев(?:ец|иц)|музыкант|рэп|хип-хоп|исполнител|композитор|дуэт|диджей|продюсер|квартет|трио|гитарист|пианист|оркестр|коллектив|проект|актёр|актрис|бэнд/iu, /\b(?:bands?|groups?|singers?|musicians?|rappers?|hip[- ]hop|composers?|duo|djs?|producers?|quartet|trio|guitarists?|pianists?|orchestra|ensemble|project|actors?|actress|songwriters?|vocalists?)\b/iu);

  static #DESCRIPTION_PATTERN = language.pick(/\s[—–]\s(.+?[^\s.]{3,})(?:\.(?=\s|$)|$)/su, /\s(?:is|are|was|were)\s(.+?[^\s.]{3,})(?:\.(?=\s|$)|$)/su);
  static #COMMON_WORDS = new Set(["the", "and", "for", "you", "your", "with", "from", "this", "that", "are", "was", "not", "but", "his", "her", "all", "out", "one"]);

  #factPicker;

  constructor(factPicker) {
    this.#factPicker = factPicker;
  }

  getYear(song) {
    return `${language.pick("Год выхода", "Release year")}: ${song.releaseYear}`;
  }

  getArtistLetters(song) {
    const maskedArtist = song.artist.replace(/(?<=[\p{L}\p{N}])[\p{L}\p{N}]/gu, "•");
    return `${language.pick("Исполнитель", "Artist")}: ${maskedArtist}`;
  }

  async findFact(song) {
    const knownFact = language.getFact(song);
    if (knownFact !== undefined) {
      return knownFact;
    }

    const title = this.#removeTitleNotes(song.title);
    const [songPages, artistPages] = await Promise.all([
      this.#findPages(`${title} ${song.artist} ${language.pick("песня", "song")}`),
      this.#findPages(`${song.artist} ${language.pick("музыка", "music")}`)
    ]);
    const songPage = this.#selectSongPage(songPages, title, song.artist);
    const artistPage = this.#selectArtistPage(artistPages, song.artist);
    const hiddenNames = [song.artist, title];
    if (artistPage !== null) {
      hiddenNames.push(this.#removeTitleNotes(artistPage.title));
    }

    const songFact = await this.#findInterestingFact(songPage);
    if (songFact !== null) {
      const maskedFact = this.#maskNames(songFact, hiddenNames);
      return `${language.pick("О песне", "About the song")}: ${maskedFact}`;
    }

    const artistFact = await this.#findInterestingFact(artistPage);
    if (artistFact !== null) {
      const maskedFact = this.#maskNames(artistFact, hiddenNames);
      return `${language.pick("Об артисте", "About the artist")}: ${maskedFact}`;
    }

    if (artistPage === null) {
      return null;
    }

    const description = this.#extractDescription(artistPage.extract);
    const maskedDescription = this.#maskNames(description, hiddenNames);
    return `${language.pick("Кто это", "Who it is")}: ${maskedDescription}`;
  }

  async #findInterestingFact(page) {
    if (page === null) {
      return null;
    }

    const article = await this.#loadArticle(page.pageid);
    return this.#factPicker.pickSentence(article);
  }

  #findPages(searchText) {
    return this.#requestPages({
      generator: "search",
      gsrsearch: searchText,
      gsrlimit: String(HintProvider.#PAGE_LIMIT),
      exintro: "1",
      exlimit: "max",
      exchars: "900"
    });
  }

  async #loadArticle(pageId) {
    const [page] = await this.#requestPages({ pageids: String(pageId) });
    return page?.extract ?? "";
  }

  async #requestPages(pageParameters) {
    const parameters = new URLSearchParams({
      action: "query",
      prop: "extracts",
      explaintext: "1",
      format: "json",
      formatversion: "2",
      origin: "*",
      ...pageParameters
    });
    const signal = AbortSignal.timeout(HintProvider.#REQUEST_TIMEOUT);
    const response = await fetch(`${HintProvider.#ENCYCLOPEDIA_URL}?${parameters}`, { signal });
    const answer = await response.json();
    return answer.query?.pages ?? [];
  }

  #selectSongPage(pages, title, artist) {
    const songTitle = this.#normalize(title);
    for (const page of pages) {
      const pageTitle = this.#removeTitleNotes(page.title);
      const isSameTitle = this.#normalize(pageTitle) === songTitle;
      if (isSameTitle && this.#mentionsArtist(page, artist)) {
        return page;
      }
    }

    return null;
  }

  #selectArtistPage(pages, artist) {
    for (const page of pages) {
      const description = this.#extractDescription(page.extract ?? "");
      if (this.#isAboutArtist(page, description, artist)) {
        return page;
      }
    }

    return null;
  }

  #removeTitleNotes(title) {
    return title.replace(/\s*[(\[].*$/u, "");
  }

  #isAboutArtist(page, description, artist) {
    if (description === null) {
      return false;
    }

    const openingWords = description.split(/\s+/u, 4).join(" ");
    const isAboutWork = HintProvider.#WORK_PATTERN.test(`${page.title} ${openingWords}`);
    const isAboutPerformer = HintProvider.#PERFORMER_PATTERN.test(description);
    return !isAboutWork && isAboutPerformer && this.#mentionsArtist(page, artist);
  }

  #mentionsArtist(page, artist) {
    const pageText = this.#normalize(`${page.title} ${page.extract}`);
    const artistText = this.#normalize(artist);
    return pageText.includes(artistText);
  }

  #extractDescription(extract) {
    const textWithoutInnerNotes = extract.replace(/\([^()]*\)/gu, "");
    const plainText = textWithoutInnerNotes.replace(/\([^()]*\)/gu, "");
    const match = plainText.match(HintProvider.#DESCRIPTION_PATTERN);
    if (match === null) {
      return null;
    }

    return match[1];
  }

  #maskNames(text, names) {
    let maskedText = text;
    for (const name of names) {
      maskedText = maskedText.replaceAll(name, "•••");
      const nameWords = name.match(/[\p{L}\p{N}]+/gu) ?? [];
      for (const word of nameWords) {
        maskedText = this.#maskWord(maskedText, word);
      }
    }

    return maskedText;
  }

  #maskWord(text, word) {
    if (word.length < HintProvider.#MINIMUM_MASKED_WORD_LENGTH || HintProvider.#COMMON_WORDS.has(word.toLowerCase())) {
      return text;
    }

    const isInflected = !language.isEnglish && word.length >= HintProvider.#MINIMUM_INFLECTED_WORD_LENGTH;
    const stem = isInflected ? word.slice(0, -1) : word;
    const wordPattern = new RegExp(`(?<![\\p{L}\\p{N}])${stem}${language.pick("[\\p{L}\\p{N}]*", "(?![\\p{L}\\p{N}])")}`, "giu");
    return text.replace(wordPattern, "•••");
  }

  #normalize(text) {
    const textWithoutMarks = text.normalize("NFD").replace(/\p{M}/gu, "");
    return textWithoutMarks.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
  }
}
