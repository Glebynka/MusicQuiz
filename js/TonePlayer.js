"use strict";

class TonePlayer {
  static #START_DELAY_SECONDS = 0.05;
  static #ATTACK_SECONDS = 0.005;
  static #SILENCE = 0.0001;
  static #METRONOME_BEATS = 8;
  static #BEATS_PER_BAR = 4;
  static #CLICK_SECONDS = 0.06;
  static #CHORD_INTERVAL_SECONDS = 0.55;
  static #CHORD_SECONDS = 0.9;
  static #LOWEST_ROOT_PITCH = 48;
  static #MAJOR_CADENCE = Object.freeze([[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7, 12]]);
  static #MINOR_CADENCE = Object.freeze([[0, 3, 7], [5, 8, 12], [7, 11, 14], [0, 3, 7, 12]]);

  #audioContext = new AudioContext();
  #volume = this.#audioContext.createGain();
  #melody = this.#audioContext.createGain();

  constructor() {
    this.#volume.connect(this.#audioContext.destination);
    this.#melody.connect(this.#volume);
  }

  setVolume(volumeShare) {
    this.#volume.gain.value = volumeShare ** 2;
  }

  playMetronome(tempo) {
    const startTime = this.#restartMelody();
    for (let beat = 0; beat < TonePlayer.#METRONOME_BEATS; beat++) {
      const isAccent = beat % TonePlayer.#BEATS_PER_BAR === 0;
      const frequency = isAccent ? 1500 : 1000;
      const beatTime = startTime + beat * 60 / tempo;
      this.#scheduleTone("square", frequency, beatTime, TonePlayer.#CLICK_SECONDS, 0.35);
    }
  }

  playCadence(noteIndex, isMinor) {
    const startTime = this.#restartMelody();
    const cadence = isMinor ? TonePlayer.#MINOR_CADENCE : TonePlayer.#MAJOR_CADENCE;
    const rootPitch = TonePlayer.#LOWEST_ROOT_PITCH + noteIndex;
    for (let chordIndex = 0; chordIndex < cadence.length; chordIndex++) {
      const chordTime = startTime + chordIndex * TonePlayer.#CHORD_INTERVAL_SECONDS;
      this.#scheduleChord(rootPitch, cadence[chordIndex], chordTime);
    }
  }

  stop() {
    this.#melody.disconnect();
  }

  #restartMelody() {
    this.stop();
    this.#melody = this.#audioContext.createGain();
    this.#melody.connect(this.#volume);
    this.#audioContext.resume();
    return this.#audioContext.currentTime + TonePlayer.#START_DELAY_SECONDS;
  }

  #scheduleChord(rootPitch, intervals, startTime) {
    for (const interval of intervals) {
      const frequency = this.#convertPitchToFrequency(rootPitch + interval);
      this.#scheduleTone("triangle", frequency, startTime, TonePlayer.#CHORD_SECONDS, 0.16);
    }
  }

  #convertPitchToFrequency(pitch) {
    return 440 * 2 ** ((pitch - 69) / 12);
  }

  #scheduleTone(waveform, frequency, startTime, durationSeconds, loudness) {
    const oscillator = this.#audioContext.createOscillator();
    const envelope = this.#audioContext.createGain();
    const endTime = startTime + durationSeconds;
    oscillator.type = waveform;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(TonePlayer.#SILENCE, startTime);
    envelope.gain.exponentialRampToValueAtTime(loudness, startTime + TonePlayer.#ATTACK_SECONDS);
    envelope.gain.exponentialRampToValueAtTime(TonePlayer.#SILENCE, endTime);
    oscillator.connect(envelope);
    envelope.connect(this.#melody);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }
}
