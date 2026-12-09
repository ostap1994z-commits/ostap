from django.db import models


class Greeting(models.Model):
    name = models.CharField("Имя", max_length=80)
