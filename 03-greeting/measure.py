"""Локальная серия GET-запросов в отдельной временной базе, без задержек сети."""
import os
import secrets
from statistics import median
from tempfile import TemporaryDirectory
from time import perf_counter_ns
from pathlib import Path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
os.environ.setdefault("DJANGO_SECRET_KEY", secrets.token_urlsafe(48))

import django
from django.conf import settings
from django.core.management import call_command
from django.db import connections
from django.test import Client
from django.test.utils import CaptureQueriesContext


def main():
    with TemporaryDirectory() as temp_dir:
        settings.DATABASES["default"]["NAME"] = Path(temp_dir) / "measure.sqlite3"
        django.setup()
        call_command("migrate", interactive=False, verbosity=0)
        client = Client(HTTP_HOST="localhost")
        client.post("/", {"name": "Анна"})
        for _ in range(10):
            client.get("/")
        samples = []
        for _ in range(100):
            start = perf_counter_ns()
            response = client.get("/")
            samples.append((perf_counter_ns() - start) / 1_000_000)
            assert response.status_code == 200 and "Здравствуйте, Анна!" in response.content.decode()
        with CaptureQueriesContext(connections["default"]) as queries:
            client.get("/")
        print(f"Медиана 100 GET: {median(samples):.2f} мс; запросов SQL на один GET: {len(queries)}.")
        connections.close_all()


if __name__ == "__main__":
    main()
