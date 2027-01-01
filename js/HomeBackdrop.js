"use strict";

class HomeBackdrop {
  static #CAPTIONS = Object.freeze({
    10: "Только хиты",
    20: "Хиты и чуть глубже",
    50: "Для знатоков",
    100: "Без пощады"
  });

  static #DESCRIPTIONS = Object.freeze({
    "foreign-10": "Топ 10 каждого артиста. Эти песни играют в любом такси Нью-Йорка, стыдно не узнать.",
    "foreign-20": "Топ 20 каждого артиста. Марди Гра: хиты погромче и пара песен, под которые пляшут только местные.",
    "foreign-50": "Топ 50 каждого артиста. Хиты вынесли вместе с телевизорами, остались песни с альбомов.",
    "foreign-100": "Топ 100 каждого артиста. Конец света: би-сайды, бонус-треки и метеориты.",
    "mixed-10": "Топ 10 каждого артиста. Пиво, крендель и песни, которые знает даже водитель трамвая.",
    "mixed-20": "Топ 20 каждого артиста. Карнавал от Кёльна до Берлина: подпевают все, слова помнит половина.",
    "mixed-50": "Топ 50 каждого артиста. Три часа ночи, техно, и диджей хиты больше не ставит.",
    "mixed-100": "Топ 100 каждого артиста. Людей не осталось, эти песни помнят только жирафы.",
    "russian-10": "Топ 10 каждого артиста. Песни с каждой свадьбы, их знает даже медведь.",
    "russian-20": "Топ 20 каждого артиста. Масленица: блины горячие, песни чуть сложнее.",
    "russian-50": "Топ 50 каждого артиста. Шаг влево от хитов, и ты уже на заметке.",
    "russian-100": "Топ 100 каждого артиста. Хиты по талонам, а в очереди одни редкости."
  });

  #backdrop = document.getElementById("backdrop");
  #homeScreen = document.getElementById("home-screen");
  #sceneSky = document.getElementById("scene-sky");
  #scene = document.getElementById("scene");
  #sceneMiddle = document.getElementById("scene-middle");
  #sceneFront = document.getElementById("scene-front");
  #picture = document.getElementById("character-picture");
  #caption = document.getElementById("character-caption");
  #description = document.getElementById("difficulty-description");
  #regionFilter;
  #popularityFilter;
  #actorPool;

  constructor(regionFilter, popularityFilter, regionPicker, popularityPicker, actorPool) {
    this.#regionFilter = regionFilter;
    this.#popularityFilter = popularityFilter;
    this.#actorPool = actorPool;
    regionPicker.addEventListener("optionchanged", this);
    popularityPicker.addEventListener("optionchanged", this);
    this.#render();
  }

  handleEvent() {
    this.#render();
  }

  #render() {
    const region = this.#regionFilter.selectedOption;
    const popularity = this.#popularityFilter.selectedOption;
    const sceneName = `${region}-${popularity}`;
    this.#applyTheme(this.#backdrop, region, popularity);
    this.#applyTheme(this.#homeScreen, region, popularity);
    this.#sceneSky.src = `scenes/${sceneName}-sky.svg`;
    this.#scene.src = `scenes/${sceneName}.svg`;
    this.#sceneMiddle.src = `scenes/${sceneName}-middle.svg`;
    this.#sceneFront.src = `scenes/${sceneName}-front.svg`;
    this.#picture.src = `scenes/${sceneName}.gif`;
    this.#caption.textContent = HomeBackdrop.#CAPTIONS[popularity];
    this.#description.textContent = HomeBackdrop.#DESCRIPTIONS[sceneName];
    this.#actorPool.playScene(sceneName);
  }

  #applyTheme(element, region, popularity) {
    element.dataset.region = region;
    element.dataset.popularity = popularity;
  }
}
