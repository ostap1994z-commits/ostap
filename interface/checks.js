const offline = document.body.dataset.mode === "demo";
const checks = [
  {
    title: "29 февраля 2000 года",
    expected: "вторник",
    run: () =>
      dateFmt(birthdayFacts(29, 2, 2000, utcDate(2027, 2, 28)).chosen, {
        weekday: "long",
      }),
  },
  {
    title: "День рождения 29.02 в невисокосном году",
    expected: "1 день до 01.03.2027",
    run: () => {
      const f = birthdayFacts(29, 2, 2000, utcDate(2027, 2, 28));
      return (
        f.until +
        " день до " +
        dateFmt(f.next, { day: "2-digit", month: "2-digit", year: "numeric" })
      );
    },
  },
  {
    title: "Несуществующая дата 29.02.1900",
    expected: "дата отклонена",
    run: () => {
      try {
        birthdayFacts(29, 2, 1900, utcDate(2027, 1, 1));
        return "дата принята";
      } catch (e) {
        if (!e.message.includes("такой даты нет")) throw e;
        return "дата отклонена";
      }
    },
  },
  {
    title: "Верхняя граница счётчика",
    expected: "10 · плюс заблокирован",
    run: () => {
      const s = counterState(11);
      return (
        s.value +
        " · " +
        (s.atMax && !s.atMin && s.sign === "positive"
          ? "плюс заблокирован"
          : "ошибка состояния")
      );
    },
  },
  {
    title: "Нижняя граница счётчика",
    expected: "−10 · минус заблокирован",
    run: () => {
      const s = counterState(-11);
      return (
        String(s.value).replace("-", "−") +
        " · " +
        (s.atMin && !s.atMax && s.sign === "negative"
          ? "минус заблокирован"
          : "ошибка состояния")
      );
    },
  },
  {
    title: "9007199254740993 + 1",
    expected: "9007199254740994",
    run: () => evaluateDecimal("9007199254740993", "1", "sum").value,
  },
  {
    title: "1 ÷ 6 с двумя знаками",
    expected: "0,17",
    run: () => evaluateDecimal("1", "6", "quotient", 2).value,
  },
  {
    title: "Деление на ноль",
    expected: "Деление на ноль невозможно.",
    run: () => {
      try {
        return evaluateDecimal("5", "0", "quotient").value;
      } catch (e) {
        return e.message;
      }
    },
  },
  {
    title: "Имя из пробелов",
    expected: "Введите имя.",
    run: () => {
      try {
        return normalizeName("   ");
      } catch (e) {
        return e.message;
      }
    },
  },
  {
    title: offline
      ? "Пробное имя · вкладка браузера"
      : "Пробная запись · Django и SQLite",
    expected: "Спектр",
    run: async () => {
      if (offline) {
        const key = "spektr-diagnostic-" + String(Math.random()).slice(2);
        try {
          sessionStorage.setItem(key, normalizeName("  Спектр  "));
          return sessionStorage.getItem(key);
        } finally {
          sessionStorage.removeItem(key);
        }
      }
      const csrf = document.querySelector('[name="csrfmiddlewaretoken"]').value;
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch("/checks/greeting/", {
          method: "POST",
          credentials: "same-origin",
          headers: { "X-CSRFToken": csrf },
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error("Сервер вернул код " + response.status);
        return (await response.json()).name;
      } finally {
        clearTimeout(timer);
      }
    },
  },
];
let lastRun = null,
  checking = false;
function renderCheck(item) {
  const li = document.createElement("li"),
    mark = document.createElement("span"),
    title = document.createElement("b"),
    details = document.createElement("small");
  mark.textContent = item.ok ? "✓" : "×";
  li.classList.toggle("bad", !item.ok);
  title.textContent = item.title;
  details.textContent =
    "Ожидалось: " + item.expected + " · Получено: " + item.actual;
  li.append(mark, title, details);
  byId("check-rows").append(li);
}
async function runChecks() {
  if (checking) return;
  checking = true;
  byId("run-checks").disabled =
    byId("hero-run").disabled =
    byId("export-protocol").disabled =
      true;
  const started = new Date(),
    start = performance.now(),
    rows = [];
  byId("check-status").textContent = "Выполняется проверка…";
  byId("check-rows").replaceChildren();
  try {
    for (const test of checks) {
      let actual;
      try {
        actual = String(await test.run());
      } catch (e) {
        actual = e.message || String(e);
      }
      const row = {
        title: test.title,
        expected: test.expected,
        actual,
        ok: actual === test.expected,
      };
      rows.push(row);
      renderCheck(row);
    }
    lastRun = { started, rows, elapsed: performance.now() - start };
    byId("check-status").textContent =
      "Пройдено " +
      rows.filter((r) => r.ok).length +
      " из " +
      rows.length +
      " · " +
      (offline ? "HTML / вкладка" : "Django / SQLite");
  } finally {
    checking = false;
    byId("run-checks").disabled = byId("hero-run").disabled = false;
    byId("export-protocol").disabled = !lastRun;
  }
}
byId("run-checks").onclick = runChecks;
byId("hero-run").onclick = () => {
  byId("checks").scrollIntoView({ block: "start" });
  runChecks();
};
byId("export-protocol").onclick = () => {
  if (!lastRun) return;
  const esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const content = lastRun.rows
    .map(
      (r) =>
        "<tr><td>" +
        esc(r.title) +
        "</td><td>" +
        esc(r.expected) +
        "</td><td>" +
        esc(r.actual) +
        "</td><td>" +
        (r.ok ? "Пройдено" : "Ошибка") +
        "</td></tr>",
    )
    .join("");
  const html =
    '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Протокол проверки — Спектр</title><style>body{max-width:920px;margin:6vw auto;padding:0 20px;font:16px/1.5 system-ui;color:#292330}h1{line-height:1.1}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:9px 5px;text-align:left;border-bottom:1px solid #ccc;overflow-wrap:anywhere}@media print{body{margin:0}}</style><h1>Спектр 2.0. Протокол проверки</h1><p>' +
    esc(lastRun.started.toLocaleString("ru-RU")) +
    " · " +
    (offline
      ? "Демонстрационная версия HTML"
      : "Полная версия Django / SQLite") +
    "</p><p>Пройдено " +
    lastRun.rows.filter((r) => r.ok).length +
    " из " +
    lastRun.rows.length +
    ". Длительность прогона: " +
    esc(lastRun.elapsed.toFixed(1)) +
    " мс.</p><table><thead><tr><th>Сценарий</th><th>Ожидалось</th><th>Получено</th><th>Итог</th></tr></thead><tbody>" +
    content +
    "</tbody></table><p>" +
    (offline
      ? "Область проверки имени: отдельный временный ключ sessionStorage."
      : "Область проверки имени: форма Django, чтение из SQLite и откат пробной транзакции.") +
    "</p></html>";
  downloadText(html, "Spektr_Protokol.html", "text/html;charset=utf-8");
};
const tile = byId("tile-matrix"),
  tc = tile.getContext("2d");
if (tc) {
  const text = "29 02";
  for (let row = 0; row < 5; row++) {
    const line = [...text].map((s) => glyphs[s][row]).join(" ");
    [...line].forEach((v, x) => {
      tc.beginPath();
      tc.arc(58 + x * 17, 17 + row * 16, v === "*" ? 5 : 1.5, 0, Math.PI * 2);
      tc.fillStyle = v === "*" ? "#ffd0a3" : "#7f6155";
      tc.fill();
    });
  }
}
