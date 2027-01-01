"use strict";

class SnippetPlayer extends EventTarget {
  static #AUDIBLE_AMPLITUDE = 0.02;
  static #FREQUENCY_WINDOW = 256;

  #audioContext = new AudioContext();
  #analyser = this.#audioContext.createAnalyser();
  #volume = this.#audioContext.createGain();
  #loading = new AbortController();
  #audioBuffer = null;
  #audibleStartSeconds = 0;
  #source = null;

  constructor() {
    super();
    this.#analyser.fftSize = SnippetPlayer.#FREQUENCY_WINDOW;
    this.#analyser.connect(this.#volume);
    this.#volume.connect(this.#audioContext.destination);
  }

  setVolume(volumeShare) {
    this.#volume.gain.value = volumeShare ** 2;
  }

  get levelCount() {
    return this.#analyser.frequencyBinCount;
  }

  async load(previewUrl) {
    this.unload();
    const loading = new AbortController();
    this.#loading = loading;
    const response = await fetch(previewUrl, { signal: loading.signal });
    if (!response.ok) {
      throw new Error(`Превью недоступно: ${response.status}`);
    }

    const encodedAudio = await response.arrayBuffer();
    const audioBuffer = await this.#audioContext.decodeAudioData(encodedAudio);
    loading.signal.throwIfAborted();

    this.#audioBuffer = audioBuffer;
    this.#audibleStartSeconds = this.#findAudibleStart(audioBuffer);
  }

  unload() {
    this.stop();
    this.#loading.abort();
    this.#audioBuffer = null;
  }

  async play(durationSeconds) {
    this.stop();
    const audioBuffer = this.#audioBuffer;
    await this.#audioContext.resume();
    if (audioBuffer === null || audioBuffer !== this.#audioBuffer) {
      return;
    }

    this.stop();
    this.#source = this.#audioContext.createBufferSource();
    this.#source.buffer = audioBuffer;
    this.#source.connect(this.#analyser);
    this.#source.addEventListener("ended", this);
    this.#source.start(0, this.#audibleStartSeconds, durationSeconds);
    this.dispatchEvent(new Event("started"));
  }

  stop() {
    if (this.#source === null) {
      return;
    }

    this.#source.removeEventListener("ended", this);
    this.#source.stop();
    this.#source.disconnect();
    this.#source = null;
    this.dispatchEvent(new Event("stopped"));
  }

  handleEvent() {
    this.#source.disconnect();
    this.#source = null;
    this.dispatchEvent(new Event("stopped"));
  }

  readLevels(levels) {
    this.#analyser.getByteFrequencyData(levels);
  }

  #findAudibleStart(audioBuffer) {
    const samples = audioBuffer.getChannelData(0);
    for (let sampleIndex = 0; sampleIndex < samples.length; sampleIndex++) {
      const amplitude = Math.abs(samples[sampleIndex]);
      if (amplitude >= SnippetPlayer.#AUDIBLE_AMPLITUDE) {
        return sampleIndex / audioBuffer.sampleRate;
      }
    }

    return 0;
  }
}
