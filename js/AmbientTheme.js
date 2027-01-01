"use strict";

class AmbientTheme {
  #paletteReader;
  #rootStyle = document.documentElement.style;
  #requestNumber = 0;

  constructor(paletteReader) {
    this.#paletteReader = paletteReader;
  }

  async blendCovers(coverUrls) {
    const requestNumber = this.#startRequest();
    try {
      const palettes = [];
      for (const coverUrl of coverUrls) {
        const palette = await this.#paletteReader.read(coverUrl);
        palettes.push(palette);
      }

      const tones = [];
      for (const palette of palettes) {
        tones.push(palette.tones[0]);
      }

      this.#applyIfCurrent(requestNumber, tones, palettes[0].accent);
    } catch (error) {
      console.warn("Не удалось прочитать цвета обложек", error);
    }
  }

  async showCover(coverUrl) {
    const requestNumber = this.#startRequest();
    try {
      const palette = await this.#paletteReader.read(coverUrl);
      this.#applyIfCurrent(requestNumber, palette.tones, palette.accent);
    } catch (error) {
      console.warn("Не удалось прочитать цвета обложки", error);
    }
  }

  #startRequest() {
    this.#requestNumber++;
    return this.#requestNumber;
  }

  #applyIfCurrent(requestNumber, tones, accent) {
    if (requestNumber !== this.#requestNumber) {
      return;
    }

    for (let index = 0; index < tones.length; index++) {
      this.#rootStyle.setProperty(`--tone-${index + 1}`, tones[index]);
    }

    this.#rootStyle.setProperty("--accent", accent);
  }
}
