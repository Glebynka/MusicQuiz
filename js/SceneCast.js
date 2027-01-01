"use strict";

class SceneCast {
  static #WALKERS = Object.freeze(["man_walking.png", "woman_walking.png", "person_walking.png"]);
  static #LOOTERS = Object.freeze(["loot-tv.svg", "loot-bags.svg", "loot-money.svg", "loot-beer.svg"]);
  static #BALLOONS = Object.freeze({ motion: "rise", sprites: ["balloon.png"], size: 52, seconds: [13, 20], count: 2 });
  static #BIRDS = Object.freeze({ motion: "fly", sprites: ["bird.png"], size: 34, seconds: [16, 26], count: 2 });
  static #STROLL = Object.freeze({ motion: "walk", sprites: SceneCast.#WALKERS, size: 74, seconds: [26, 42], count: 5 });
  static #POLICE = Object.freeze({ motion: "drive", sprites: ["police_car.png"], size: 108, seconds: [9, 14], count: 1 });
  static #HELICOPTER = Object.freeze({ motion: "fly", sprites: ["helicopter.png"], size: 80, seconds: [16, 24], count: 1 });

  static #ROLES = Object.freeze({
    "foreign-10": [
      SceneCast.#STROLL,
      SceneCast.#BIRDS,
      { motion: "drive", sprites: ["taxi.png", "taxi.png", "minibus.png", "pickup_truck.png", "motorcycle.png"], size: 108, seconds: [11, 18], count: 2 }
    ],
    "foreign-20": [
      SceneCast.#BALLOONS,
      { motion: "drive", sprites: ["float-jazz.svg", "float-donut.svg"], size: 138, seconds: [32, 32], count: 2 },
      { motion: "walk", sprites: ["man_dancing.png", "woman_dancing.png"], size: 76, seconds: [30, 44], count: 3 }
    ],
    "foreign-50": [
      SceneCast.#POLICE,
      SceneCast.#HELICOPTER,
      { motion: "run", sprites: SceneCast.#LOOTERS, size: 90, seconds: [9, 15], count: 5 }
    ],
    "foreign-100": [
      { motion: "fall", sprites: ["comet.png"], size: 74, seconds: [2.5, 5], count: 5 },
      { motion: "fly", sprites: ["flying_saucer.png"], size: 80, seconds: [12, 20], count: 1 },
      { motion: "run", sprites: ["ghost.png"], size: 62, seconds: [16, 26], count: 2 },
      { motion: "run", sprites: ["person_running.png", "man_running.png"], size: 76, seconds: [7, 10], count: 1 }
    ],
    "mixed-10": [
      SceneCast.#STROLL,
      SceneCast.#BIRDS,
      { motion: "drive", sprites: ["tram_car.png", "trolleybus.png", "bicycle.png", "motorcycle.png"], size: 118, seconds: [13, 20], count: 2 }
    ],
    "mixed-20": [
      SceneCast.#BALLOONS,
      { motion: "drive", sprites: ["float-love.svg", "float-alaaf.svg"], size: 138, seconds: [32, 32], count: 2 },
      { motion: "walk", sprites: ["man_dancing.png", "woman_dancing.png"], size: 76, seconds: [30, 44], count: 3 }
    ],
    "mixed-50": [
      SceneCast.#POLICE,
      SceneCast.#HELICOPTER,
      { motion: "run", sprites: SceneCast.#LOOTERS, size: 90, seconds: [9, 15], count: 5 }
    ],
    "mixed-100": [
      { motion: "walk", sprites: ["giraffe.png", "deer.png", "horse.png", "rooster.png", "flamingo.png"], size: 92, seconds: [36, 60], count: 4 },
      { motion: "fly", sprites: ["bird.png", "eagle.png", "butterfly.png"], size: 38, seconds: [14, 24], count: 4 }
    ],
    "russian-10": [
      SceneCast.#STROLL,
      SceneCast.#BIRDS,
      { motion: "drive", sprites: ["trolleybus.png", "bicycle.png"], size: 112, seconds: [14, 20], count: 1 }
    ],
    "russian-20": [
      SceneCast.#BALLOONS,
      { motion: "drive", sprites: ["float-maslenitsa.svg", "float-blini.svg"], size: 138, seconds: [32, 32], count: 2 },
      { motion: "run", sprites: ["horse.png"], size: 92, seconds: [9, 14], count: 2 },
      { motion: "walk", sprites: ["man_dancing.png", "woman_dancing.png"], size: 76, seconds: [30, 44], count: 2 }
    ],
    "russian-50": [
      { motion: "drive", sprites: ["police_car.png"], size: 108, seconds: [9, 14], count: 2 },
      SceneCast.#HELICOPTER,
      { motion: "fly", sprites: ["drone.svg"], size: 72, seconds: [14, 24], count: 2 }
    ],
    "russian-100": [
      { motion: "walk", sprites: SceneCast.#WALKERS, size: 72, seconds: [34, 50], count: 3 },
      SceneCast.#POLICE,
      { motion: "fly", sprites: ["drone.svg"], size: 72, seconds: [14, 24], count: 3 }
    ]
  });

  static getRoles(sceneName) {
    return SceneCast.#ROLES[sceneName];
  }
}
