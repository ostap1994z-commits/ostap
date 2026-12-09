function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}
function downloadText(text, name, type) {
  saveBlob(new Blob([text], { type }), name);
}
function newPoster(eyebrow) {
  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = 900;
  const c = canvas.getContext("2d");
  const bg = c.createLinearGradient(0, 0, 1440, 900);
  bg.addColorStop(0, "#171528");
  bg.addColorStop(0.59, "#332641");
  bg.addColorStop(1, "#855b74");
  c.fillStyle = bg;
  c.fillRect(0, 0, 1440, 900);
  c.save();
  c.translate(1220, 170);
  c.rotate(-0.43);
  for (let i = 0; i < 34; i++) {
    c.beginPath();
    c.ellipse(0, i * 3, 245 - i * 2.7, 62 + i, 0, 0, Math.PI * 2);
    c.strokeStyle = "hsla(" + (269 + i * 2) + ",77%,78%,.32)";
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
  c.fillStyle = "#d7bbff";
  c.font = "600 25px Inter, sans-serif";
  c.fillText("СПЕКТР   /   " + eyebrow, 80, 100);
  c.fillStyle = "#dccce8";
  c.font = "22px Inter, sans-serif";
  c.fillText("Студия инструментов", 80, 834);
  return { canvas, c };
}
async function savePoster(type) {
  if (document.fonts) await document.fonts.ready;
  const isDate = type === "date",
    { canvas, c } = newPoster(isDate ? "КАЛЕНДАРЬ" : "ПРОПУСК");
  if (isDate) {
    const label = byId("selected-date").textContent;
    c.fillStyle = "#fff";
    c.font = "600 78px Inter, sans-serif";
    c.fillText(label, 78, 256, 1250);
    const rows = byId("console-out").textContent.split("\n");
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        c.beginPath();
        c.arc(90 + x * 24, 352 + y * 24, ch === "*" ? 8.5 : 2, 0, Math.PI * 2);
        c.fillStyle = ch === "*" ? "#ffbb83" : "#705361";
        c.fill();
      }),
    );
    const facts = [
      ["ДЕНЬ НЕДЕЛИ", byId("weekday").textContent],
      ["ПОЛНЫХ ЛЕТ", byId("age").textContent],
      ["ТИП ГОДА", byId("leap").textContent],
    ];
    facts.forEach(([key, value], i) => {
      const x = 80 + i * 420;
      c.fillStyle = "#d7bedc";
      c.font = "22px Inter, sans-serif";
      c.fillText(key, x, 625);
      c.fillStyle = "white";
      c.font = "600 46px Inter, sans-serif";
      c.fillText(value, x, 692);
    });
  } else {
    const title = byId("greet-heading").textContent;
    const name = title.replace(/^Здравствуйте, /, "").replace(/!$/, "");
    c.fillStyle = "#e4ccff";
    c.fillRect(80, 210, 7, 280);
    c.fillStyle = "#e3cce4";
    c.font = "36px Inter, sans-serif";
    c.fillText("Карточка посетителя", 113, 284);
    const letters = Array.from(name);
    const rows =
      letters.length > 38
        ? [letters.slice(0, 38).join(""), letters.slice(38).join("")]
        : [name];
    c.fillStyle = "white";
    c.font = "600 80px Inter, sans-serif";
    rows.forEach((line, i) => c.fillText(line, 110, 405 + i * 88, 1200));
    c.fillStyle = "#d6c1df";
    c.font = "27px Inter, sans-serif";
    c.fillText("Персональное приветствие", 110, 640);
  }
  canvas.toBlob((blob) => {
    if (blob) saveBlob(blob, isDate ? "Spektr_Date.png" : "Spektr_Pass.png");
    else notify("Не удалось создать изображение.");
  }, "image/png");
}
byId("date-poster").onclick = () => savePoster("date");
byId("guest-poster").onclick = () => savePoster("guest");
