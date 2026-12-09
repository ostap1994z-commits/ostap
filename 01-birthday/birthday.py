"""День недели, високосность, возраст и дата рождения на табло 3 × 5."""
from calendar import isleap
from datetime import date

WEEKDAYS = ("понедельник", "вторник", "среда", "четверг",
            "пятница", "суббота", "воскресенье")
DIGITS = {
    "0": ("***", "* *", "* *", "* *", "***"),
    "1": ("  *", " **", "  *", "  *", "  *"),
    "2": ("***", "  *", "***", "*  ", "***"),
    "3": ("***", "  *", "***", "  *", "***"),
    "4": ("* *", "* *", "***", "  *", "  *"),
    "5": ("***", "*  ", "***", "  *", "***"),
    "6": ("***", "*  ", "***", "* *", "***"),
    "7": ("***", "  *", "  *", "  *", "  *"),
    "8": ("***", "* *", "***", "* *", "***"),
    "9": ("***", "* *", "***", "  *", "***"),
    " ": ("  ",) * 5,
}


def weekday(born):
    return WEEKDAYS[born.weekday()]


def is_leap_year(year):
    return isleap(year)


def age(born, today):
    if born > today:
        raise ValueError("Дата рождения находится в будущем.")
    birthday_ahead = (today.month, today.day) < (born.month, born.day)
    return today.year - born.year - int(birthday_ahead)


def display_date(born):
    digits = f"{born.day:02} {born.month:02} {born.year:04}"
    return "\n".join(" ".join(DIGITS[ch][row] for ch in digits) for row in range(5))


def main():
    today = date.today()
    while True:
        try:
            day = int(input("День рождения: "))
            month = int(input("Месяц рождения: "))
            year = int(input("Год рождения: "))
            born = date(year, month, day)
        except (ValueError, OverflowError):
            print("Введите целые числа, соответствующие существующей календарной дате.")
            continue
        if born > today:
            print("Дата рождения находится в будущем. Попробуйте ещё раз.")
            continue
        break
    print("День недели:", weekday(born))
    print("Високосный год:", "да" if is_leap_year(year) else "нет")
    print("Полных лет:", age(born, today))
    print(display_date(born))


if __name__ == "__main__":
    try:
        main()
    except (EOFError, KeyboardInterrupt):
        print("\nВвод завершён.")
