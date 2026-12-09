// Одна и та же таблица глифов используется в Python, SVG и текстовом выводе.
const glyphs = BIRTHDAY_GLYPHS;
function paintDate(text) {
  const grid = byId("led");
  const rows = Array.from({ length: 5 }, (_, i) =>
    [...text].map((ch) => glyphs[ch][i]).join(" "),
  );
  byId("console-out").textContent = rows.join("\n");
  grid.setAttribute("aria-label", "Дата " + text.trim().replaceAll(" ", "."));
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 " + rows[0].length * 6 + " 30");
  svg.setAttribute("aria-hidden", "true");
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < rows[y].length; x++) {
      const c = document.createElementNS(svgNS, "circle");
      c.setAttribute("cx", x * 6 + 3);
      c.setAttribute("cy", y * 6 + 3);
      const on = rows[y][x] === "*";
      c.setAttribute("r", on ? "2.35" : "1.0");
      c.setAttribute("fill", on ? "#ffbb7a" : "#513c34");
      svg.append(c);
    }
  grid.replaceChildren(svg);
}
const utcDate = (y, m, d) => {
  const a = new Date(0);
  a.setUTCFullYear(y, m - 1, d);
  return a;
};
const dayMs = 86400000;
function birthdayFacts(day, month, year, today) {
  const chosen = utcDate(year, month, day);
  if (
    ![day, month, year].every(Number.isInteger) ||
    year < 1 ||
    year > 9999 ||
    chosen.getUTCFullYear() !== year ||
    chosen.getUTCMonth() + 1 !== month ||
    chosen.getUTCDate() !== day
  )
    throw new Error("Проверьте день, месяц и год: такой даты нет.");
  if (chosen > today) throw new Error("Дата рождения находится в будущем.");
  const cy = today.getUTCFullYear(),
    thisBirthday = utcDate(cy, month, day);
  const before = today < thisBirthday;
  const next =
    today <= thisBirthday ? thisBirthday : utcDate(cy + 1, month, day);
  const prev = utcDate(next.getUTCFullYear() - 1, month, day);
  return {
    chosen,
    next,
    age: cy - year - Number(before),
    leap: utcDate(year, 3, 0).getUTCDate() === 29,
    lived: Math.round((today - chosen) / dayMs),
    until: Math.round((next - today) / dayMs),
    progress: (today - prev) / (next - prev),
  };
}
const dateFmt = (date, options) =>
  new Intl.DateTimeFormat("ru", { ...options, timeZone: "UTC" }).format(date);
function updateMonth(f) {
  const { chosen } = f,
    y = chosen.getUTCFullYear(),
    m = chosen.getUTCMonth() + 1;
  byId("month-title").textContent = dateFmt(chosen, {
    month: "long",
    year: "numeric",
  });
  byId("ordinal-day").textContent =
    "ДЕНЬ " + (1 + Math.round((chosen - utcDate(y, 1, 1)) / dayMs));
  const grid = byId("month-grid");
  grid.replaceChildren();
  for (const h of ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]) {
    const b = document.createElement("b");
    b.textContent = h;
    grid.append(b);
  }
  const offset = (utcDate(y, m, 1).getUTCDay() + 6) % 7,
    days = utcDate(y, m + 1, 0).getUTCDate();
  for (let i = 1 - offset; i <= days; i++) {
    const node = document.createElement("span");
    if (i > 0) node.textContent = i;
    if (i === chosen.getUTCDate()) node.className = "picked";
    grid.append(node);
  }
  byId("next-days").textContent =
    f.until === 0
      ? "Сегодня!"
      : new Intl.NumberFormat("ru", {
          style: "unit",
          unit: "day",
          unitDisplay: "long",
        }).format(f.until);
  byId("next-date").textContent = dateFmt(f.next, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  byId("year-progress").style.width =
    Math.max(0, Math.min(100, f.progress * 100)) + "%";
  byId("life-days").textContent =
    "Дней с даты рождения: " + f.lived.toLocaleString("ru") + ".";
}
function applyDate() {
  const raw = ["day", "month", "year"].map((id) => byId(id).value.trim()),
    today = new Date();
  const error = byId("date-error");
  let facts;
  try {
    if (!raw.every((v) => /^\d+$/.test(v)))
      throw new Error("Укажите день, месяц и год цифрами.");
    facts = birthdayFacts(
      ...raw.map(Number),
      utcDate(today.getFullYear(), today.getMonth() + 1, today.getDate()),
    );
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
    return;
  }
  error.hidden = true;
  const { chosen, age, leap } = facts;
  const weekday = dateFmt(chosen, { weekday: "long" });
  byId("selected-date").textContent = dateFmt(chosen, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  byId("weekday").textContent = weekday[0].toUpperCase() + weekday.slice(1);
  byId("age").textContent = age;
  byId("leap").textContent = leap ? "Високосный" : "Обычный";
  paintDate(
    raw
      .map((v, i) => String(Number(v)).padStart(i === 2 ? 4 : 2, "0"))
      .join(" "),
  );
  updateMonth(facts);
  phase =
    ((chosen - utcDate(chosen.getUTCFullYear(), 1, 1)) /
      dayMs /
      (leap ? 366 : 365)) *
    0.55;
  redraw();
}
byId("date-form").addEventListener("submit", (e) => {
  e.preventDefault();
  applyDate();
});
for (const button of document.querySelectorAll("[data-date]")) {
  button.onclick = () => {
    const [y, m, d] = button.dataset.date.split("-");
    byId("year").value = y;
    byId("month").value = m;
    byId("day").value = d;
    applyDate();
  };
}
function dateMode(consoleMode) {
  byId("console-out").hidden = !consoleMode;
  byId("led").hidden = consoleMode;
  byId("console-tab").setAttribute("aria-pressed", String(consoleMode));
  byId("led-tab").setAttribute("aria-pressed", String(!consoleMode));
  byId("screen-format").textContent = consoleMode ? "ТЕКСТ" : "LED";
}
byId("led-tab").onclick = () => dateMode(false);
byId("console-tab").onclick = () => dateMode(true);
byId("copy-stars").onclick = async () => {
  const value = byId("console-out").textContent;
  try {
    await navigator.clipboard.writeText(value);
    notify("Дата скопирована");
  } catch {
    dateMode(true);
    const r = document.createRange();
    r.selectNodeContents(byId("console-out"));
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    notify("Текст выделен. Используйте команду «Копировать».");
  }
};
