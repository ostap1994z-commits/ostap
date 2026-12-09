from datetime import date
import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch
from birthday import DIGITS, age, display_date, is_leap_year, main, weekday


class BirthdayTests(unittest.TestCase):
    def test_weekdays(self):
        self.assertEqual(weekday(date(2000, 2, 29)), "вторник")
        self.assertEqual(weekday(date(2024, 1, 1)), "понедельник")

    def test_century_rules(self):
        for year, expected in [(1900, False), (2000, True), (2024, True), (2100, False)]:
            self.assertEqual(is_leap_year(year), expected)

    def test_age_before_on_after_birthday(self):
        born = date(2000, 5, 6)
        for day, expected in [(5, 23), (6, 24), (7, 24)]:
            self.assertEqual(age(born, date(2024, 5, day)), expected)
        self.assertEqual(age(born, born), 0)

    def test_february_29(self):
        born = date(2000, 2, 29)
        self.assertEqual(age(born, date(2023, 2, 28)), 22)
        self.assertEqual(age(born, date(2023, 3, 1)), 23)

    def test_future(self):
        with self.assertRaises(ValueError):
            age(date(2030, 12, 31), date(2026, 1, 1))

    def test_tabular_display(self):
        expected = [" ".join(DIGITS[ch][row] for ch in "01 02 0003") for row in range(5)]
        self.assertEqual(display_date(date(3, 2, 1)).splitlines(), expected)
        self.assertTrue(all(set(line) <= {" ", "*"} for line in expected))

    def test_invalid_input_retried(self):
        output = io.StringIO()
        with patch("builtins.input", side_effect=["x", "31", "2", "2000", "29", "2", "2000"]):
            with redirect_stdout(output):
                main()
        self.assertEqual(output.getvalue().count("Введите целые числа"), 2)
        self.assertIn("День недели: вторник", output.getvalue())


if __name__ == "__main__":
    unittest.main()
