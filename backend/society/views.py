from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from accounts.auth import account_required
from config.api import error

from .logic import card_json, redeem


@require_GET
@account_required
def card_detail(request):
    return JsonResponse({"card": card_json(request.account)})


@csrf_exempt
@require_POST
@account_required
def card_redeem(request):
    if not redeem(request.account):
        return error("Your card isn't full yet.", status=409)
    return JsonResponse({"card": card_json(request.account)})
