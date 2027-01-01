"use strict";

class SceneActor {
  static #FOLDER = "scenes/actors/";
  static #LANES = Object.freeze({
    walk: [[416, 422], [447, 453], [476, 479]],
    run: [[416, 422], [447, 453], [476, 479]],
    drive: [[447, 453]],
    fly: [[90, 250]],
    rise: [[430, 430]],
    fall: [[400, 440]]
  });
  static #MIDDLE_LANE = 450;
  static #SCALE_PER_LANE = 0.01;
  static #MAX_PAUSE_SECONDS = 4;

  #element = document.createElement("div");
  #skyStage;
  #streetStage;
  #image = document.createElement("img");
  #role = null;
  #spriteIndex = 0;
  #animation = null;

  constructor(skyStage, streetStage) {
    this.#skyStage = skyStage;
    this.#streetStage = streetStage;
    this.#element.className = "actor";
    this.#element.hidden = true;
    this.#image.alt = "";
    this.#element.append(this.#image);
  }

  play(role, roleIndex) {
    this.stop();
    this.#role = role;
    this.#spriteIndex = roleIndex % role.sprites.length;
    this.#chooseStage(role.motion).append(this.#element);
    this.#element.dataset.motion = role.motion;
    this.#element.style.setProperty("--size", role.size);
    this.#element.hidden = false;
    this.#enterScene();
    this.#skipToMoment((roleIndex + Math.random() * 0.7) / role.count);
  }

  stop() {
    this.#element.hidden = true;
    if (this.#animation !== null) {
      this.#animation.removeEventListener("finish", this);
      this.#animation.cancel();
      this.#animation = null;
    }
  }

  handleEvent() {
    this.#animation.removeEventListener("finish", this);
    this.#animation.cancel();
    this.#spriteIndex = (this.#spriteIndex + this.#role.count) % this.#role.sprites.length;
    this.#enterScene();
  }

  #chooseStage(motion) {
    const isInSky = this.#isInSky(motion);
    return isInSky ? this.#skyStage : this.#streetStage;
  }

  #isInSky(motion) {
    return motion === "fly" || motion === "rise" || motion === "fall";
  }

  #enterScene() {
    const { motion, sprites, seconds } = this.#role;
    const lane = this.#pickLane(motion);
    const depthScale = this.#getDepthScale(motion, lane);
    const sprite = sprites[this.#spriteIndex];
    const canTurn = motion !== "fall" && !sprite.startsWith("float-");
    const isMovingRight = canTurn && Math.random() < 0.5;
    this.#image.src = `${SceneActor.#FOLDER}${sprite}`;
    this.#element.classList.toggle("turned", isMovingRight);
    this.#element.style.setProperty("--lane", lane);
    this.#element.style.setProperty("--depth-scale", depthScale);
    this.#element.style.zIndex = Math.round(lane);
    this.#animation = this.#element.animate(this.#createPath(motion, isMovingRight), {
      duration: this.#pickNumber(seconds[0], seconds[1]) * 1000 / depthScale,
      delay: Math.random() * SceneActor.#MAX_PAUSE_SECONDS * 1000,
      fill: "both"
    });
    this.#animation.addEventListener("finish", this);
  }

  #pickLane(motion) {
    const lanes = SceneActor.#LANES[motion];
    const laneIndex = Math.floor(Math.random() * lanes.length);
    const [farthestLane, nearestLane] = lanes[laneIndex];
    return this.#pickNumber(farthestLane, nearestLane);
  }

  #getDepthScale(motion, lane) {
    const isInSky = this.#isInSky(motion);
    return isInSky ? 1 : 1 + (lane - SceneActor.#MIDDLE_LANE) * SceneActor.#SCALE_PER_LANE;
  }

  #skipToMoment(progress) {
    const { delay, duration } = this.#animation.effect.getTiming();
    this.#animation.currentTime = delay + progress * duration * 0.95;
  }

  #createPath(motion, isMovingRight) {
    if (motion === "fall") {
      return this.#createFallingPath();
    }

    if (motion === "rise") {
      return this.#createRisingPath();
    }

    const path = [{ transform: "translateX(100vw)" }, { transform: "translateX(-100%)" }];
    return isMovingRight ? path.reverse() : path;
  }

  #createFallingPath() {
    const landingPosition = this.#pickNumber(0, 90);
    const start = `translate(${landingPosition + 30}vw, calc(var(--scene-height) * -1))`;
    const landing = `translate(${landingPosition}vw, 0)`;
    return [
      { transform: `${start} scale(1)`, opacity: 1 },
      { transform: `${landing} scale(1)`, opacity: 1, offset: 0.92 },
      { transform: `${landing} scale(1.9)`, opacity: 0 }
    ];
  }

  #createRisingPath() {
    const startPosition = this.#pickNumber(2, 95);
    const endPosition = startPosition + this.#pickNumber(-8, 8);
    return [
      { transform: `translate(${startPosition}vw, 0)` },
      { transform: `translate(${endPosition}vw, calc(var(--scene-height) * -1))` }
    ];
  }

  #pickNumber(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
  }
}
