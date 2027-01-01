"use strict";

class DancingCats {
  static #STORAGE_KEY = "music-quiz-cats";
  static #LOOKS = Object.freeze([
    { file: "vibing.jpg", frameCount: 24 },
    { file: "happy.jpg", frameCount: 24 },
    { file: "spinning.png", frameCount: 24 },
    { file: "kitten.jpg", frameCount: 16 },
    { file: "dress.jpg", frameCount: 24 },
    { file: "headphones.jpg", frameCount: 8 },
    { file: "flower.jpg", frameCount: 24 },
    { file: "doodle.jpg", frameCount: 21 },
    { file: "scuba.jpg", frameCount: 24 },
    { file: "ginger.jpg", frameCount: 24 },
    { file: "jumper.jpg", frameCount: 24 },
    { file: "tuxedo.jpg", frameCount: 24 },
    { file: "maxwell.jpg", frameCount: 24 },
    { file: "daisy.jpg", frameCount: 24 }
  ]);
  static #CAT_COUNT = 6;
  static #SLOT_COUNT = 8;
  static #BASS_LEVEL_COUNT = 6;
  static #CALM_FRAMES_PER_SECOND = 6;
  static #EXTRA_FRAMES_PER_SECOND = 30;
  static #AVERAGE_SMOOTHING = 0.05;
  static #BEAT_THRESHOLD = 1.12;
  static #MINIMUM_BEAT_LEVEL = 0.15;
  static #BOUNCE_FADE_PER_SECOND = 5;
  static #MAXIMUM_FRAME_SECONDS = 0.1;

  #button = document.getElementById("cats-toggle");
  #container = document.getElementById("cats");
  #player;
  #frequencyLevels;
  #looks = [];
  #slots = [];
  #isEnabled;
  #isPlaying = false;
  #averageLevel = 0;
  #bounce = 0;
  #danceFrame = 0;
  #previousTime = 0;
  #frameRequest = 0;
  #drawFrame = this.#draw.bind(this);

  constructor(player) {
    this.#player = player;
    this.#frequencyLevels = new Uint8Array(player.levelCount);
    this.#isEnabled = localStorage.getItem(DancingCats.#STORAGE_KEY) === "true";
    this.#createCats();
    this.#renderEnabled();
    this.#button.addEventListener("click", this);
    this.#container.addEventListener("click", this);
    player.addEventListener("started", this);
    player.addEventListener("stopped", this);
  }

  handleEvent(event) {
    switch (event.type) {
      case "started":
        this.#isPlaying = true;
        break;
      case "stopped":
        this.#isPlaying = false;
        break;
      case "click":
        this.#handleClick(event);
        break;
    }

    this.#updateDance();
  }

  #createCats() {
    for (let catIndex = 0; catIndex < DancingCats.#CAT_COUNT; catIndex++) {
      const cat = document.createElement("span");
      cat.className = "cat";
      this.#container.append(cat);
    }

    this.#changeAllCats();
  }

  #handleClick(event) {
    if (event.currentTarget === this.#button) {
      this.#toggleAndSave();
      return;
    }

    const catIndex = [...this.#container.children].indexOf(event.target);
    if (catIndex >= 0) {
      this.#changeLookAndMove(catIndex);
    }
  }

  #changeAllCats() {
    this.#looks = [];
    this.#slots = [];
    for (let catIndex = 0; catIndex < DancingCats.#CAT_COUNT; catIndex++) {
      this.#changeLookAndMove(catIndex);
    }
  }

  #changeLookAndMove(catIndex) {
    const cat = this.#container.children[catIndex];
    const look = this.#pickUnusedLook();
    const slot = this.#pickFreeSlot();
    this.#looks[catIndex] = look;
    this.#slots[catIndex] = slot;
    cat.style.backgroundImage = `url("cats/${look.file}")`;
    cat.style.setProperty("--slot", slot);
    cat.style.setProperty("--side", slot % 2);
    cat.style.setProperty("--row", Math.floor(slot / 2));
    cat.style.setProperty("--shift-x", Math.random().toFixed(2));
    cat.style.setProperty("--shift-y", Math.random().toFixed(2));
  }

  #pickUnusedLook() {
    const unusedLooks = [];
    for (const look of DancingCats.#LOOKS) {
      if (!this.#looks.includes(look)) {
        unusedLooks.push(look);
      }
    }

    return this.#pickRandom(unusedLooks);
  }

  #pickFreeSlot() {
    const freeSlots = [];
    for (let slot = 0; slot < DancingCats.#SLOT_COUNT; slot++) {
      if (!this.#slots.includes(slot)) {
        freeSlots.push(slot);
      }
    }

    return this.#pickRandom(freeSlots);
  }

  #pickRandom(items) {
    const index = Math.floor(Math.random() * items.length);
    return items[index];
  }

  #toggleAndSave() {
    this.#isEnabled = !this.#isEnabled;
    if (this.#isEnabled) {
      this.#changeAllCats();
    }

    localStorage.setItem(DancingCats.#STORAGE_KEY, String(this.#isEnabled));
    this.#renderEnabled();
  }

  #renderEnabled() {
    this.#container.hidden = !this.#isEnabled;
    this.#button.setAttribute("aria-pressed", String(this.#isEnabled));
  }

  #updateDance() {
    cancelAnimationFrame(this.#frameRequest);
    if (this.#isEnabled && this.#isPlaying) {
      this.#previousTime = performance.now();
      this.#frameRequest = requestAnimationFrame(this.#drawFrame);
      return;
    }

    this.#bounce = 0;
    this.#renderCats();
  }

  #draw(time) {
    const passedSeconds = Math.max(0, (time - this.#previousTime) / 1000);
    const frameSeconds = Math.min(passedSeconds, DancingCats.#MAXIMUM_FRAME_SECONDS);
    this.#previousTime = time;
    this.#followMusic(frameSeconds);
    this.#renderCats();
    this.#frameRequest = requestAnimationFrame(this.#drawFrame);
  }

  #followMusic(frameSeconds) {
    const level = this.#readBassLevel();
    const isBeat = level > DancingCats.#MINIMUM_BEAT_LEVEL && level > this.#averageLevel * DancingCats.#BEAT_THRESHOLD;
    const fadedBounce = this.#bounce - DancingCats.#BOUNCE_FADE_PER_SECOND * frameSeconds;
    this.#bounce = isBeat ? 1 : Math.max(0, fadedBounce);
    this.#averageLevel += (level - this.#averageLevel) * DancingCats.#AVERAGE_SMOOTHING;
    const framesPerSecond = DancingCats.#CALM_FRAMES_PER_SECOND + DancingCats.#EXTRA_FRAMES_PER_SECOND * level;
    this.#danceFrame += framesPerSecond * frameSeconds;
  }

  #readBassLevel() {
    this.#player.readLevels(this.#frequencyLevels);
    let levelSum = 0;
    for (let levelIndex = 0; levelIndex < DancingCats.#BASS_LEVEL_COUNT; levelIndex++) {
      levelSum += this.#frequencyLevels[levelIndex];
    }

    return levelSum / DancingCats.#BASS_LEVEL_COUNT / 255;
  }

  #renderCats() {
    this.#container.style.setProperty("--bounce", this.#bounce.toFixed(3));
    const cats = this.#container.children;
    for (let catIndex = 0; catIndex < cats.length; catIndex++) {
      const { frameCount } = this.#looks[catIndex];
      const frameIndex = Math.floor(this.#danceFrame) % frameCount;
      cats[catIndex].style.backgroundPositionX = `${frameIndex / (frameCount - 1) * 100}%`;
    }
  }
}
