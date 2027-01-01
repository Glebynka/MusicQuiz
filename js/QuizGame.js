"use strict";

const GuessResult = Object.freeze({
  FULL: "full",
  ARTIST_ONLY: "artist-only",
  TITLE_ONLY: "title-only",
  WRONG: "wrong"
});

class QuizGame {
  static ROUND_COUNT = 10;
  static MAXIMUM_POINTS = 1000;
  static PARTIAL_SHARE = 0.5;
  static SNIPPET_DURATIONS = Object.freeze([0.5, 1, 2, 4, 8, 15, 30]);
  static #HINT_PENALTY = 0.25;
  static #STEP_POINTS = Object.freeze([QuizGame.MAXIMUM_POINTS, 800, 600, 450, 300, 200, 100]);

  #catalog;
  #records;
  #genreId = null;
  #recordId = null;
  #song = null;
  #roundNumber = 0;
  #stepIndex = 0;
  #score = 0;
  #streak = 0;
  #correctCount = 0;
  #roundPoints = 0;
  #usedHintCount = 0;
  #isRoundFinished = false;

  constructor(catalog, records) {
    this.#catalog = catalog;
    this.#records = records;
  }

  get genreId() {
    return this.#genreId;
  }

  get genreName() {
    return this.#catalog.genreName;
  }

  get isSourceAnswer() {
    return this.#catalog.isSourceAnswer;
  }

  get song() {
    return this.#song;
  }

  get roundNumber() {
    return this.#roundNumber;
  }

  get stepIndex() {
    return this.#stepIndex;
  }

  get snippetDuration() {
    return QuizGame.SNIPPET_DURATIONS[this.#stepIndex];
  }

  get score() {
    return this.#score;
  }

  get streak() {
    return this.#streak;
  }

  get correctCount() {
    return this.#correctCount;
  }

  get roundPoints() {
    return this.#roundPoints;
  }

  get availablePoints() {
    return this.#calculatePoints(this.#stepIndex, this.#usedHintCount);
  }

  get hintCost() {
    const pointsAfterHint = this.#calculatePoints(this.#stepIndex, this.#usedHintCount + 1);
    return this.availablePoints - pointsAfterHint;
  }

  get nextStepCost() {
    const pointsAfterStep = this.#calculatePoints(this.#stepIndex + 1, this.#usedHintCount);
    return this.availablePoints - pointsAfterStep;
  }

  get isRoundFinished() {
    return this.#isRoundFinished;
  }

  get isLastRound() {
    return this.#roundNumber === QuizGame.ROUND_COUNT;
  }

  get record() {
    return this.#records.getRecord(this.#recordId);
  }

  async start(genreId) {
    await this.#catalog.selectGenre(genreId);
    this.#genreId = genreId;
    this.#recordId = this.#catalog.getRecordId(genreId);
    this.#roundNumber = 0;
    this.#score = 0;
    this.#streak = 0;
    this.#correctCount = 0;
  }

  startRound() {
    this.#song = this.#catalog.takeRandomSong();
    this.#roundNumber++;
    this.#stepIndex = 0;
    this.#roundPoints = 0;
    this.#usedHintCount = 0;
    this.#isRoundFinished = false;
  }

  useHint() {
    this.#usedHintCount++;
  }

  getGuessPoints(guess) {
    if (guess.kind === GuessKind.ARTIST) {
      return this.#calculatePartialPoints();
    }

    return this.availablePoints;
  }

  submitGuess(guess) {
    const guessResult = this.#evaluateGuess(guess);
    switch (guessResult) {
      case GuessResult.FULL:
        this.#winRound(this.availablePoints);
        break;
      case GuessResult.WRONG:
        this.skipStep();
        break;
      default:
        this.#winRound(this.#calculatePartialPoints());
        break;
    }

    return guessResult;
  }

  skipStep() {
    const lastStepIndex = QuizGame.SNIPPET_DURATIONS.length - 1;
    if (this.#stepIndex === lastStepIndex) {
      this.loseRound();
      return;
    }

    this.#stepIndex++;
  }

  loseRound() {
    this.#streak = 0;
    this.#isRoundFinished = true;
  }

  saveRecord() {
    return this.#records.saveIfBetter(this.#recordId, this.#score);
  }

  #evaluateGuess(guess) {
    const isSameSource = guess.source !== undefined && guess.source === this.#song.source;
    if (guess.songId === this.#song.id || isSameSource) {
      return GuessResult.FULL;
    }

    if (guess.artistId === this.#song.artistId) {
      return GuessResult.ARTIST_ONLY;
    }

    const isSameTitle = guess.title.toLowerCase() === this.#song.title.toLowerCase();
    if (guess.kind === GuessKind.SONG && isSameTitle) {
      return GuessResult.TITLE_ONLY;
    }

    return GuessResult.WRONG;
  }

  #calculatePoints(stepIndex, hintCount) {
    const stepPoints = QuizGame.#STEP_POINTS[stepIndex] ?? 0;
    const remainingShare = 1 - QuizGame.#HINT_PENALTY * hintCount;
    return Math.round(stepPoints * remainingShare);
  }

  #calculatePartialPoints() {
    return Math.round(this.availablePoints * QuizGame.PARTIAL_SHARE);
  }

  #winRound(points) {
    this.#roundPoints = points;
    this.#score += this.#roundPoints;
    this.#streak++;
    this.#correctCount++;
    this.#isRoundFinished = true;
  }
}
