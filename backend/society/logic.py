"""The ŚOLE Society rules, the same as the website's src/lib/society.ts:
one visit (one purchase) = one stamp; a full card stays full (no spill-over) until redeemed;
redeeming starts a new card. Lifetime visits (every stamp ever given) set the tier:
Member (0-15), Gold (16-39), Noir (40+).
"""

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from .models import Redemption, Stamp

TIERS = (("noir", "Noir", 40), ("gold", "Gold", 16), ("member", "Member", 0))


def target():
    return settings.SOCIETY_STAMPS_FOR_REWARD


def current_stamps(account):
    return Stamp.objects.filter(account=account, redemption__isnull=True)


def visits(account):
    return Stamp.objects.filter(account=account).count()


def tier_for(count):
    for key, name, start in TIERS:
        if count >= start:
            return key, name
    return "member", "Member"


def add_stamp(account, item, order=None):
    """Adds one stamp unless the card is full. Returns True when a stamp was added."""
    if current_stamps(account).count() >= target():
        return False
    Stamp.objects.create(account=account, item=(item or "Coffee")[:80], order=order)
    return True


@transaction.atomic
def redeem(account):
    """Turns a full card into a free coffee. Returns True when it was redeemed."""
    stamps = list(current_stamps(account).select_for_update())
    if len(stamps) < target():
        return False
    redemption = Redemption.objects.create(account=account)
    Stamp.objects.filter(pk__in=[s.pk for s in stamps]).update(redemption=redemption)
    return True


def card_json(account):
    """The card in the website's shape (src/lib/store.ts ServerCard)."""
    stamps = list(current_stamps(account))
    count = visits(account)
    tier, tier_name = tier_for(count)
    return {
        "stamps": len(stamps),
        "redeemed": Redemption.objects.filter(account=account).count(),
        "visits": count,
        "tier": tier,
        "tierName": tier_name,
        "target": target(),
        "log": [{"item": s.item, "date": timezone.localtime(s.created_at).date().isoformat()} for s in stamps],
    }
