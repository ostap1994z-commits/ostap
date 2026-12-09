"""Сборка автономных страниц и шаблона Django. Требуется только Python 3."""
import base64
import json
from pathlib import Path
from runpy import run_path

ROOT = Path(__file__).resolve().parent

def read(name):
    return (ROOT / name).read_text(encoding="utf-8")

def build():
    faces = []
    for script, ranges in (("cyrillic", "U+0400-052F,U+2116"), ("latin", "U+0000-00FF,U+2000-206F,U+20AC,U+2190-21FF,U+2212")):
        font = ROOT / f"interface/fonts/inter-{script}-wght-normal.woff2"
        if not font.is_file():
            continue
        data = base64.b64encode(font.read_bytes()).decode("ascii")
        faces.append("@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:swap;"
                     f"src:url(data:font/woff2;base64,{data}) format('woff2');unicode-range:{ranges}" + "}")
    license_text = read("interface/fonts/LICENSE.txt").replace("*/", "* /")
    styles = "/* " + license_text + " */\n" + "\n".join(faces) + read("interface/studio.css") + read("interface/edition.css")
    shell = read("interface/base.html").replace("@@STUDIO@@", read("interface/studio.html")).replace("@@REVIEW@@", read("interface/review.html")).replace("@@CSS@@", styles)
    scripts = ["interface/sculpture.js", "interface/ui.js", "interface/exports.js", "01-birthday/panel.js",
               "02-counter/counter.js", "04-calculator/decimal.js", "04-calculator/calculator.js", "03-greeting/preview.js", "interface/checks.js", "interface/tour.js"]
    js = "\n".join(read(name) for name in scripts)
    glyphs = run_path(str(ROOT / "01-birthday/birthday.py"))["DIGITS"]
    shell = shell.replace("@@JS@@", js.replace("BIRTHDAY_GLYPHS", json.dumps(glyphs)))
    offline = dict(MODE="demo",SERVICE="Деморежим · вкладка",GREETING="Как вас зовут?",
                   TOKEN="",VALUE="",ERROR="",NOTE="В этом HTML имя хранится в текущей вкладке. Для записи в базу запустите полное приложение.")
    real = dict(MODE="server",SERVICE="Django · SQLite",
                GREETING="{% if name %}Здравствуйте, {{ name }}!{% else %}Как вас зовут?{% endif %}",
                TOKEN="{% csrf_token %}", VALUE="{{ form.name.value|default_if_none:'' }}",
                ERROR="{% for error in form.name.errors %}{{ error }} {% endfor %}",
                NOTE="Имя сохраняется в SQLite. Карточка привязана к сессии этого браузера.")
    def output(filename, default, values):
        result = shell
        for key,value in dict(values, DEFAULT=default).items():
            result = result.replace("@@"+key+"@@", value)
        if "@@" in result:
            raise ValueError("В сборке остался незаполненный маркер")
        if values is real:
            result = result.replace("</head>", "<noscript><style>#hello[hidden]{display:block!important}.module:not(#hello),.hero,.rail nav,.helpbtn{display:none!important}</style></noscript></head>")
        (ROOT / filename).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / filename).write_text(result, encoding="utf-8")
    output("Spektr.html", "studio", offline)
    output("02-counter/index.html", "counter", offline)
    output("04-calculator/index.html", "calc", offline)
    output("03-greeting/greeting/templates/greeting/home.html", "hello", real)

if __name__ == "__main__":
    build()
