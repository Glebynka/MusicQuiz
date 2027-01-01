"use strict";

class HomeBackdrop {
  static #CAPTIONS = Object.freeze({
    10: language.pick("Только хиты", "Hits only"),
    20: language.pick("Хиты и чуть глубже", "Hits and a bit deeper"),
    50: language.pick("Для знатоков", "For experts"),
    100: language.pick("Без пощады", "No mercy")
  });

  static #DESCRIPTIONS = Object.freeze({
    "foreign-10": language.pick("Топ 10 каждого артиста. Эти песни играют в любом такси Нью-Йорка, стыдно не узнать.", "Top 10 of every artist. These songs play in every New York taxi, so no excuses."),
    "foreign-20": language.pick("Топ 20 каждого артиста. Марди Гра: хиты погромче и пара песен, под которые пляшут только местные.", "Top 20 of every artist. Mardi Gras: louder hits and a few songs only the locals dance to."),
    "foreign-50": language.pick("Топ 50 каждого артиста. Хиты вынесли вместе с телевизорами, остались песни с альбомов.", "Top 50 of every artist. The hits were looted along with the TVs, only album tracks are left."),
    "foreign-100": language.pick("Топ 100 каждого артиста. Конец света: би-сайды, бонус-треки и метеориты.", "Top 100 of every artist. The end of the world: B-sides, bonus tracks and meteorites."),
    "mixed-10": language.pick("Топ 10 каждого артиста. Пиво, крендель и песни, которые знает даже водитель трамвая.", "Top 10 of every artist. Beer, pretzels and songs even the tram driver knows."),
    "mixed-20": language.pick("Топ 20 каждого артиста. Карнавал от Кёльна до Берлина: подпевают все, слова помнит половина.", "Top 20 of every artist. Carnival from Cologne to Berlin: everyone sings along, half know the words."),
    "mixed-50": language.pick("Топ 50 каждого артиста. Три часа ночи, техно, и диджей хиты больше не ставит.", "Top 50 of every artist. Three in the morning, techno, and the DJ is done playing hits."),
    "mixed-100": language.pick("Топ 100 каждого артиста. Людей не осталось, эти песни помнят только жирафы.", "Top 100 of every artist. No people left, only giraffes remember these songs."),
    "russian-10": language.pick("Топ 10 каждого артиста. Песни с каждой свадьбы, их знает даже медведь.", "Top 10 of every artist. Songs from every Russian wedding, even the bear knows them."),
    "russian-20": language.pick("Топ 20 каждого артиста. Масленица: блины горячие, песни чуть сложнее.", "Top 20 of every artist. Maslenitsa, the pancake festival: hot blini, slightly harder songs."),
    "russian-50": language.pick("Топ 50 каждого артиста. Шаг влево от хитов, и ты уже на заметке.", "Top 50 of every artist. One step away from the hits and you are on the watch list."),
    "russian-100": language.pick("Топ 100 каждого артиста. Хиты по талонам, а в очереди одни редкости.", "Top 100 of every artist. Hits are rationed, and the queue is all rarities.")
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
