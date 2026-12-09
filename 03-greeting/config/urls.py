from django.urls import path
from greeting.diagnostics import check_greeting
from greeting.views import home

urlpatterns = [
    path("", home, name="home"),
    path("checks/greeting/", check_greeting, name="check_greeting"),
]
