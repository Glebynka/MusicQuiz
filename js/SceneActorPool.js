"use strict";

class SceneActorPool {
  static #SIZE = 12;

  #actors = [];
  #reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  constructor() {
    const skyStage = document.getElementById("sky-actors");
    const streetStage = document.getElementById("street-actors");
    for (let actorIndex = 0; actorIndex < SceneActorPool.#SIZE; actorIndex++) {
      this.#actors.push(new SceneActor(skyStage, streetStage));
    }
  }

  playScene(sceneName) {
    this.#stopActors();
    if (this.#reducedMotion.matches) {
      return;
    }

    let actorIndex = 0;
    for (const role of SceneCast.getRoles(sceneName)) {
      for (let roleIndex = 0; roleIndex < role.count; roleIndex++) {
        this.#actors[actorIndex].play(role, roleIndex);
        actorIndex++;
      }
    }
  }

  #stopActors() {
    for (const actor of this.#actors) {
      actor.stop();
    }
  }
}
