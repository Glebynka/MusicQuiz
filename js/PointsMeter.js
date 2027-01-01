"use strict";

class PointsMeter {
  #container = document.getElementById("points-meter");
  #number = document.getElementById("points");
  #half = document.getElementById("half-points");
  #partialPoints = document.getElementById("partial-points");
  #losses = document.getElementById("point-losses");
  #shownPoints = 0;

  constructor() {
    this.#losses.addEventListener("animationend", this);
  }

  handleEvent(event) {
    event.target.remove();
  }

  setPartialPointsVisible(isVisible) {
    this.#partialPoints.hidden = !isVisible;
  }

  reset(points) {
    this.#losses.replaceChildren();
    this.#render(points);
  }

  update(points) {
    const loss = this.#shownPoints - points;
    if (loss > 0) {
      this.#showLoss(loss);
    }

    this.#render(points);
  }

  #render(points) {
    this.#shownPoints = points;
    this.#container.style.setProperty("--points", points);
    this.#container.style.setProperty("--points-share", points / QuizGame.MAXIMUM_POINTS);
    this.#number.setAttribute("aria-label", language.pick(`${points} очков за ответ`, `${points} points for an answer`));
    this.#half.textContent = Math.round(points * QuizGame.PARTIAL_SHARE);
  }

  #showLoss(loss) {
    const label = document.createElement("span");
    label.textContent = `−${loss}`;
    this.#losses.append(label);
  }
}
