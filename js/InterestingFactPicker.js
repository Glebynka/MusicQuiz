"use strict";

class InterestingFactPicker {
  static #MINIMUM_LENGTH = 50;
  static #MAXIMUM_LENGTH = 320;
  static #MINIMUM_SCORE = 2;
  static #CHOICE_COUNT = 3;
  static #MAXIMUM_QUOTE_COUNT = 3;
  static #BORING_SECTION = language.pick(/^(примечани|ссылк|литератур|источник|дискограф|фильмограф|список|состав|участник|наград|номинац|чарт|хит-парад|позици|сертифик|трек|видеограф|турне|концертн|сингл|альбом|студийн|см\. также|комментар)/iu, /^(?:notes|references|external links|further reading|sources|bibliography|discography|filmography|list|members|personnel|awards|accolades|nominations|charts?|certifications|track listing|videography|tours?|concert|singles|albums|studio|see also|commercial performance|release history|credits)/iu);
  static #GRIM_TOPIC = language.pick(/нападени|насили|изнасил|убий|убит|самоуб|криминал|арест|тюрьм|смерт|умер|погиб|наркот|войн|национальной безопасности/iu, /assault|violen|rape|raping|murder|kill|suicid|criminal|arrest|prison|jail|death|died|dead|deceased|overdose|drug|cocaine|heroin|\bwar\b|abus|cancer/iu);
  static #SENTENCE_BORDER = /(?<=[.!?][»"]?)\s+(?=[«"\p{Lu}])/u;
  static #COMPLETE_SENTENCE = /^[«"\p{Lu}].*\p{L}{3,}[»")]?[.!?][»"]?$/u;
  static #SCORED_PATTERNS = Object.freeze([
    { pattern: language.pick(/скандал|судебн|(?<!\p{L})иск(?:а|у|ом|и)?(?!\p{L})|плагиат|обвин|запрет|запрещ|цензур/iu, /scandal|lawsuit|sued|plagiari|accus|banned|censor|controvers/iu), score: 3 },
    { pattern: language.pick(/случайно|в шутку|розыгрыш|во сне|приснил|за (?:\S+ )?(?:минут|час|ноч)|по легенде|на спор/iu, /accident(?:al)?ly|by accident|as a joke|prank|in a dream|dreamt|dreamed|in (?:\S+ )?(?:minutes|hours?)\b|overnight|legend has it|on a dare|a bet\b/iu), score: 3 },
    { pattern: language.pick(/рекорд(?![-сз]|инг)|гиннес|(?:первы|первой|впервые).{0,40}в истории|самы[йм].{0,30}(?:в мире|в истории)/iu, /world record|guinness|first.{0,40}in history|(?:most|longest|shortest|youngest|oldest|largest|biggest|fastest).{0,30}(?:in the world|in history|of all time|ever)/iu), score: 3 },
    { pattern: language.pick(/назва(?:ние|на|н|ли|ны)\s.{0,60}(?:в честь|происходит|означа|взят|отсыл)|в честь|псевдоним/iu, /named after|name (?:comes|came|is|was|refers|derives)|in honou?r of|pseudonym|stage name|title (?:comes|refers|is a reference)/iu), score: 3 },
    { pattern: language.pick(/вдохнов|посвя[тщ]|написа(?:л|на|ли).{0,40}(?:после|о том|во время)|основан[аы]? на/iu, /inspired|dedicated to|wrote.{0,40}(?:after|about|while|during)|written.{0,40}(?:after|about|while|during)|based on/iu), score: 2 },
    { pattern: language.pick(/отказ|не хотел|не планир|ненавид|не любил|не понрав|поссор|ушёл из|уволен|бросил/iu, /refus|turned down|rejected|did not want|didn't want|hated|disliked|fell out|fired|quit\b|dropped out|walked out/iu), score: 2 },
    { pattern: language.pick(/работал[аи]? (?:продав|официант|грузчик|курьер|учител|таксист|уборщи|на заводе|в магазин|в кафе)|познаком|в детстве|в возрасте|подрабатыв|изначально|первоначально|на самом деле/iu, /worked (?:as|at|in)|met (?:at|in|while|when|through)|childhood|as a child|at (?:the )?age|originally|initially|actually/iu), score: 2 },
    { pattern: language.pick(/чарт|hot 100|сертифи|лейбл|релиз|состоял|платинов|тираж|студийн|величайш|лучших|рейтинг|опрос|рецензи|критик/iu, /chart|hot 100|certifi|label|release|consisted|platinum|copies|studio album|greatest|\bbest\b|rating|poll|review|critic/iu), score: -3 },
    { pattern: language.pick(/^(?:он|она|они|также|однако|но|это|этот|его|её|их|такой|кроме того|затем)(?!\p{L})/iu, /^(?:he|she|they|it|also|however|but|this|these|his|her|their|its|additionally|then|in addition)\b/iu), score: -1 }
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
    const hasPairedStraightQuotes = sentence.split('"').length % 2 === 1;
    return isGoodLength && hasGoodQuotes && hasPairedStraightQuotes && !InterestingFactPicker.#GRIM_TOPIC.test(sentence) && InterestingFactPicker.#COMPLETE_SENTENCE.test(sentence);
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
