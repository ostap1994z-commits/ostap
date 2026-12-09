const answer = byId("answer");
const signs = { sum: "+", difference: "−", product: "×", quotient: "÷" };
let records = [];
function paintHistory() {
  const list = byId("history");
  list.replaceChildren();
  byId("history-empty").hidden = records.length > 0;
  byId("clear-history").disabled = !records.length;
  byId("calc-csv").disabled = !records.length;
  for (const entry of records) {
    const li = document.createElement("li"),
      button = document.createElement("button"),
      strong = document.createElement("strong");
    button.type = "button";
    button.textContent = entry.a + " " + signs[entry.operation] + " " + entry.b;
    strong.textContent = entry.value;
    button.append(strong);
    button.onclick = () => {
      byId("first").value = entry.a;
      byId("second").value = entry.b;
      byId("digits").value = String(entry.places);
      calculate(entry.operation, false);
    };
    li.append(button);
    list.append(li);
  }
}
function calculate(operation, remember = true) {
  answer.classList.remove("error");
  try {
    const a = byId("first").value.trim(),
      b = byId("second").value.trim();
    const places = Number(byId("digits").value);
    const { value, rounded } = evaluateDecimal(a, b, operation, places);
    byId("calc-label").textContent = rounded
      ? "Результат · округлено до " + places + " знаков"
      : "Результат";
    answer.textContent = value;
    if (remember) {
      records.unshift({ a, b, operation, value, places });
      records = records.slice(0, 8);
      paintHistory();
    }
  } catch (error) {
    byId("calc-label").textContent = "Результат";
    answer.textContent = error.message;
    answer.classList.add("error");
  }
}
byId("calc-form").addEventListener("submit", (event) => {
  event.preventDefault();
  calculate(event.submitter?.dataset.operation || "sum");
});
byId("clear-history").onclick = () => {
  records = [];
  paintHistory();
};

byId("calc-csv").onclick = () => {
  const labels = {
    sum: "Сумма",
    difference: "Разность",
    product: "Произведение",
    quotient: "Деление",
  };
  const quote = (x) => '"' + String(x).replaceAll('"', '""') + '"';
  const rows = [
    ["Число A", "Операция", "Число B", "Результат", "Знаков при делении"],
    ...records.map((r) => [
      r.a,
      labels[r.operation],
      r.b,
      r.value,
      r.operation === "quotient" ? r.places : "",
    ]),
  ];
  downloadText(
    "\uFEFF" + rows.map((row) => row.map(quote).join(";")).join("\r\n"),
    "Spektr_Calculations.csv",
    "text/csv;charset=utf-8",
  );
};
