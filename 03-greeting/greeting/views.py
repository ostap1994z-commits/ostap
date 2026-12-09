from django.shortcuts import redirect, render
from django.views.decorators.http import require_http_methods
from .forms import GreetingForm
from .models import Greeting


@require_http_methods(["GET", "POST"])
def home(request):
    if request.method == "POST":
        form = GreetingForm(request.POST)
        if form.is_valid():
            greeting = form.save()
            request.session["greeting_id"] = greeting.pk
            return redirect("home")
    else:
        form = GreetingForm()

    name = None
    greeting_id = request.session.get("greeting_id")
    if greeting_id is not None:
        name = Greeting.objects.filter(pk=greeting_id).values_list("name", flat=True).first()
    return render(request, "greeting/home.html", {"form": form, "name": name})
