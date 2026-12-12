"""Publish: ask the website's host (a Cloudflare Pages deploy hook) to build the site again. The build
reads the saved content from /api/content/, so what is online is always a whole, checked website."""

import logging
from datetime import timedelta

import requests
from django.conf import settings
from django.utils import timezone

from .models import Publish
from .payload import content_payload

logger = logging.getLogger(__name__)
BUILD_TIME = timedelta(minutes=12)


def can_publish():
    return bool(settings.WEBSITE_DEPLOY_HOOK_URL)


def publish(user):
    """Start a build. Returns True when the host accepted it."""
    ok = False
    try:
        ok = requests.post(settings.WEBSITE_DEPLOY_HOOK_URL, timeout=20).ok
    except requests.RequestException as problem:
        # the hook's address is a secret and requests puts it in its messages: log the kind only
        logger.error("Publishing the website failed: %s", type(problem).__name__)
    Publish.objects.create(user=user, version=content_payload()["version"], ok=ok)
    return ok


def online_version():
    """The content version the website online was built with, or None when it can't be told."""
    try:
        response = requests.get(f"{settings.WEBSITE_URL}/content-version.json", timeout=6, headers={"Cache-Control": "no-cache"})
        version = response.json().get("version") if response.ok else None
    except (requests.RequestException, ValueError, AttributeError):
        return None
    return version if isinstance(version, str) else None


def website_state():
    """"live": the website shows everything saved here; "building": published, on its way; "waiting":
    saved but not published; "unknown": the website could not be asked."""
    saved, online = content_payload()["version"], online_version()
    if online == saved:
        return "live"
    last = Publish.objects.first()
    if last and last.ok and last.version == saved and last.created_at > timezone.now() - BUILD_TIME:
        return "building"
    if online is None:
        return "unknown"
    return "waiting"
