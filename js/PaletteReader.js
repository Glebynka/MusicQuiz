"use strict";

class PaletteReader {
  static TONE_COUNT = 3;
  static #SAMPLE_SIZE = 32;
  static #HUE_GROUP_COUNT = 12;
  static #MINIMUM_COLORFULNESS = 0.02;
  static #MAXIMUM_SATURATION = 68;
  static #MAXIMUM_TONE_LUMINANCE = 0.1;
  static #MINIMUM_ACCENT_LUMINANCE = 0.45;
  static #NEUTRAL_HUE = 220;
  static #NEUTRAL_SATURATION = 8;
  static #RELATED_HUE_SHIFT = 35;

  #context;

  constructor() {
    const canvas = document.createElement("canvas");
    canvas.width = PaletteReader.#SAMPLE_SIZE;
    canvas.height = PaletteReader.#SAMPLE_SIZE;
    this.#context = canvas.getContext("2d", { willReadFrequently: true });
  }

  async read(imageUrl) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = imageUrl.replace("400x400bb", "160x160bb");
    await image.decode();
    return this.readImage(image);
  }

  readImage(image) {
    const pixels = this.#samplePixels(image);
    const hueGroups = this.#groupByHue(pixels);
    const dominantColors = this.#findDominantColors(hueGroups);
    return this.#createPalette(dominantColors);
  }

  #samplePixels(image) {
    const size = PaletteReader.#SAMPLE_SIZE;
    this.#context.drawImage(image, 0, 0, size, size);
    return this.#context.getImageData(0, 0, size, size).data;
  }

  #groupByHue(pixels) {
    const hueGroups = [];
    for (let index = 0; index < PaletteReader.#HUE_GROUP_COUNT; index++) {
      hueGroups.push({ weight: 0, hueSum: 0, saturationSum: 0 });
    }

    const pixelCount = pixels.length / 4;
    const groupWidth = 360 / PaletteReader.#HUE_GROUP_COUNT;
    for (let offset = 0; offset < pixels.length; offset += 4) {
      const color = this.#convertToHsl(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
      const weight = color.chroma / pixelCount;
      const groupIndex = Math.floor(color.hue / groupWidth) % PaletteReader.#HUE_GROUP_COUNT;
      const hueGroup = hueGroups[groupIndex];
      hueGroup.weight += weight;
      hueGroup.hueSum += color.hue * weight;
      hueGroup.saturationSum += color.saturation * weight;
    }

    return hueGroups;
  }

  #findDominantColors(hueGroups) {
    const colors = [];
    while (colors.length < PaletteReader.TONE_COUNT) {
      const heaviestGroup = this.#findHeaviestGroup(hueGroups);
      if (heaviestGroup.weight < PaletteReader.#MINIMUM_COLORFULNESS) {
        break;
      }

      const hue = heaviestGroup.hueSum / heaviestGroup.weight;
      const averageSaturation = heaviestGroup.saturationSum / heaviestGroup.weight;
      const saturation = Math.min(averageSaturation, PaletteReader.#MAXIMUM_SATURATION);
      colors.push({ hue, saturation });
      heaviestGroup.weight = 0;
    }

    if (colors.length === 0) {
      colors.push({ hue: PaletteReader.#NEUTRAL_HUE, saturation: PaletteReader.#NEUTRAL_SATURATION });
    }

    this.#addRelatedColors(colors);
    return colors;
  }

  #findHeaviestGroup(hueGroups) {
    let heaviestGroup = hueGroups[0];
    for (const hueGroup of hueGroups) {
      if (hueGroup.weight > heaviestGroup.weight) {
        heaviestGroup = hueGroup;
      }
    }

    return heaviestGroup;
  }

  #addRelatedColors(colors) {
    const mainColor = colors[0];
    while (colors.length < PaletteReader.TONE_COUNT) {
      const hueShift = PaletteReader.#RELATED_HUE_SHIFT * colors.length;
      const hue = (mainColor.hue + hueShift) % 360;
      colors.push({ hue, saturation: mainColor.saturation });
    }
  }

  #createPalette(colors) {
    const tones = [];
    for (const color of colors) {
      const tone = this.#createTone(color);
      tones.push(tone);
    }

    const accent = this.#createAccent(colors[0]);
    return { tones, accent };
  }

  #createTone(color) {
    let lightness = 42;
    while (this.#getLuminance(color, lightness) > PaletteReader.#MAXIMUM_TONE_LUMINANCE) {
      lightness--;
    }

    return this.#formatColor(color, lightness);
  }

  #createAccent(color) {
    let lightness = 64;
    while (this.#getLuminance(color, lightness) < PaletteReader.#MINIMUM_ACCENT_LUMINANCE) {
      lightness++;
    }

    return this.#formatColor(color, lightness);
  }

  #formatColor(color, lightness) {
    return `hsl(${color.hue.toFixed(0)} ${color.saturation.toFixed(0)}% ${lightness}%)`;
  }

  #convertToHsl(red, green, blue) {
    const maximum = Math.max(red, green, blue) / 255;
    const minimum = Math.min(red, green, blue) / 255;
    const chroma = maximum - minimum;
    if (chroma === 0) {
      return { hue: 0, saturation: 0, chroma };
    }

    const lightness = (maximum + minimum) / 2;
    const saturation = 100 * chroma / (1 - Math.abs(2 * lightness - 1));
    const hue = this.#calculateHue(red / 255, green / 255, blue / 255, maximum, chroma);
    return { hue, saturation, chroma };
  }

  #calculateHue(red, green, blue, maximum, chroma) {
    if (maximum === red) {
      return (60 * (green - blue) / chroma + 360) % 360;
    }

    if (maximum === green) {
      return 60 * (blue - red) / chroma + 120;
    }

    return 60 * (red - green) / chroma + 240;
  }

  #getLuminance(color, lightness) {
    const red = this.#getLinearChannel(color, lightness, 0);
    const green = this.#getLinearChannel(color, lightness, 8);
    const blue = this.#getLinearChannel(color, lightness, 4);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }

  #getLinearChannel(color, lightness, channelOffset) {
    const lightnessShare = lightness / 100;
    const amplitude = color.saturation / 100 * Math.min(lightnessShare, 1 - lightnessShare);
    const position = (channelOffset + color.hue / 30) % 12;
    const wave = Math.max(-1, Math.min(position - 3, 9 - position, 1));
    const channel = lightnessShare - amplitude * wave;
    if (channel <= 0.04045) {
      return channel / 12.92;
    }

    return ((channel + 0.055) / 1.055) ** 2.4;
  }
}
