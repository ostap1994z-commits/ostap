from django.conf import settings
from django.test import Client, TestCase
from django.urls import reverse
from .models import Greeting


class GreetingTests(TestCase):
    def setUp(self):
        self.home = reverse("home")

    def test_initial_page_offers_form(self):
        response = self.client.get(self.home)
        self.assertContains(response, "Как вас зовут?")
        self.assertContains(response, 'name="csrfmiddlewaretoken"')

    def test_valid_name_saved_and_shown_after_redirect(self):
        response = self.client.post(self.home, {"name": "  Мария-Анна  "}, follow=True)
        self.assertEqual(response.redirect_chain, [(self.home, 302)])
        self.assertEqual(Greeting.objects.get().name, "Мария-Анна")
        self.assertContains(response, "Здравствуйте, Мария-Анна!")

    def test_blank_or_missing_name_rejected(self):
        for data in ({}, {"name": ""}, {"name": "  "}):
            with self.subTest(data=data):
                self.assertContains(self.client.post(self.home, data), "Введите имя.")
        self.assertEqual(Greeting.objects.count(), 0)

    def test_length_limit(self):
        self.client.post(self.home, {"name": "А" * 80})
        self.assertContains(self.client.post(self.home, {"name": "А" * 81}), "не более 80")
        self.assertEqual(Greeting.objects.count(), 1)

    def test_refresh_and_other_visitors(self):
        self.client.post(self.home, {"name": "Нина"})
        for _ in range(2):
            self.assertContains(self.client.get(self.home), "Здравствуйте, Нина!")
        self.assertNotContains(Client().get(self.home), "Нина")
        self.assertEqual(Greeting.objects.count(), 1)

    def test_output_is_escaped(self):
        response = self.client.post(self.home, {"name": "Ира & Лена"}, follow=True)
        self.assertContains(response, "Ира &amp; Лена")

    def test_csrf_required_for_post(self):
        browser = Client(enforce_csrf_checks=True)
        browser.get(self.home)
        self.assertEqual(browser.post(self.home, {"name": "Ада"}).status_code, 403)
        self.assertEqual(Greeting.objects.count(), 0)
        token = browser.cookies[settings.CSRF_COOKIE_NAME].value
        response = browser.post(self.home, {"name": "Ада", "csrfmiddlewaretoken": token})
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Greeting.objects.get().name, "Ада")

    def test_removed_record_returns_to_form(self):
        self.client.post(self.home, {"name": "Ада"})
        Greeting.objects.all().delete()
        self.assertContains(self.client.get(self.home), "Как вас зовут?")


class DiagnosticTests(TestCase):
    def test_check_reads_database_then_rolls_back(self):
        self.client.post(reverse("home"), {"name": "Анна"})
        before = list(Greeting.objects.values_list("pk", "name"))
        result = self.client.post(reverse("check_greeting"))
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json(), {"name": "Спектр", "database": "SQLite"})
        self.assertEqual(list(Greeting.objects.values_list("pk", "name")), before)
        self.assertContains(self.client.get(reverse("home")), "Здравствуйте, Анна!")

    def test_get_is_read_only(self):
        self.assertEqual(self.client.get(reverse("check_greeting")).status_code, 405)
        self.assertEqual(Greeting.objects.count(), 0)
