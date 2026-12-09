from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST
from .forms import GreetingForm
from .models import Greeting


@never_cache
@require_POST
def check_greeting(request):
    """Проверить реальную форму и запись в SQLite, затем откатить пробную запись."""
    form = GreetingForm({"name": "  Спектр  "})
    if not form.is_valid():
        return JsonResponse({"error": "Контрольное имя отклонено формой."}, status=422)
    with transaction.atomic():
        greeting = form.save()
        stored = Greeting.objects.values_list("name", flat=True).get(pk=greeting.pk)
        transaction.set_rollback(True)
    return JsonResponse({"name": stored, "database": "SQLite"})
