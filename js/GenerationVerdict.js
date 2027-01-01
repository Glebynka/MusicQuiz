"use strict";

class GenerationVerdict {
  static #GENERATIONS = Object.freeze({
    boomer: {
      name: language.pick("бумер", "boomer"),
      phrases: [
        { minimumPercent: 100, text: language.pick("Пластинки на антресолях, проигрыватель на ходу. Моё почтение.", "Vinyl in the attic and a turntable that still works. Respect.") },
        { minimumPercent: 80, text: language.pick("Ты до сих пор звонишь, вместо того чтобы написать.", "You still call instead of texting.") },
        { minimumPercent: 60, text: language.pick("На даче у тебя точно есть приёмник, и он работает.", "You definitely own a radio with an antenna, and it works.") },
        { minimumPercent: 40, text: language.pick("Эти песни ты выучил на семейных застольях.", "You learned these songs at family dinners.") },
        { minimumPercent: 20, text: language.pick("Про пластинки ты знаешь, но держал их как тарелку.", "You know about vinyl, but you held it like a dinner plate.") },
        { minimumPercent: 0, text: language.pick("Дедушка качает головой и делает радио погромче.", "Grandpa shakes his head and turns the radio up.") }
      ]
    },
    genx: {
      name: language.pick("икс", "Gen X"),
      phrases: [
        { minimumPercent: 100, text: language.pick("Ты переписывал эти песни с радио и ненавидел диджея, который болтал поверх.", "You taped these songs off the radio and hated the DJ who talked over them.") },
        { minimumPercent: 80, text: language.pick("Видеосалон, варёнки и плакат на стене. Всё было.", "Video rentals, acid-wash jeans and a poster on the wall. You had it all.") },
        { minimumPercent: 60, text: language.pick("Кассетник ты помнишь, а куда делись кассеты, уже нет.", "You remember the tape deck, but not where the tapes went.") },
        { minimumPercent: 40, text: language.pick("Половину этих песен ты знаешь по дискотекам восьмидесятых в телевизоре.", "You know half of these songs from eighties nights on TV.") },
        { minimumPercent: 20, text: language.pick("Перемотка для тебя это кнопка на экране, а не карандаш.", "To you, rewind is a button on a screen, not a pencil.") },
        { minimumPercent: 0, text: language.pick("Ты думал, что поколение X назвали в честь соцсети.", "You thought Gen X was named after the social network.") }
      ]
    },
    millennial: {
      name: language.pick("миллениал", "millennial"),
      phrases: [
        { minimumPercent: 100, text: language.pick("Аська до сих пор в автозагрузке, а спина болит с 2015-го.", "Your messenger still says “brb”, and your back has hurt since 2015.") },
        { minimumPercent: 80, text: language.pick("Ты точно перекидывал эти песни по ИК-порту, держа телефоны впритык.", "You definitely sent these songs over infrared, holding two phones together.") },
        { minimumPercent: 60, text: language.pick("Косая чёлка была, но фотографии ты удалил.", "You had the side-swept fringe, but you deleted the photos.") },
        { minimumPercent: 40, text: language.pick("Кассету карандашом мотал, но скорее за компанию.", "You did wind a tape with a pencil, but mostly to fit in.") },
        { minimumPercent: 20, text: language.pick("Про нулевые ты знаешь от старшего брата.", "You know about the 2000s from your older brother.") },
        { minimumPercent: 0, text: language.pick("Что такое «скинь мелодию на телефон», тебе придётся гуглить.", "You will have to google what a polyphonic ringtone was.") }
      ]
    },
    zoomer: {
      name: language.pick("зумер", "zoomer"),
      phrases: [
        { minimumPercent: 100, text: language.pick("Абсолютный вайб. Видео длиннее 15 секунд ты смотришь на 2x.", "Absolute vibe. You watch anything over 15 seconds at 2x.") },
        { minimumPercent: 80, text: language.pick("Рекомендации в TikTok знают тебя лучше, чем мама.", "Your TikTok feed knows you better than your mum does.") },
        { minimumPercent: 60, text: language.pick("Почти слэй, но голосовые ты всё-таки слушаешь.", "Almost slay, but you still listen to voice messages.") },
        { minimumPercent: 40, text: language.pick("Слово «кринж» ты говоришь с небольшой паузой.", "You pause a little before saying “cringe”.") },
        { minimumPercent: 20, text: language.pick("Ты ставишь точку в конце сообщения, и это всех пугает.", "You end your texts with a full stop, and it scares everyone.") },
        { minimumPercent: 0, text: language.pick("Ок, бумер. Зато у тебя, наверное, есть ипотека.", "OK, boomer. At least you probably have a mortgage.") }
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
      title: language.pick(`Ты ${generation.name} на ${percent}%`, `You are ${percent}% ${generation.name}`),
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
