"use strict";

class InterestingFactPicker {
  static #MINIMUM_LENGTH = 50;
  static #MAXIMUM_LENGTH = 320;
  static #MINIMUM_SCORE = 2;
  static #CHOICE_COUNT = 3;
  static #MAXIMUM_QUOTE_COUNT = 3;
  static #BORING_SECTION = /^(примечани|ссылк|литератур|источник|дискограф|фильмограф|список|состав|участник|наград|номинац|чарт|хит-парад|позици|сертифик|трек|видеограф|турне|концертн|сингл|альбом|студийн|см\. также|комментар)/iu;
  static #GRIM_TOPIC = /нападени|насили|изнасил|убий|убит|самоуб|криминал|арест|тюрьм|смерт|умер|погиб|наркот|войн|национальной безопасности/iu;
  static #SENTENCE_BORDER = /(?<=[.!?][»"]?)\s+(?=[«"\p{Lu}])/u;
  static #COMPLETE_SENTENCE = /^[«"\p{Lu}].*\p{L}{3,}[»")]?[.!?][»"]?$/u;
  static #SCORED_PATTERNS = Object.freeze([
    { pattern: /скандал|судебн|(?<!\p{L})иск(?:а|у|ом|и)?(?!\p{L})|плагиат|обвин|запрет|запрещ|цензур/iu, score: 3 },
    { pattern: /случайно|в шутку|розыгрыш|во сне|приснил|за (?:\S+ )?(?:минут|час|ноч)|по легенде|на спор/iu, score: 3 },
    { pattern: /рекорд(?![-сз]|инг)|гиннес|(?:первы|первой|впервые).{0,40}в истории|самы[йм].{0,30}(?:в мире|в истории)/iu, score: 3 },
    { pattern: /назва(?:ние|на|н|ли|ны)\s.{0,60}(?:в честь|происходит|означа|взят|отсыл)|в честь|псевдоним/iu, score: 3 },
    { pattern: /вдохнов|посвя[тщ]|написа(?:л|на|ли).{0,40}(?:после|о том|во время)|основан[аы]? на/iu, score: 2 },
    { pattern: /отказ|не хотел|не планир|ненавид|не любил|не понрав|поссор|ушёл из|уволен|бросил/iu, score: 2 },
    { pattern: /работал[аи]? (?:продав|официант|грузчик|курьер|учител|таксист|уборщи|на заводе|в магазин|в кафе)|познаком|в детстве|в возрасте|подрабатыв|изначально|первоначально|на самом деле/iu, score: 2 },
    { pattern: /чарт|hot 100|сертифи|лейбл|релиз|состоял|платинов|тираж|студийн|величайш|лучших|рейтинг|опрос|рецензи|критик/iu, score: -3 },
    { pattern: /^(?:он|она|они|также|однако|но|это|этот|его|её|их|такой|кроме того|затем)(?!\p{L})/iu, score: -1 }
  ]);

  pickSentence(article) {
    const ratedSentences = [];
    for (const sentence of this.#collectSentences(article)) {
      const score = this.#rateSentence(sentence);
      if (score >= InterestingFactPicker.#MINIMUM_SCORE) {
        ratedSentences.push({ sentence, score });
      }
    }

    if (ratedSentences.length === 0) {
      return null;
    }

    ratedSentences.sort(this.#compareByScore);
    const choiceCount = Math.min(ratedSentences.length, InterestingFactPicker.#CHOICE_COUNT);
    const choiceIndex = Math.floor(Math.random() * choiceCount);
    return ratedSentences[choiceIndex].sentence;
  }

  #compareByScore(first, second) {
    return second.score - first.score;
  }

  #collectSentences(article) {
    const sentences = [];
    let isBoringSection = false;
    for (const line of article.split("\n")) {
      const heading = line.match(/^=+\s*(.+?)\s*=+$/u);
      if (heading !== null) {
        isBoringSection = InterestingFactPicker.#BORING_SECTION.test(heading[1]);
      } else if (!isBoringSection) {
        const lineSentences = this.#splitIntoSentences(line);
        sentences.push(...lineSentences);
      }
    }

    return sentences;
  }

  #splitIntoSentences(line) {
    const lineWithoutNotes = line.replace(/\s*\([^()]*\)/gu, "").replace(/\[[^\]]*\]/gu, "");
    const sentences = [];
    for (const part of lineWithoutNotes.split(InterestingFactPicker.#SENTENCE_BORDER)) {
      const sentence = part.trim();
      if (this.#isReadable(sentence)) {
        sentences.push(sentence);
      }
    }

    return sentences;
  }

  #isReadable(sentence) {
    const isGoodLength = sentence.length >= InterestingFactPicker.#MINIMUM_LENGTH && sentence.length <= InterestingFactPicker.#MAXIMUM_LENGTH;
    const openingQuoteCount = sentence.split("«").length - 1;
    const closingQuoteCount = sentence.split("»").length - 1;
    const hasGoodQuotes = openingQuoteCount === closingQuoteCount && openingQuoteCount <= InterestingFactPicker.#MAXIMUM_QUOTE_COUNT;
    return isGoodLength && hasGoodQuotes && !InterestingFactPicker.#GRIM_TOPIC.test(sentence) && InterestingFactPicker.#COMPLETE_SENTENCE.test(sentence);
  }

  #rateSentence(sentence) {
    let totalScore = 0;
    for (const { pattern, score } of InterestingFactPicker.#SCORED_PATTERNS) {
      if (pattern.test(sentence)) {
        totalScore += score;
      }
    }

    return totalScore;
  }
}
