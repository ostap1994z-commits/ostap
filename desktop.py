"""Локальное окно студии с Django, без внешнего веб-сервера."""
import argparse
import os
import secrets
import sqlite3
import subprocess
import sys
import webbrowser
from pathlib import Path
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "03-greeting"))


def settings_dir():
    override = os.getenv("SPEKTR_DATA_DIR")
    if override:
        return Path(override)
    base = os.getenv("LOCALAPPDATA") if os.name == "nt" else os.getenv("XDG_DATA_HOME")
    return (Path(base) if base else Path.home() / ".local" / "share") / "SpektrStudio"


def configure():
    if not (ROOT / "03-greeting/greeting/templates/greeting/home.html").is_file():
        from build import build
        build()
    target = settings_dir()
    target.mkdir(mode=0o700, parents=True, exist_ok=True)
    with sqlite3.connect(target / "preferences.sqlite3", timeout=15) as db:
        db.execute("CREATE TABLE IF NOT EXISTS preferences (name TEXT PRIMARY KEY, value TEXT NOT NULL)")
        db.execute("INSERT OR IGNORE INTO preferences VALUES (?, ?)", ("secret", secrets.token_urlsafe(48)))
        key = db.execute("SELECT value FROM preferences WHERE name=?", ("secret",)).fetchone()[0]
    os.environ.setdefault("DJANGO_SECRET_KEY", key)
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    os.environ["SPEKTR_DB"] = str(target / "greetings.sqlite3")


def open_studio(url):
    if os.name == "nt":
        candidates = [
            ("LOCALAPPDATA", "Yandex/YandexBrowser/Application/browser.exe"),
            ("ProgramFiles(x86)", "Microsoft/Edge/Application/msedge.exe"),
            ("ProgramFiles", "Microsoft/Edge/Application/msedge.exe"),
            ("ProgramFiles", "Google/Chrome/Application/chrome.exe"),
        ]
        for env, relative in candidates:
            base = os.getenv(env)
            if base and (Path(base) / relative).is_file():
                try:
                    subprocess.Popen([str(Path(base) / relative), "--app=" + url])
                    return
                except OSError:
                    continue
    webbrowser.open(url)


def main():
    parser = argparse.ArgumentParser(description="Спектр — локальная студия инструментов")
    parser.add_argument("--no-browser", action="store_true", help="показать адрес без открытия окна")
    args = parser.parse_args()
    configure()
    from django.core.management import call_command
    from django.core.wsgi import get_wsgi_application
    app = get_wsgi_application()
    call_command("migrate", interactive=False, verbosity=0)
    with make_server("127.0.0.1", 0, app) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(url, flush=True)
        print("Для завершения работы нажмите Ctrl+C в этом окне.", flush=True)
        if not args.no_browser:
            open_studio(url + "#studio")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
