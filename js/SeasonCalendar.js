"use strict";

class SeasonCalendar {
  isActive(season, date) {
    const monthDay = this.#formatMonthDay(date);
    if (season.from <= season.to) {
      return monthDay >= season.from && monthDay <= season.to;
    }

    return monthDay >= season.from || monthDay <= season.to;
  }

  #formatMonthDay(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}-${day}`;
  }
}
