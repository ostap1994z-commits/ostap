const tourSteps = [
  {
    module: "date",
    title: "Дата, которую легко проверить",
    text: "Для 29 февраля 2000 года сравним день недели и тип года. Вкладка «Консоль» показывает те же цифры звёздочками.",
    run: () => {
      document.querySelector('[data-date="2000-02-29"]').click();
      dateMode(false);
      return {
        ok:
          byId("weekday").textContent === "Вторник" &&
          byId("leap").textContent === "Високосный",
        actual: byId("weekday").textContent + " · " + byId("leap").textContent,
      };
    },
  },
  {
    module: "counter",
    title: "Верхняя граница сигнала",
    text: "Доведём счётчик от нуля до десяти. На графике останутся шаги, а кнопка «плюс» станет недоступной.",
    run: () => {
      byId("reset-count").click();
      for (let i = 0; i < 10; i++) byId("plus").click();
      return {
        ok: byId("plus").disabled && byId("result").textContent === "10",
        actual:
          "Счётчик " +
          byId("result").textContent +
          " · плюс " +
          (byId("plus").disabled ? "заблокирован" : "доступен"),
      };
    },
  },
  {
    module: "hello",
    title: "Куда сохраняется имя",
    text: offline
      ? "Проверим запись и чтение пробного имени в изолированном ключе вкладки. Полный запуск отдельно проверяет SQLite."
      : "Сохраним пробное имя через форму Django, прочитаем из SQLite и откатим запись. Ваша карточка сохраняется.",
    run: async () => {
      const actual = await checks[checks.length - 1].run();
      return {
        ok: actual === "Спектр",
        actual:
          actual +
          " · " +
          (offline
            ? "вкладка браузера"
            : "SQLite, пробная транзакция отменена"),
      };
    },
  },
  {
    module: "calc",
    title: "Сложение за пределом точности Number",
    text: "Прибавим единицу к 9007199254740993. Калькулятор хранит десятичные числа через целый коэффициент BigInt и степень десятки.",
    run: () => {
      byId("first").value = "9007199254740993";
      byId("second").value = "1";
      document.querySelector('[data-operation="sum"]').click();
      const actual = byId("answer").textContent;
      return { ok: actual === "9007199254740994", actual };
    },
  },
  {
    module: "review",
    title: "Защитить инженерное решение",
    text: "Откроем критерий «Производительность». Здесь важно объяснить условия замера, число обращений к базе и границы результата.",
    run: () => {
      const details = [...document.querySelectorAll("#review details")];
      details.forEach(
        (d) =>
          (d.open =
            d.querySelector("summary").textContent === "Производительность"),
      );
      return {
        ok: details.length === 9 && details.some((d) => d.open),
        actual: details.length + " критериев · открыта методика измерения",
      };
    },
  },
];
let tourIndex = -1,
  tourEpoch = 0;
function gotoTour(index) {
  tourIndex = index;
  tourEpoch++;
  const step = tourSteps[index];
  history.replaceState(null, "", "#" + step.module);
  showModule();
  byId("tour-bar").hidden = false;
  byId("tour-step").textContent =
    "ЗАЩИТА / " + (index + 1) + " ИЗ " + tourSteps.length;
  byId("tour-title").textContent = step.title;
  byId("tour-text").textContent = step.text;
  byId("tour-result").textContent = "";
  byId("tour-try").disabled = false;
  byId("tour-prev").disabled = index === 0;
  byId("tour-next").textContent =
    index === tourSteps.length - 1 ? "К протоколу →" : "Дальше →";
  window.scrollTo(0, 0);
}
function stopTour() {
  tourIndex = -1;
  tourEpoch++;
  byId("tour-bar").hidden = true;
}
byId("tour-prev").onclick = () => {
  if (tourIndex > 0) gotoTour(tourIndex - 1);
};
byId("tour-next").onclick = () => {
  if (tourIndex < tourSteps.length - 1) gotoTour(tourIndex + 1);
  else {
    stopTour();
    history.replaceState(null, "", "#studio");
    showModule();
    byId("hero-run").click();
  }
};
byId("tour-close").onclick = stopTour;
byId("tour-try").onclick = async () => {
  const epoch = tourEpoch;
  byId("tour-try").disabled = true;
  try {
    const r = await tourSteps[tourIndex].run();
    if (epoch === tourEpoch)
      byId("tour-result").textContent =
        (r.ok ? "Пройдено" : "Расхождение") + " · " + r.actual;
  } catch (e) {
    if (epoch === tourEpoch)
      byId("tour-result").textContent = "Проверка прервана: " + e.message;
  } finally {
    if (epoch === tourEpoch) byId("tour-try").disabled = false;
  }
};
for (const a of document.querySelectorAll("[data-tab],.brand"))
  a.addEventListener("click", () => {
    if (tourIndex >= 0) stopTour();
  });
window.addEventListener("hashchange", () => {
  if (tourIndex >= 0 && location.hash !== "#" + tourSteps[tourIndex].module)
    stopTour();
  if (location.hash === "#tour") gotoTour(0);
});
if (location.hash === "#tour") gotoTour(0);
