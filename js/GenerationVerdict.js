"use strict";

class GenerationVerdict {
  static #GENERATIONS = Object.freeze({
    boomer: {
      name: "бумер",
      phrases: [
        { minimumPercent: 100, text: "Пластинки на антресолях, проигрыватель на ходу. Моё почтение." },
        { minimumPercent: 80, text: "Ты до сих пор звонишь, вместо того чтобы написать." },
        { minimumPercent: 60, text: "На даче у тебя точно есть приёмник, и он работает." },
        { minimumPercent: 40, text: "Эти песни ты выучил на семейных застольях." },
        { minimumPercent: 20, text: "Про пластинки ты знаешь, но держал их как тарелку." },
        { minimumPercent: 0, text: "Дедушка качает головой и делает радио погромче." }
      ]
    },
    genx: {
      name: "икс",
      phrases: [
        { minimumPercent: 100, text: "Ты переписывал эти песни с радио и ненавидел диджея, который болтал поверх." },
        { minimumPercent: 80, text: "Видеосалон, варёнки и плакат на стене. Всё было." },
        { minimumPercent: 60, text: "Кассетник ты помнишь, а куда делись кассеты, уже нет." },
        { minimumPercent: 40, text: "Половину этих песен ты знаешь по дискотекам восьмидесятых в телевизоре." },
        { minimumPercent: 20, text: "Перемотка для тебя это кнопка на экране, а не карандаш." },
        { minimumPercent: 0, text: "Ты думал, что поколение X назвали в честь соцсети." }
      ]
    },
    millennial: {
      name: "миллениал",
      phrases: [
        { minimumPercent: 100, text: "Аська до сих пор в автозагрузке, а спина болит с 2015-го." },
        { minimumPercent: 80, text: "Ты точно перекидывал эти песни по ИК-порту, держа телефоны впритык." },
        { minimumPercent: 60, text: "Косая чёлка была, но фотографии ты удалил." },
        { minimumPercent: 40, text: "Кассету карандашом мотал, но скорее за компанию." },
        { minimumPercent: 20, text: "Про нулевые ты знаешь от старшего брата." },
        { minimumPercent: 0, text: "Что такое «скинь мелодию на телефон», тебе придётся гуглить." }
      ]
    },
    zoomer: {
      name: "зумер",
      phrases: [
        { minimumPercent: 100, text: "Абсолютный вайб. Видео длиннее 15 секунд ты смотришь на 2x." },
        { minimumPercent: 80, text: "Рекомендации в TikTok знают тебя лучше, чем мама." },
        { minimumPercent: 60, text: "Почти слэй, но голосовые ты всё-таки слушаешь." },
        { minimumPercent: 40, text: "Слово «кринж» ты говоришь с небольшой паузой." },
        { minimumPercent: 20, text: "Ты ставишь точку в конце сообщения, и это всех пугает." },
        { minimumPercent: 0, text: "Ок, бумер. Зато у тебя, наверное, есть ипотека." }
      ]
    }
  });

  describe(genreId, correctCount, roundCount) {
    const generation = GenerationVerdict.#GENERATIONS[genreId];
    if (generation === undefined) {
      return null;
    }

    const percent = Math.round(correctCount / roundCount * 100);
    return {
      title: `Ты ${generation.name} на ${percent}%`,
      text: this.#findPhrase(generation.phrases, percent)
    };
  }

  #findPhrase(phrases, percent) {
    for (const { minimumPercent, text } of phrases) {
      if (percent >= minimumPercent) {
        return text;
      }
    }

    return "";
  }
}
