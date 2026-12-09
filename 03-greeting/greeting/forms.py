from django import forms
from .models import Greeting


class GreetingForm(forms.ModelForm):
    class Meta:
        model = Greeting
        fields = ["name"]
        widgets = {"name": forms.TextInput(attrs={"autocomplete": "given-name"})}
        error_messages = {"name": {
            "required": "Введите имя.",
            "max_length": "Имя должно содержать не более 80 символов.",
        }}
