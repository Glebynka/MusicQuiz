"use strict";

class SceneParallax {
  #layers = [
    document.getElementById("backdrop"),
    document.getElementById("foreground"),
    document.getElementById("character")
  ];

  constructor() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      return;
    }

    window.addEventListener("pointermove", this, { passive: true });
    window.addEventListener("scroll", this, { passive: true });
  }

  handleEvent(event) {
    if (event.type === "scroll") {
      this.#moveLayers("--scroll", window.scrollY);
      return;
    }

    if (event.pointerType === "mouse") {
      const look = event.clientX / window.innerWidth * 2 - 1;
      this.#moveLayers("--look", look.toFixed(3));
    }
  }

  #moveLayers(property, value) {
    for (const layer of this.#layers) {
      layer.style.setProperty(property, value);
    }
  }
}
