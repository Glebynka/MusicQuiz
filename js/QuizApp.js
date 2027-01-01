"use strict";

class QuizApp {
  #homeButton = document.getElementById("home");
  #game;
  #catalog;
  #breakPanel;
  #homeScreen;
  #tempoPicker;
  #keyPicker;
  #gameScreen;
  #finalScreen;
  #playerCounter;
  #isLoading = false;

  constructor(game, catalog, breakPanel, homeScreen, tempoPicker, keyPicker, gameScreen, finalScreen, playerCounter) {
    this.#game = game;
    this.#catalog = catalog;
    this.#breakPanel = breakPanel;
    this.#homeScreen = homeScreen;
    this.#tempoPicker = tempoPicker;
    this.#keyPicker = keyPicker;
    this.#gameScreen = gameScreen;
    this.#finalScreen = finalScreen;
    this.#playerCounter = playerCounter;
    this.#homeButton.addEventListener("click", this);
    homeScreen.addEventListener("genrechosen", this);
    homeScreen.addEventListener("tempochosen", this);
    homeScreen.addEventListener("keychosen", this);
    tempoPicker.addEventListener("genrechosen", this);
    keyPicker.addEventListener("genrechosen", this);
    gameScreen.addEventListener("gamefinished", this);
    finalScreen.addEventListener("playagain", this);
    finalScreen.addEventListener("choosegenre", this);
    homeScreen.show();
  }

  async handleEvent(event) {
    switch (event.type) {
      case "genrechosen":
        await this.#startGame(event.detail);
        break;
      case "tempochosen":
        this.#hideScreens();
        this.#tempoPicker.show();
        break;
      case "keychosen":
        this.#hideScreens();
        this.#keyPicker.show();
        break;
      case "playagain":
        await this.#startGame(this.#game.genreId);
        break;
      case "gamefinished":
        this.#hideScreens();
        this.#finalScreen.show();
        await this.#breakPanel.updateSongs(this.#catalog.getUpdatableGenres());
        break;
      case "choosegenre":
      case "click":
        this.#showHome();
        break;
    }
  }

  async #startGame(genreId) {
    if (this.#isLoading) {
      return;
    }

    this.#isLoading = true;
    this.#homeScreen.showLoading(genreId);
    try {
      await this.#game.start(genreId);
    } catch (error) {
      console.error(error);
      this.#homeScreen.showMessage(language.pick("Жанр не загрузился. Проверь интернет и попробуй ещё раз.", "The genre did not load. Check your connection and try again."));
      this.#showHome();
      return;
    } finally {
      this.#isLoading = false;
      this.#homeScreen.hideLoading();
    }

    this.#playerCounter.countPlayer();
    this.#hideScreens();
    window.scrollTo(0, 0);
    await this.#gameScreen.show();
  }

  #showHome() {
    this.#hideScreens();
    this.#homeScreen.show();
  }

  #hideScreens() {
    this.#homeScreen.hide();
    this.#tempoPicker.hide();
    this.#keyPicker.hide();
    this.#gameScreen.hide();
    this.#finalScreen.hide();
  }
}
