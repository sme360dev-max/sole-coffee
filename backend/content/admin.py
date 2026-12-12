"""Website content: one form for each page of the website, and Publish (see README, "Sửa nội dung website")."""

from django.conf import settings
from django.contrib import admin, messages
from django.contrib.admin.models import CHANGE, LogEntry
from django.contrib.contenttypes.models import ContentType
from django.core.exceptions import PermissionDenied
from django.http import Http404, JsonResponse
from django.shortcuts import redirect
from django.template.response import TemplateResponse
from django.urls import path, reverse
from django.utils.decorators import method_decorator
from django.views.decorators.http import require_POST

from . import publishing
from .forms import ContentForm
from .models import ContentText, Publish
from .schema import page as find_page
from .schema import pages

PERMISSION = "content.change_contenttext"


def photo_url(photo):
    return reverse("content-photo", args=[photo.digest]) if photo else ""


def _original(spec):
    if spec["kind"] == "hours":
        return ", ".join(f"{row['days']} {row['open']} to {row['close']}" for row in spec["default"])
    if spec["kind"] == "choice":
        return dict(spec["options"])[spec["default"]]
    return spec["default"] or ""


def _sections(page, form):
    """The form's fields in the order of the page, with what the template needs beside each one."""
    out = []
    for section in page["sections"]:
        lines = []
        for spec in section["fields"]:
            row = form.rows.get(spec["key"])
            lines.append({
                "field": form[spec["key"]],
                "es": form[f"es:{spec['key']}"] if spec.get("es") else None,
                "kind": spec["kind"],
                "original": _original(spec) if row and row.value and spec["kind"] != "flag" else "",
            })
        pictures = []
        for slot, info in form.slots():
            if slot not in section["images"]:
                continue
            photo = form.photos.get(slot)
            ratio = info.get("ratio")
            pictures.append({
                "info": info,
                "photo": photo,
                "src": photo_url(photo) or f"{settings.WEBSITE_URL}{info['current']}",
                "ratio": f"{ratio[0]} / {ratio[1]}" if ratio else "",
                "focus_css": f"{photo.focus_x}% {photo.focus_y}%" if photo else "50% 50%",
                "upload": form[f"photo:{slot}"],
                "focus": form[f"focus:{slot}"] if ratio else None,
                "alt": form[f"alt:{slot}"] if ratio else None,
                "remove": form[f"remove:{slot}"] if photo else None,
            })
        out.append({"title": section["title"], "note": section.get("note", ""), "lines": lines, "pictures": pictures})
    return out


@admin.register(ContentText)
class WebsiteContentAdmin(admin.ModelAdmin):
    """Not a table: the list's address opens the first page of the website."""

    def get_urls(self):
        view = self.admin_site.admin_view
        return [
            path("", view(self.changelist_view), name="content_contenttext_changelist"),
            path("publish/", view(self.publish_view), name="content_publish"),
            path("state/", view(self.state_view), name="content_state"),
            path("<slug:page_id>/", view(self.page_view), name="content_page"),
        ]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_view_permission(self, request, obj=None):
        return request.user.has_perm(PERMISSION)

    def _check(self, request):
        if not request.user.has_perm(PERMISSION):
            raise PermissionDenied

    def changelist_view(self, request, extra_context=None):
        self._check(request)
        return redirect("admin:content_page", pages()[0]["id"])

    def page_view(self, request, page_id):
        self._check(request)
        page = find_page(page_id)
        if page is None:
            raise Http404
        form = ContentForm(page, request.POST or None, request.FILES or None)
        if request.method == "POST":
            if form.is_valid():
                changed = form.save()
                if changed:
                    LogEntry.objects.create(
                        user=request.user, content_type=ContentType.objects.get_for_model(ContentText), action_flag=CHANGE,
                        object_repr=f"Website content: {page['label']}", change_message=f"Changed {', '.join(changed)}.",
                    )
                if "_publish" in request.POST:
                    return self._publish(request, page_id)
                if changed:
                    messages.success(request, "Saved. Press Publish when you want it on the website.")
                else:
                    messages.info(request, "Nothing was changed.")
                return redirect("admin:content_page", page_id)
            messages.error(request, "Not saved yet: check the lines marked in red. Photos have to be chosen again.")
        return TemplateResponse(request, "content/page.html", {
            **self.admin_site.each_context(request),
            "title": f"Website content: {page['label']}",
            "opts": self.model._meta,
            "page": page,
            "pages": pages(),
            "form": form,
            "sections": _sections(page, form),
            "can_publish": publishing.can_publish(),
            "last_publish": Publish.objects.select_related("user").first(),
            "website_url": settings.WEBSITE_URL,
            "local": settings.DEBUG,
        })

    @method_decorator(require_POST)
    def publish_view(self, request):
        self._check(request)
        page_id = request.POST.get("page", "")
        return self._publish(request, page_id if find_page(page_id) else pages()[0]["id"])

    def _publish(self, request, page_id):
        if not publishing.can_publish():
            messages.warning(request, "Saved, but publishing is not set up on this server yet (WEBSITE_DEPLOY_HOOK_URL).")
        elif publishing.publish(request.user):
            messages.success(request, "Publishing. The website shows it in a few minutes.")
        else:
            messages.error(request, "Your changes are saved, but the website's host did not answer. Press Publish again in a minute.")
        return redirect("admin:content_page", page_id)

    def state_view(self, request):
        self._check(request)
        response = JsonResponse({"state": publishing.website_state()})
        response["Cache-Control"] = "no-store"
        return response

