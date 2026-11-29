from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from accounts.auth import account_from_request
from config.api import bad_request, error, new_reference, payload
from config.email import notify_booking, notify_enquiry

from .models import Enquiry, OpeningListEntry, TableBooking
from .serializers import booking_json, enquiry_json, list_entry_json
from .validation import validate_enquiry, validate_list_entry, validate_table


@csrf_exempt
@require_POST
def booking_create(request):
    data = payload(request)
    if data is None:
        return bad_request()
    clean, errors = validate_table(data)
    if errors:
        return error("Please check the highlighted details.", errors=errors)
    booking = TableBooking.objects.create(
        reference=new_reference("SO", TableBooking), account=account_from_request(request), **clean
    )
    transaction.on_commit(lambda: notify_booking(booking))
    return JsonResponse({"booking": booking_json(booking)}, status=201)


@csrf_exempt
@require_POST
def enquiry_create(request):
    data = payload(request)
    if data is None:
        return bad_request()
    clean, errors = validate_enquiry(data)
    if errors:
        return error("Please check the highlighted details.", errors=errors)
    enquiry = Enquiry.objects.create(
        reference=new_reference("SQ", Enquiry), account=account_from_request(request), **clean
    )
    transaction.on_commit(lambda: notify_enquiry(enquiry))
    return JsonResponse({"enquiry": enquiry_json(enquiry)}, status=201)


@csrf_exempt
@require_POST
def opening_list_join(request):
    """The opening list (before the doors open). Joining twice with one email just updates the name."""
    data = payload(request)
    if data is None:
        return bad_request()
    clean, errors = validate_list_entry(data)
    if errors:
        return error("Please check the highlighted details.", errors=errors)
    entry, _ = OpeningListEntry.objects.update_or_create(email=clean["email"], defaults={"name": clean["name"]})
    return JsonResponse({"entry": list_entry_json(entry)}, status=201)
