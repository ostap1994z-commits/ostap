"""Приёмочные сценарии. Требуется Playwright и установленный Chromium."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CAPTURES = os.getenv("SPEKTR_SCREENSHOTS")


def capture(page, name):
    if CAPTURES:
        path = Path(CAPTURES)
        path.mkdir(parents=True, exist_ok=True)
        page.evaluate("document.fonts.ready")
        page.screenshot(path=path / (name + ".png"), full_page=True, animations="disabled")


def open_module(page, name):
    page.locator(f'nav [data-tab="{name}"]').click()
    expect(page.locator("#" + name)).to_be_visible()


def check_download(page, selector, kind):
    with page.expect_download() as downloaded:
        page.locator(selector).click()
    data=Path(downloaded.value.path()).read_bytes()
    if kind=="png":
        assert data[:8]==bytes.fromhex("89504e470d0a1a0a")
        assert int.from_bytes(data[16:20],"big")==1440 and int.from_bytes(data[20:24],"big")==900
    elif kind=="protocol":
        assert "Пройдено 10 из 10" in data.decode("utf-8")
    elif kind=="csv":
        assert "Операция" in data.decode("utf-8-sig") and ";" in data.decode("utf-8-sig")


def run_workspace(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 900}, locale="ru-RU")
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto((ROOT / "Spektr.html").as_uri())
    expect(page.locator("#studio")).to_be_visible()
    capture(page, f"studio-{width}")
    page.locator("#hero-run").click()
    expect(page.locator("#check-status")).to_contain_text("10 из 10")
    assert page.locator("#check-rows li").count() == 10
    check_download(page, "#export-protocol", "protocol")
    page.locator("a[data-tab=date]").first.click()
    expect(page.locator("#weekday")).to_have_text("Вторник")
    expect(page.locator("#leap")).to_have_text("Високосный")
    capture(page, f"calendar-{width}")
    expect(page.locator(".month-grid .picked")).to_have_text("29")
    check_download(page, "#date-poster", "png")
    page.locator("#console-tab").click()
    lines = page.locator("#console-out").inner_text().splitlines()
    assert len(lines) == 5 and all(set(line) <= {" ", "*"} for line in lines)
    page.locator("#day").fill("31")
    page.locator("#date-form button[type=submit]").click()
    expect(page.locator("#date-error")).to_be_visible()
    page.locator('[data-date="2001-01-01"]').click()
    expect(page.locator("#weekday")).to_have_text("Понедельник")
    expect(page.locator("#leap")).to_have_text("Обычный")

    open_module(page, "counter")
    page.locator("#focus-counter").click()
    assert page.locator("body").evaluate("b=>b.classList.contains('counter-focus')")
    for _ in range(10):
        page.keyboard.press("ArrowRight")
    expect(page.locator("#plus")).to_be_disabled()
    expect(page.locator("#result")).to_have_attribute("data-sign", "positive")
    expect(page.locator("#notice")).to_have_text("вы достигли экстремального значения")
    for _ in range(20):
        page.keyboard.press("ArrowLeft")
    expect(page.locator("#minus")).to_be_disabled()
    expect(page.locator("#result")).to_have_text("-10")
    expect(page.locator("#result")).to_have_attribute("data-sign", "negative")
    page.keyboard.press("Escape")
    page.locator("#undo-count").click()
    expect(page.locator("#result")).to_have_text("-9")
    page.locator("#reset-count").click()
    expect(page.locator("#result")).to_have_text("0")
    expect(page.locator("#result")).to_have_attribute("data-sign", "zero")

    open_module(page, "calc")
    expect(page.locator("#answer")).to_have_text("")
    for a,b,operation,expected in [
        ("0,1","0.2","sum","0,3"),("8","11","difference","-3"),("-3","4","product","-12"),
        ("7","2","quotient","3,5"),("","2","sum","Введите число"),("8x","2","sum","Введите число"),
        ("1","0","quotient","Деление на ноль"),("3e308","1","sum","слишком велико"),
        ("1e308","1e308","product","вне числового диапазона")
    ]:
        page.locator("#first").fill(a)
        page.locator("#second").fill(b)
        page.locator(f"[data-operation={operation}]").click()
        expect(page.locator("#answer")).to_contain_text(expected)
    page.locator("#history button").last.click()
    expect(page.locator("#answer")).to_have_text("0,3")
    expect(page.locator("#history li")).to_have_count(4)
    for _ in range(6):
        page.locator("#second").press("Enter")
    expect(page.locator("#history li")).to_have_count(8)
    check_download(page, "#calc-csv", "csv")
    page.locator("#first").fill("9007199254740993")
    page.locator("#second").fill("1")
    page.locator("[data-operation=sum]").click()
    expect(page.locator("#answer")).to_have_text("9007199254740994")
    page.locator("#first").fill("-1")
    page.locator("#second").fill("8")
    page.locator("#digits").select_option("2")
    page.locator("[data-operation=quotient]").click()
    expect(page.locator("#answer")).to_have_text("-0,13")
    check_download(page, "#calc-csv", "csv")
    capture(page, f"calculator-{width}")
    page.locator("#clear-history").click()
    expect(page.locator("#history-empty")).to_be_visible()

    open_module(page, "hello")
    page.locator("#id_name").fill("  ")
    page.locator("#greet-form button").click()
    expect(page.locator("#greet-error")).to_have_text("Введите имя.")
    page.locator("#id_name").fill("Анна")
    page.locator("#greet-form button").click()
    expect(page.locator("#greet-heading")).to_have_text("Здравствуйте, Анна!")
    check_download(page, "#guest-poster", "png")
    page.reload()
    expect(page.locator("#greet-heading")).to_have_text("Здравствуйте, Анна!")

    page.locator('[data-tab="review"]:visible').click()
    expect(page.locator("#review")).to_be_visible()
    assert page.locator("#review details").count() == 9
    page.locator("summary", has_text="Производительность").click()
    expect(page.get_by_text("Скрипт measure.py", exact=False)).to_be_visible()
    page.locator("#guide-open").click()
    expect(page.locator("#guide")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#guide")).not_to_be_visible()
    for module in ("date","counter","calc","hello"):
        open_module(page, module)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), module
    page.locator("a[data-tab=studio]:visible").first.click()
    with page.expect_popup() as popup:
        page.locator("#tour-launch").click()
    tour=popup.value
    for i in range(5):
        expect(tour.locator("#tour-step")).to_have_text(f"ЗАЩИТА / {i+1} ИЗ 5")
        tour.locator("#tour-try").click()
        expect(tour.locator("#tour-result")).to_contain_text("Пройдено")
        tour.locator("#tour-next").click()
    expect(tour.locator("#check-status")).to_contain_text("10 из 10")
    tour.close()
    assert errors == [], errors
    page.close()


def start_server(data_dir):
    env = dict(os.environ, SPEKTR_DATA_DIR=data_dir, PYTHONIOENCODING="utf-8")
    process = subprocess.Popen([sys.executable, "-u", str(ROOT / "desktop.py"), "--no-browser"],
                               stdout=subprocess.PIPE, text=True, encoding="utf-8", env=env)
    url = process.stdout.readline().strip()
    if not url.startswith("http://127.0.0.1:"):
        process.terminate()
        raise RuntimeError("Локальный сервер не вернул адрес")
    return process, url


def run_backend(browser):
    with tempfile.TemporaryDirectory() as temp_dir:
        context = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ru-RU")
        page = context.new_page()
        for attempt in range(2):
            process, url = start_server(temp_dir)
            try:
                page.goto(url)
                if attempt == 0:
                    expect(page.get_by_text("Django · SQLite", exact=True)).to_be_visible()
                    page.locator("#id_name").fill("Анна")
                    page.locator("#greet-form button").click()
                expect(page.locator("#greet-heading")).to_have_text("Здравствуйте, Анна!")
                page.reload()
                expect(page.locator("#greet-heading")).to_have_text("Здравствуйте, Анна!")
                check_download(page, "#guest-poster", "png")
                capture(page, "django-real")
                page.locator("a[data-tab=studio]:visible").first.click()
                page.locator("#run-checks").click()
                expect(page.locator("#check-status")).to_have_text("Пройдено 10 из 10 · Django / SQLite")
                check_download(page, "#export-protocol", "protocol")
                capture(page, "checks-real")
                open_module(page, "hello")
                expect(page.locator("#greet-heading")).to_have_text("Здравствуйте, Анна!")
                other = browser.new_page()
                other.goto(url)
                expect(other.locator("#greet-heading")).to_have_text("Как вас зовут?")
                other.close()
            finally:
                process.terminate()
                process.wait(timeout=10)
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
        for width in (360, 768, 1440):
            run_workspace(browser, width)
            print(f"OK — интерфейс {width} пикселей", flush=True)
        run_backend(browser)
        print("OK — запись в SQLite, отдельный посетитель и перезапуск сервера")
        browser.close()
