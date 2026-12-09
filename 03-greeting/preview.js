const nameField = byId("id_name");
function showInitial(name) {
  byId("guest-poster").disabled = !name;
  byId("avatar").textContent = name
    ? Array.from(name.trim())[0].toLocaleUpperCase("ru")
    : "✳";
}
function normalizeName(raw) {
  const name = raw.trim();
  if (!name) throw new Error("Введите имя.");
  if (Array.from(name).length > 80)
    throw new Error("Имя должно содержать не более 80 символов.");
  return name;
}
if (document.body.dataset.mode === "demo") {
  let stored = "";
  try {
    stored = sessionStorage.getItem("spektr-name") || "";
  } catch {}
  function showName(name) {
    if (name) byId("greet-heading").textContent = "Здравствуйте, " + name + "!";
    showInitial(name);
  }
  showName(stored);
  byId("greet-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const e = byId("greet-error");
    let name;
    try {
      name = normalizeName(nameField.value);
      e.textContent = "";
    } catch (err) {
      e.textContent = err.message;
      nameField.focus();
      return;
    }
    try {
      sessionStorage.setItem("spektr-name", name);
    } catch {}
    showName(name);
    nameField.value = "";
  });
} else {
  const greeting = byId("greet-heading").textContent;
  if (greeting.startsWith("Здравствуйте, "))
    showInitial(greeting.slice("Здравствуйте, ".length));
}
showModule();
applyDate();
new ResizeObserver(redraw).observe(byId("sculpture"));
