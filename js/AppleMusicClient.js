"use strict";

class AppleMusicClient {
  static #TIMEOUT_MILLISECONDS = 90000;
  static #SONGS_PER_ARTIST = 200;

  #requestNumber = 0;

  async findPopularTracks(artistIds, cancellationSignal) {
    cancellationSignal.throwIfAborted();
    this.#requestNumber++;
    const callbackName = `appleMusicCallback${this.#requestNumber}`;
    const loading = Promise.withResolvers();
    const timeoutError = new Error("Apple Music не ответил вовремя");
    const timeoutId = setTimeout(loading.reject, AppleMusicClient.#TIMEOUT_MILLISECONDS, timeoutError);
    const script = this.#createScript(artistIds, callbackName);
    window[callbackName] = loading.resolve;
    script.addEventListener("error", loading.reject);
    cancellationSignal.addEventListener("abort", loading.reject);
    document.head.append(script);
    try {
      const response = await loading.promise;
      return response.results;
    } finally {
      clearTimeout(timeoutId);
      cancellationSignal.removeEventListener("abort", loading.reject);
      script.remove();
      delete window[callbackName];
    }
  }

  #createScript(artistIds, callbackName) {
    const parameters = new URLSearchParams({
      id: artistIds.join(","),
      entity: "song",
      limit: AppleMusicClient.#SONGS_PER_ARTIST,
      country: "US",
      callback: callbackName
    });
    const script = document.createElement("script");
    script.src = `https://itunes.apple.com/lookup?${parameters}`;
    return script;
  }
}
