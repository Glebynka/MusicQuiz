"use strict";

class FinalScreen extends EventTarget {
  #screen = document.getElementById("final-screen");
  #genre = document.getElementById("final-genre");
  #score = document.getElementById("final-score");
  #summary = document.getElementById("final-summary");
  #record = document.getElementById("final-record");
  #verdict = document.getElementById("final-verdict");
  #verdictTitle = document.getElementById("verdict-title");
  #verdictText = document.getElementById("verdict-text");
  #againButton = document.getElementById("again");
  #chooseGenreButton = document.getElementById("choose-genre");
  #game;
  #celebration;
  #generationVerdict;

  constructor(game, celebration, generationVerdict) {
    super();
    this.#game = game;
    this.#celebration = celebration;
    this.#generationVerdict = generationVerdict;
    this.#againButton.addEventListener("click", this);
    this.#chooseGenreButton.addEventListener("click", this);
  }

  handleEvent(event) {
    const isAgain = event.currentTarget === this.#againButton;
    const eventName = isAgain ? "playagain" : "choosegenre";
    this.dispatchEvent(new Event(eventName));
  }

  show() {
    const isNewRecord = this.#game.saveRecord();
    this.#genre.textContent = this.#game.genreName;
    this.#score.textContent = this.#game.score.toLocaleString("ru");
    this.#summary.textContent = `Угадано ${this.#game.correctCount} из ${QuizGame.ROUND_COUNT}`;
    this.#record.textContent = isNewRecord ? "Новый рекорд!" : `Рекорд: ${this.#game.record.toLocaleString("ru")}`;
    this.#showVerdict();
    this.#screen.hidden = false;
    if (isNewRecord) {
      this.#celebration.launchFull();
    }
  }

  hide() {
    this.#screen.hidden = true;
  }

  #showVerdict() {
    const verdict = this.#generationVerdict.describe(this.#game.genreId, this.#game.correctCount, QuizGame.ROUND_COUNT);
    this.#verdict.hidden = verdict === null;
    if (verdict === null) {
      return;
    }

    this.#verdictTitle.textContent = verdict.title;
    this.#verdictText.textContent = verdict.text;
  }
}
