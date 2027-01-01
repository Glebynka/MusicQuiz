"use strict";

class Celebration {
  static #COLORS = Object.freeze(["#ff4d6d", "#ffb703", "#3ddc97", "#4cc9f0", "#b388ff", "#ff8fab", "#ffffff"]);
  static #BURSTS = Object.freeze([
    { x: 0.5, y: 0.3, delay: 0 },
    { x: 0.16, y: 0.45, delay: 0.22 },
    { x: 0.84, y: 0.45, delay: 0.38 },
    { x: 0.34, y: 0.2, delay: 0.62 },
    { x: 0.66, y: 0.2, delay: 0.78 }
  ]);
  static #PIECES_PER_BURST = 60;
  static #GRAVITY = 720;
  static #DRAG = 1.5;
  static #PIECE_LIFETIME = 2.2;
  static #RING_LIFETIME = 0.9;
  static #RING_SPEED = 620;
  static #MAXIMUM_FRAME_SECONDS = 0.05;
  static #MAXIMUM_PIXEL_RATIO = 1;

  #canvas = document.getElementById("celebration");
  #context = this.#canvas.getContext("2d");
  #reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  #pendingBursts = [];
  #pieces = [];
  #rings = [];
  #elapsedSeconds = 0;
  #previousTime = 0;
  #frameRequest = 0;
  #drawFrame = this.#draw.bind(this);

  launchFull() {
    this.#launch(Celebration.#BURSTS.length);
  }

  launchSmall() {
    this.#launch(1);
  }

  #launch(burstCount) {
    if (this.#reducedMotion.matches) {
      return;
    }

    this.#resizeCanvas();
    this.#pendingBursts = Celebration.#BURSTS.slice(0, burstCount);
    this.#pieces = [];
    this.#rings = [];
    this.#elapsedSeconds = 0;
    this.#previousTime = performance.now();
    cancelAnimationFrame(this.#frameRequest);
    this.#frameRequest = requestAnimationFrame(this.#drawFrame);
  }

  #resizeCanvas() {
    const pixelRatio = Math.min(devicePixelRatio, Celebration.#MAXIMUM_PIXEL_RATIO);
    this.#canvas.width = innerWidth * pixelRatio;
    this.#canvas.height = innerHeight * pixelRatio;
    this.#context.scale(pixelRatio, pixelRatio);
  }

  #draw(time) {
    const passedSeconds = Math.max(0, (time - this.#previousTime) / 1000);
    const frameSeconds = Math.min(passedSeconds, Celebration.#MAXIMUM_FRAME_SECONDS);
    this.#previousTime = time;
    this.#elapsedSeconds += frameSeconds;
    this.#startDueBursts();
    this.#context.clearRect(0, 0, innerWidth, innerHeight);
    this.#rings = this.#drawRings(frameSeconds);
    this.#pieces = this.#drawPieces(frameSeconds);

    const isActive = this.#pendingBursts.length > 0 || this.#rings.length > 0 || this.#pieces.length > 0;
    if (isActive) {
      this.#frameRequest = requestAnimationFrame(this.#drawFrame);
    }
  }

  #startDueBursts() {
    while (this.#pendingBursts.length > 0 && this.#pendingBursts[0].delay <= this.#elapsedSeconds) {
      const burst = this.#pendingBursts.shift();
      this.#createBurst(burst.x * innerWidth, burst.y * innerHeight);
    }
  }

  #createBurst(x, y) {
    this.#rings.push({ x, y, age: 0, color: this.#pickColor() });
    for (let index = 0; index < Celebration.#PIECES_PER_BURST; index++) {
      const piece = this.#createPiece(x, y, index);
      this.#pieces.push(piece);
    }
  }

  #createPiece(x, y, index) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 180 + Math.random() * 620;
    return {
      x,
      y,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed - 180,
      size: 5 + Math.random() * 8,
      rotation: Math.random() * Math.PI,
      rotationSpeed: Math.random() * 14 - 7,
      isRound: index % 3 === 0,
      color: this.#pickColor(),
      age: 0
    };
  }

  #pickColor() {
    const index = Math.floor(Math.random() * Celebration.#COLORS.length);
    return Celebration.#COLORS[index];
  }

  #drawRings(frameSeconds) {
    const activeRings = [];
    for (const ring of this.#rings) {
      ring.age += frameSeconds;
      const remainingShare = 1 - ring.age / Celebration.#RING_LIFETIME;
      if (remainingShare <= 0) {
        continue;
      }

      this.#context.globalAlpha = remainingShare;
      this.#context.strokeStyle = ring.color;
      this.#context.lineWidth = 14 * remainingShare;
      this.#context.beginPath();
      this.#context.arc(ring.x, ring.y, ring.age * Celebration.#RING_SPEED, 0, Math.PI * 2);
      this.#context.stroke();
      activeRings.push(ring);
    }

    return activeRings;
  }

  #drawPieces(frameSeconds) {
    const activePieces = [];
    for (const piece of this.#pieces) {
      this.#movePiece(piece, frameSeconds);
      const remainingShare = 1 - piece.age / Celebration.#PIECE_LIFETIME;
      if (remainingShare <= 0) {
        continue;
      }

      this.#drawPiece(piece, remainingShare);
      activePieces.push(piece);
    }

    return activePieces;
  }

  #movePiece(piece, frameSeconds) {
    const slowdown = Math.exp(-Celebration.#DRAG * frameSeconds);
    piece.age += frameSeconds;
    piece.velocityX *= slowdown;
    piece.velocityY = piece.velocityY * slowdown + Celebration.#GRAVITY * frameSeconds;
    piece.x += piece.velocityX * frameSeconds;
    piece.y += piece.velocityY * frameSeconds;
    piece.rotation += piece.rotationSpeed * frameSeconds;
  }

  #drawPiece(piece, remainingShare) {
    this.#context.save();
    this.#context.globalAlpha = Math.min(1, remainingShare * 2);
    this.#context.fillStyle = piece.color;
    this.#context.translate(piece.x, piece.y);
    this.#context.rotate(piece.rotation);
    this.#context.beginPath();
    if (piece.isRound) {
      this.#context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
    } else {
      this.#context.roundRect(-piece.size / 2, -piece.size, piece.size, piece.size * 2, 2);
    }

    this.#context.fill();
    this.#context.restore();
  }
}
