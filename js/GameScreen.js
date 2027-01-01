"use strict";

class GameScreen extends EventTarget {
  static #BACKGROUND_COVER_COUNT = 3;

  #screen = document.getElementById("game-screen");
  #scoreboard = document.getElementById("scoreboard");
  #score = document.getElementById("score");
  #streak = document.getElementById("streak");
  #genreName = document.getElementById("genre-name");
  #roundNumber = document.getElementById("round-number");
  #playButton = document.getElementById("play");
  #status = document.getElementById("status");
  #steps = document.getElementById("steps");
  #guessArea = document.getElementById("guess-area");
  #skipButton = document.getElementById("skip");
  #giveUpButton = document.getElementById("give-up");
  #victory = document.getElementById("victory");
  #answer = document.getElementById("answer");
  #cover = document.getElementById("cover");
  #memeGif = document.getElementById("meme-gif");
  #result = document.getElementById("result");
  #title = document.getElementById("title");
  #artist = document.getElementById("artist");
  #store = document.getElementById("store");
  #nextButton = document.getElementById("next");

  #catalog;
  #game;
  #player;
  #theme;
  #celebration;
  #pointsMeter;
  #suggestionField;
  #hintPanel;

  constructor(catalog, game, player, theme, celebration, pointsMeter, suggestionField, hintPanel) {
    super();
    this.#catalog = catalog;
    this.#game = game;
    this.#player = player;
    this.#theme = theme;
    this.#celebration = celebration;
    this.#pointsMeter = pointsMeter;
    this.#suggestionField = suggestionField;
    this.#hintPanel = hintPanel;
    this.#createSteps();
    this.#subscribe();
  }

  async handleEvent(event) {
    switch (event.type) {
      case "started":
        this.#showPlayback(true);
        return;
      case "stopped":
        this.#showPlayback(false);
        return;
      case "guesschosen":
        await this.#submitGuess(event.detail);
        return;
      case "hintused":
        this.#renderProgress();
        return;
      case "animationend":
        this.#finishAnimation(event);
        return;
    }

    switch (event.currentTarget) {
      case this.#playButton:
        await this.#playSnippet();
        break;
      case this.#skipButton:
        await this.#skipStep();
        break;
      case this.#giveUpButton:
        this.#game.loseRound();
        await this.#finishRound(language.pick("Не в этот раз", "Not this time"));
        break;
      case this.#nextButton:
        await this.#continueGame();
        break;
    }
  }

  async show() {
    this.#screen.hidden = false;
    this.#scoreboard.hidden = false;
    this.#genreName.textContent = this.#game.genreName;
    this.#suggestionField.showQuestion();
    this.#pointsMeter.setPartialPointsVisible(!this.#game.isSourceAnswer);
    await this.#startRound();
  }

  hide() {
    this.#player.unload();
    this.#screen.hidden = true;
    this.#scoreboard.hidden = true;
  }

