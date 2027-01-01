"use strict";

class WaveVisualizer {
  static #BAR_COUNT = 84;
  static #INNER_RADIUS = 172;
  static #MINIMUM_BAR_LENGTH = 6;
  static #MAXIMUM_BAR_LENGTH = 92;
  static #BAR_WIDTH = 6;
  static #SMOOTHING = 0.25;
  static #SETTLED_LEVEL = 0.01;

  #canvas = document.getElementById("wave");
  #context = this.#canvas.getContext("2d");
  #reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  #player;
  #frequencyLevels;
  #barLevels = new Float32Array(WaveVisualizer.#BAR_COUNT);
  #isPlaying = false;
  #frameRequest = 0;
  #drawFrame = this.#draw.bind(this);

  constructor(player) {
    this.#player = player;
    this.#frequencyLevels = new Uint8Array(player.levelCount);
    player.addEventListener("started", this);
    player.addEventListener("stopped", this);
    this.#requestFrame();
  }

  handleEvent(event) {
    this.#isPlaying = event.type === "started";
    if (!this.#reducedMotion.matches) {
      this.#requestFrame();
    }
  }

  #requestFrame() {
    cancelAnimationFrame(this.#frameRequest);
    this.#frameRequest = requestAnimationFrame(this.#drawFrame);
  }

  #draw() {
    this.#player.readLevels(this.#frequencyLevels);
    const highestLevel = this.#updateBarLevels();
    this.#drawBars();
    if (this.#isPlaying || highestLevel > WaveVisualizer.#SETTLED_LEVEL) {
      this.#requestFrame();
    }
  }

  #updateBarLevels() {
    let highestLevel = 0;
    for (let barIndex = 0; barIndex < WaveVisualizer.#BAR_COUNT; barIndex++) {
      const targetLevel = this.#getTargetLevel(barIndex);
      const difference = targetLevel - this.#barLevels[barIndex];
      this.#barLevels[barIndex] += difference * WaveVisualizer.#SMOOTHING;
      highestLevel = Math.max(highestLevel, this.#barLevels[barIndex]);
    }

    return highestLevel;
  }

  #getTargetLevel(barIndex) {
    if (!this.#isPlaying) {
      return 0;
    }

    const halfCount = WaveVisualizer.#BAR_COUNT / 2;
    const mirroredIndex = barIndex < halfCount ? barIndex : WaveVisualizer.#BAR_COUNT - 1 - barIndex;
    return this.#frequencyLevels[mirroredIndex + 1] / 255;
  }

  #drawBars() {
    const center = this.#canvas.width / 2;
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#context.strokeStyle = getComputedStyle(this.#canvas).color;
    this.#context.lineWidth = WaveVisualizer.#BAR_WIDTH;
    this.#context.lineCap = "round";
    for (let barIndex = 0; barIndex < WaveVisualizer.#BAR_COUNT; barIndex++) {
      const level = this.#barLevels[barIndex];
      const angle = Math.PI / 2 + barIndex / WaveVisualizer.#BAR_COUNT * Math.PI * 2;
      const lengthRange = WaveVisualizer.#MAXIMUM_BAR_LENGTH - WaveVisualizer.#MINIMUM_BAR_LENGTH;
      const outerRadius = WaveVisualizer.#INNER_RADIUS + WaveVisualizer.#MINIMUM_BAR_LENGTH + lengthRange * level;
      const directionX = Math.cos(angle);
      const directionY = Math.sin(angle);
      this.#context.globalAlpha = 0.35 + 0.65 * level;
      this.#context.beginPath();
      this.#context.moveTo(center + directionX * WaveVisualizer.#INNER_RADIUS, center + directionY * WaveVisualizer.#INNER_RADIUS);
      this.#context.lineTo(center + directionX * outerRadius, center + directionY * outerRadius);
      this.#context.stroke();
    }
  }
}
