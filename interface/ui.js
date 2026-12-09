"use strict";
const byId = (id) => document.getElementById(id);
const modules = {
  studio: {
    n: "",
    nav: "Обзор",
    title: ["Студия", "инструментов"],
    intro:
      "Исследуйте календарные даты, управляйте сигналом и проверяйте работу программ на контрольных примерах.",
    help: "Выберите инструмент или запустите стенд проверки. Он покажет ожидаемые и фактические результаты. Протокол можно скачать после завершения.",
  },
  review: {
    n: "05",
    nav: "Разбор проекта",
    title: ["Инженерный", "разбор"],
    intro:
      "Приветствие на Django: путь данных, результаты проверок и границы локальной версии.",
    help: "Раскройте нужный критерий. Измерения можно повторить скриптом measure.py. Числа отражают локальный сценарий и не описывают работу публичного сервиса.",
  },
  date: {
    n: "01",
    nav: "Календарь",
    title: ["Календарь", "рождения"],
    intro:
      "Переведите дату в световую матрицу и узнайте, каким был день рождения.",
    help: "Введите день, месяц и год, затем нажмите «Рассчитать дату». Кнопка «Консоль» показывает вывод звёздочками, а кнопка копирования сохраняет его как текст. В исходниках есть самостоятельная консольная программа Python.",
  },
  counter: {
    n: "02",
    nav: "Счётчик",
    title: ["Импульсный", "счётчик"],
    intro:
      "Меняйте сигнал по одному шагу. Шкала показывает положение между двумя пределами.",
    help: "Кнопки «−» и «+» изменяют значение. С клавиатуры используйте стрелки влево и вправо. На каждой границе блокируется только кнопка дальнейшего движения. Круговая стрелка возвращает ноль.",
  },
  hello: {
    n: "03",
    nav: "Приветствие",
    title: ["Карточка", "посетителя"],
    intro: "Введите имя, чтобы получить собственную карточку посетителя.",
    help: "Введите имя длиной до 80 символов и нажмите Submit. В полном приложении Django сохраняет имя в SQLite и связывает карточку с вашей сессией. В отдельном HTML открывается демонстрационный режим.",
  },
  calc: {
    n: "04",
    nav: "Калькулятор",
    title: ["Калькулятор", "с историей"],
    intro:
      "Четыре операции, дробные числа и история, из которой можно повторить расчёт.",
    help: "Введите два числа и выберите операцию. Допускаются точка, запятая и экспоненциальная запись. Enter в поле ввода выполняет сложение. Нажмите на строку истории для повторения расчёта.",
  },
};
const paths = {
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-14 4h3"/>',
  sliders:
    '<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-7 14-7 14 0"/>',
  calc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8 7h8m-8 5h1m4 0h2m-7 4h1m4 0h2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
  matrix:
    '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 9h.1m4.9 0h.1m4.9 0h.1M7 14h.1m4.9 0h.1m4.9 0h.1" stroke-width="2.4"/>',
  tune: '<path d="M5 3v6m0 4v8m7-18v10m0 4v4m7-18v3m0 4v11"/><circle cx="5" cy="11" r="2"/><circle cx="12" cy="15" r="2"/><circle cx="19" cy="8" r="2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V4H4v12h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  orbit:
    '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-40 12 12)"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3m-9 0 1 14h10l1-14m-8 4v6m4-6v6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
};
for (const i of document.querySelectorAll("[data-icon]")) {
  i.innerHTML =
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' +
    paths[i.dataset.icon] +
    "</svg>";
}
let selected = "date",
  phase = 0,
  frame;
function redraw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => drawSculpture(selected, phase));
}
function showModule() {
  const hash = location.hash.slice(1);
  selected = Object.hasOwn(modules, hash)
    ? hash
    : document.body.dataset.default;
  const m = modules[selected];
  for (const p of document.querySelectorAll(".module"))
    p.hidden = p.id !== selected;
  for (const a of document.querySelectorAll("[data-tab]")) {
    if (a.dataset.tab === selected) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  byId("case-code").textContent =
    selected === "review" ? "КЕЙС 05 / АНАЛИЗ" : "ИНСТРУМЕНТ " + m.n + " / 04";
  byId("hero-actions").hidden = selected !== "studio";
  if (selected === "studio")
    byId("case-code").textContent = "СПЕКТР / ВЕРСИЯ 2.0";
  document.body.dataset.active = selected;
  if (
    selected !== "counter" &&
    document.body.classList.contains("counter-focus")
  )
    setCounterFocus(false);
  byId("crumb").textContent = m.nav;
  byId("heading").replaceChildren(
    document.createTextNode(m.title[0]),
    document.createElement("br"),
  );
  const word = document.createElement("span");
  word.textContent = m.title[1];
  byId("heading").append(word);
  byId("intro").textContent = m.intro;
  document.title = m.nav + " · Спектр";
  byId("guide-text").replaceChildren();
  const desc = document.createElement("p");
  desc.textContent = m.help;
  byId("guide-text").append(desc);
  redraw();
}
for (const a of document.querySelectorAll("[data-tab],.brand")) {
  a.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    history.pushState(null, "", a.getAttribute("href"));
    showModule();
    window.scrollTo(0, 0);
  });
}
window.addEventListener("popstate", showModule);
window.addEventListener("hashchange", showModule);
byId("guide-open").onclick = () => byId("guide").showModal();
byId("guide-close").onclick = byId("guide-ok").onclick = () =>
  byId("guide").close();
let toastTimer;
function notify(msg) {
  const box = byId("toast");
  box.textContent = msg;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (box.hidden = true), 2300);
}
const svgNS = "http://www.w3.org/2000/svg";