  #createSteps() {
    for (const duration of QuizGame.SNIPPET_DURATIONS) {
      const step = document.createElement("span");
      const label = document.createElement("small");
      const fill = document.createElement("i");
      step.className = "step";
      step.style.setProperty("--duration", `${duration}s`);
      label.textContent = this.#formatDuration(duration);
      step.append(fill, label);
      this.#steps.append(step);
    }
  }

  #subscribe() {
    this.#player.addEventListener("started", this);
    this.#player.addEventListener("stopped", this);
    this.#suggestionField.addEventListener("guesschosen", this);
    this.#hintPanel.addEventListener("hintused", this);
    this.#victory.addEventListener("animationend", this);
    this.#guessArea.addEventListener("animationend", this);
    this.#playButton.addEventListener("click", this);
    this.#skipButton.addEventListener("click", this);
    this.#giveUpButton.addEventListener("click", this);
    this.#nextButton.addEventListener("click", this);
  }

  async #startRound() {
    this.#game.startRound();
    const song = this.#game.song;
    const backgroundCovers = this.#catalog.pickCoversExcept(song, GameScreen.#BACKGROUND_COVER_COUNT);
    this.#theme.blendCovers(backgroundCovers);
    this.#answer.hidden = true;
    this.#guessArea.hidden = false;
    this.#suggestionField.clear();
    this.#hintPanel.reset();
    this.#pointsMeter.reset(this.#game.availablePoints);
    this.#victory.hidden = true;
    this.#roundNumber.textContent = language.pick(`Раунд ${this.#game.roundNumber} из ${QuizGame.ROUND_COUNT}`, `Round ${this.#game.roundNumber} of ${QuizGame.ROUND_COUNT}`);
    this.#renderProgress();
    this.#setControlsEnabled(false);
    this.#status.textContent = language.pick("Загружаю песню…", "Loading the song…");
    this.#screen.classList.add("loading");
    try {
      await this.#player.load(song.previewUrl);
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error(error);
        this.#screen.classList.remove("loading");
        this.#showLoadError();
      }

      return;
    }

    this.#screen.classList.remove("loading");

    this.#setControlsEnabled(true);
    this.#status.textContent = language.pick("Нажми и слушай", "Press and listen");
  }

  #showLoadError() {

    this.#game.loseRound();
    this.#status.textContent = language.pick("Песня не загрузилась. Проверь интернет и нажми «Дальше».", "The song did not load. Check your connection and press “Next”.");
    this.#showAnswer();
  }

  async #playSnippet() {
    const duration = this.#game.isRoundFinished ? QuizGame.SNIPPET_DURATIONS.at(-1) : this.#game.snippetDuration;
    await this.#player.play(duration);
  }

  async #skipStep() {
    this.#game.skipStep();
    this.#status.textContent = language.pick("Слушай дальше", "Keep listening");
    await this.#continueRound();
  }

  async #submitGuess(guess) {
    const guessResult = this.#game.submitGuess(guess);
    if (guessResult !== GuessResult.WRONG) {
      this.#celebrate(guessResult);
      await this.#finishRound(this.#getVictoryText(guessResult));
      return;
    }

    this.#status.textContent = language.pick(`Нет, это не «${guess.title}»`, `No, it is not “${guess.title}”`);
    this.#guessArea.classList.add("shaking");
    await this.#continueRound();
  }

  #celebrate(guessResult) {
    this.#victory.textContent = `+${this.#game.roundPoints}`;
    this.#victory.hidden = false;
    if (guessResult === GuessResult.FULL) {
      this.#celebration.launchFull();
    } else {
      this.#celebration.launchSmall();
    }
  }

  #getVictoryText(guessResult) {
    switch (guessResult) {
      case GuessResult.ARTIST_ONLY:
        return language.pick("Артист верный, половина очков", "Right artist, half the points");
      case GuessResult.TITLE_ONLY:
        return language.pick("Название верное, половина очков", "Right title, half the points");
      default:
        return language.pick("Есть!", "Got it!");
    }
  }

  #finishAnimation(event) {
    if (event.target === this.#victory) {
      this.#victory.hidden = true;
    }

    if (event.target === this.#guessArea) {
      this.#guessArea.classList.remove("shaking");
    }
  }

  async #continueRound() {
    if (this.#game.isRoundFinished) {
      await this.#finishRound(language.pick("Не в этот раз", "Not this time"));
      return;
    }

    this.#renderProgress();
    await this.#playSnippet();
  }

  async #finishRound(statusText) {
    this.#status.textContent = statusText;
    this.#showAnswer();
    await this.#playSnippet();
  }

  #showAnswer() {
    const song = this.#game.song;
    const isCorrect = this.#game.roundPoints > 0;
    this.#theme.showCover(song.coverUrl);
    this.#renderProgress();
    this.#showPicture(song);
    const missedText = this.#game.isSourceAnswer ? language.pick("Это мем", "The meme is") : language.pick("Это была", "It was");
    this.#result.textContent = isCorrect ? `+${this.#game.roundPoints}` : missedText;
    this.#title.textContent = this.#game.isSourceAnswer ? language.getSourceName(song.source) : song.title;
    this.#artist.textContent = this.#getSongDetails(song);
    this.#store.href = song.storeUrl;
    this.#nextButton.textContent = this.#game.isLastRound ? language.pick("Итоги", "Results") : language.pick("Дальше", "Next");
    this.#guessArea.hidden = true;
    this.#answer.classList.toggle("correct", isCorrect);
    this.#answer.classList.toggle("with-gif", song.gif !== undefined);
    this.#answer.hidden = false;
    this.#nextButton.focus({ preventScroll: true });
  }

  #showPicture(song) {
    const hasGif = song.gif !== undefined;
    this.#cover.hidden = hasGif;
    this.#memeGif.hidden = !hasGif;
    if (hasGif) {
      this.#memeGif.src = `memes/${song.gif}`;
      return;
    }

    this.#cover.src = song.coverUrl;
  }

  #getSongDetails(song) {
    const details = `${song.artist}, ${song.releaseYear}`;
    if (this.#game.isSourceAnswer) {
      return `${song.title}. ${details}`;
    }

    if (song.source === undefined) {
      return details;
    }

    return `${language.getSourceName(song.source)}. ${details}`;
  }

  async #continueGame() {
    if (this.#game.isLastRound) {
      this.dispatchEvent(new Event("gamefinished"));
      return;
    }

    await this.#startRound();
  }

  #showPlayback(isPlaying) {
    this.#screen.classList.toggle("playing", isPlaying);
  }

  #renderProgress() {
    this.#score.textContent = this.#game.score;
    this.#streak.textContent = this.#game.streak;
    const steps = this.#steps.children;
    for (let index = 0; index < steps.length; index++) {
      steps[index].classList.toggle("used", index < this.#game.stepIndex);
      steps[index].classList.toggle("current", index === this.#game.stepIndex);
    }

    this.#skipButton.textContent = this.#getSkipText();
    this.#hintPanel.updateCosts();
    this.#pointsMeter.update(this.#game.availablePoints);
  }

  #getSkipText() {
    const nextDuration = QuizGame.SNIPPET_DURATIONS[this.#game.stepIndex + 1];
    if (nextDuration === undefined) {
      return language.pick("Пропустить", "Skip");
    }

    return `${language.pick("Ещё", "More,")} ${this.#formatDuration(nextDuration)}: −${this.#game.nextStepCost}`;
  }

  #formatDuration(duration) {
    return `${duration.toLocaleString(language.locale)} ${language.pick("с", "s")}`;
  }

  #setControlsEnabled(isEnabled) {
    this.#playButton.disabled = !isEnabled;
    this.#skipButton.disabled = !isEnabled;
    this.#giveUpButton.disabled = !isEnabled;
    this.#suggestionField.setEnabled(isEnabled);
    this.#hintPanel.setEnabled(isEnabled);
  }
}
