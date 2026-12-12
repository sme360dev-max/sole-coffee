import json
from io import BytesIO, StringIO
from pathlib import Path
from unittest.mock import Mock, patch

import requests
from django.contrib.admin.models import LogEntry
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image

from content.forms import ContentForm
from content.models import ContentText, Publish, SitePhoto
from content.payload import content_payload
from content.schema import page, pages
from menu.models import MenuItem

HOOK = "https://hooks.example.test/secret-hook"


def picture(size=(900, 700), mode="RGB", kind="JPEG", colour=(120, 40, 40), name="photo.jpg", **options):
    out = BytesIO()
    Image.new(mode, size, colour).save(out, kind, **options)
    return SimpleUploadedFile(name, out.getvalue())


def posted(page_id, **changes):
    """Every field of the page as the browser sends it back, with some changed ("__" stands for "." and ":")."""
    form = ContentForm(page(page_id))
    data = {}
    for name in form.fields:
        value = form[name].value()
        if name == "business.hours.value":
            for n, row in enumerate(form.fields[name].prepare_value(value)):
                data.update({f"{name}-{n}-{part}": row[part] for part in row})
        elif value not in (None, False):
            data[name] = value
    return {**data, **changes}


class ContentCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("sync_menu", stdout=StringIO())
        cls.owner = get_user_model().objects.create_superuser("owner", "owner@example.test", "x")

    def setUp(self):
        self.client.force_login(self.owner)

    def save(self, page_id, files=None, **changes):
        return self.client.post(reverse("admin:content_page", args=[page_id]), {**posted(page_id, **changes), **(files or {})})


class TextTests(ContentCase):
    def test_nothing_changed_means_an_empty_payload(self):
        self.assertEqual(content_payload(), {"version": "", "text": {}, "es": {}, "menu": {}, "images": {}})

    def test_every_page_opens_and_saving_it_untouched_stores_nothing(self):
        for p in pages():
            with self.subTest(p["id"]):
                self.assertEqual(self.client.get(reverse("admin:content_page", args=[p["id"]])).status_code, 200)
                self.assertRedirects(self.save(p["id"]), reverse("admin:content_page", args=[p["id"]]))
        self.assertFalse(ContentText.objects.exists())

    def test_a_changed_line_reaches_the_api_and_an_empty_one_goes_back(self):
        self.save("menu", **{"site.menu.sub": "Made  fresh at SOLE"})
        data = self.client.get("/api/content/").json()
        self.assertEqual(data["text"], {"site.menu.sub": "Made fresh at ŚOLE"})
        self.assertTrue(data["version"])
        self.assertIn("Menu", LogEntry.objects.get().object_repr)
        self.save("menu", **{"site.menu.sub": ""})
        self.assertEqual(self.client.get("/api/content/").json()["version"], "")

    def test_spanish_is_keyed_by_the_english_line_it_translates(self):
        self.save("home", **{"home.quickBook": "Book now", "es:home.quickBook": "Reserva ya"})
        self.assertEqual(content_payload()["es"], {"Book now": "Reserva ya"})

    def test_new_english_does_not_keep_the_old_spanish(self):
        self.save("menu", **{"site.menu.sub": "Something new"})
        self.assertEqual(content_payload()["es"], {})

    def test_lines_the_page_splits_keep_their_joint(self):
        response = self.save("menu", **{"site.menu.title": "Our menu"})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "between the two parts")
        self.assertFalse(ContentText.objects.exists())

    def test_each_side_of_a_big_title_has_to_fit_a_phone(self):
        self.assertContains(self.save("menu", **{"site.menu.title": "Tea to unforgettable"}), "fits on a phone")
        self.assertEqual(self.save("menu", **{"site.menu.title": "Brunch to spritz"}).status_code, 302)

    def test_contact_details_are_checked(self):
        for key, bad in (("business.phone.value", "call us"), ("business.email.value", "hello"), ("business.instagram.value", "not a link"), ("business.instagram.handle", "our page")):
            with self.subTest(key):
                self.assertEqual(self.save("venue", **{key: bad}).status_code, 200)
        self.assertFalse(ContentText.objects.exists())

    def test_the_menu_final_tick_is_a_real_boolean(self):
        self.save("menu", **{"menu.final": "on"})
        self.assertIs(content_payload()["text"]["menu.final"], True)

    def test_a_key_the_website_dropped_is_left_out(self):
        ContentText.objects.create(key="site.gone", value="x")
        self.assertEqual(content_payload()["text"], {})


class HoursTests(ContentCase):
    def hours(self, *rows):
        data = {f"business.hours.value-{n}-{part}": "" for n in range(7) for part in ("from", "to", "open", "close")}
        for n, row in enumerate(rows):
            data.update({f"business.hours.value-{n}-{part}": v for part, v in zip(("from", "to", "open", "close"), row)})
        return self.save("venue", **data)

    def test_hours_are_stored_the_way_the_website_writes_them(self):
        self.assertEqual(self.hours(("Monday", "Friday", "06:30", "17:00"), ("Saturday", "", "08:00", "12:15")).status_code, 302)
        self.assertEqual(content_payload()["text"]["business.hours.value"], [
            {"days": "Monday – Friday", "open": "6:30am", "close": "5:00pm"},
            {"days": "Saturday", "open": "8:00am", "close": "12:15pm"},
        ])

    def test_wrong_hours_are_refused(self):
        for rows in ([("Monday", "Friday", "17:00", "07:00")], [("Monday", "Friday", "07:00", "17:00"), ("Friday", "", "08:00", "12:00")], [("Monday", "", "", "")]):
            with self.subTest(rows):
                self.assertEqual(self.hours(*rows).status_code, 200)
        self.assertFalse(ContentText.objects.exists())


class PhotoTests(ContentCase):
    def test_a_photo_is_cleaned_and_served(self):
        exif = Image.Exif()
        exif[0x0112] = 6  # lying on its side
        exif[0x010F] = "PhoneMaker"
        upload = picture((3000, 2000), exif=exif)
        response = self.save("visit", files={"photo:visit-photo": upload}, **{"alt:visit-photo": "The counter", "focus:visit-photo": "50,0"})
        self.assertEqual(response.status_code, 302)
        entry = content_payload()["images"]["visit-photo"]
        self.assertEqual((entry["alt"], entry["focus"]), ("The counter", [0.5, 0.0]))
        self.client.logout()
        served = self.client.get(entry["url"])
        self.assertEqual(served["Content-Type"], "image/jpeg")
        self.assertIn("immutable", served["Cache-Control"])
        image = Image.open(BytesIO(served.content))
        self.assertEqual(image.size, (1600, 2400))
        self.assertFalse(image.getexif())

    def test_a_photo_needs_a_description(self):
        self.assertContains(self.save("visit", files={"photo:visit-photo": picture()}), "Say in a few words")
        self.assertFalse(SitePhoto.objects.exists())

    def test_bad_files_are_refused(self):
        for upload in (picture((300, 300)), SimpleUploadedFile("x.jpg", b"not a picture"), SimpleUploadedFile("x.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>")):
            with self.subTest(upload.name):
                self.assertEqual(self.save("visit", files={"photo:visit-photo": upload}, **{"alt:visit-photo": "x"}).status_code, 200)
        self.assertFalse(SitePhoto.objects.exists())

    def test_a_cutout_needs_a_transparent_background(self):
        solid = self.save("home", files={"photo:menu-focaccia": picture(kind="PNG", name="a.png")})
        self.assertContains(solid, "transparent background")
        clear = self.save("home", files={"photo:menu-focaccia": picture(mode="RGBA", colour=(0, 0, 0, 0), kind="PNG", name="a.png")})
        self.assertEqual(clear.status_code, 302)
        self.assertEqual(SitePhoto.objects.get().content_type, "image/webp")

    def test_focus_changes_the_version_and_remove_goes_back(self):
        self.save("visit", files={"photo:visit-photo": picture()}, **{"alt:visit-photo": "x"})
        before = content_payload()["version"]
        self.save("visit", **{"focus:visit-photo": "0,50"})
        self.assertNotEqual(content_payload()["version"], before)
        self.save("visit", **{"remove:visit-photo": "on"})
        self.assertFalse(SitePhoto.objects.exists())


class DishTests(ContentCase):
    def post(self, item, **changes):
        data = {"price": item.price, "is_available": "on", "name": item.name, "section": item.section_id, "description": item.description, "description_es": item.description_es, "order": item.order, "photo_focus": "50,50", **changes}
        return self.client.post(reverse("admin:menu_menuitem_change", args=[item.pk]), data)

    def test_text_and_photo_of_a_dish(self):
        item = MenuItem.objects.first()
        self.assertEqual(self.client.get(reverse("admin:menu_menuitem_change", args=[item.pk])).status_code, 200)
        self.assertEqual(self.post(item, name="New name", description="New line", description_es="Línea nueva", photo=picture()).status_code, 302)
        data = content_payload()
        self.assertEqual(data["menu"], {item.item_id: {"name": "New name", "description": "New line"}})
        self.assertEqual(data["es"], {"New line": "Línea nueva"})
        self.assertEqual(data["images"][f"dish--{item.item_id}"]["alt"], "New name")
        item.refresh_from_db()
        self.post(item, photo_remove="on")
        self.assertEqual(content_payload()["images"], {})

    def test_sync_menu_can_keep_the_admins_text(self):
        item = MenuItem.objects.first()
        MenuItem.objects.filter(pk=item.pk).update(name="New name")
        call_command("sync_menu", "--keep-text", stdout=StringIO())
        item.refresh_from_db()
        self.assertEqual(item.name, "New name")


class AccessTests(ContentCase):
    def test_staff_need_the_permission(self):
        staff = get_user_model().objects.create_user("barista", "barista@example.test", "x", is_staff=True)
        self.client.force_login(staff)
        for url in (reverse("admin:content_page", args=["home"]), reverse("admin:content_state"), reverse("admin:content_contenttext_changelist")):
            self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(self.client.post(reverse("admin:content_publish")).status_code, 403)
        staff.user_permissions.add(Permission.objects.get(codename="change_contenttext"))
        self.assertEqual(self.client.get(reverse("admin:content_page", args=["home"])).status_code, 200)

    def test_visitors_are_sent_to_sign_in(self):
        self.client.logout()
        self.assertEqual(self.client.get(reverse("admin:content_page", args=["home"])).status_code, 302)
        self.assertEqual(self.client.post("/api/content/").status_code, 405)


@override_settings(WEBSITE_DEPLOY_HOOK_URL=HOOK, WEBSITE_URL="https://site.example.test")
class PublishTests(ContentCase):
    def state(self, online):
        answer = Mock(ok=online is not None, json=lambda: {"version": online})
        with patch("content.publishing.requests.get", return_value=answer):
            return self.client.get(reverse("admin:content_state")).json()["state"]

    def test_publish_calls_the_hook_and_the_state_follows(self):
        self.assertEqual(self.state(""), "live")
        self.save("home", **{"home.quickBook": "Book now"})
        self.assertEqual(self.state(""), "waiting")
        with patch("content.publishing.requests.post", return_value=Mock(ok=True)) as post:
            self.client.post(reverse("admin:content_publish"), {"page": "home"})
        self.assertEqual(post.call_args.args, (HOOK,))
        self.assertEqual(self.state(""), "building")
        self.assertEqual(self.state(content_payload()["version"]), "live")

    def test_a_failed_publish_says_so_and_keeps_the_hook_secret(self):
        with patch("content.publishing.requests.post", side_effect=requests.ConnectionError(HOOK)), self.assertLogs("content.publishing", "ERROR") as logs:
            response = self.client.post(reverse("admin:content_publish"), {"page": "home"}, follow=True)
        self.assertContains(response, "did not answer")
        self.assertNotContains(response, "secret-hook")
        self.assertNotIn("secret-hook", "".join(logs.output))
        self.assertFalse(Publish.objects.get().ok)

    @override_settings(WEBSITE_DEPLOY_HOOK_URL="")
    def test_without_a_hook_nothing_is_called(self):
        with patch("content.publishing.requests.post") as post:
            self.client.post(reverse("admin:content_publish"), {"page": "home"})
        post.assert_not_called()


class BundleTests(TestCase):
    def test_the_menu_bundle_matches_the_website(self):
        root = Path(__file__).resolve().parents[3]
        website = root / "website" / "src" / "data" / "menu.json"
        if not website.exists():
            self.skipTest("the website is not beside the backend here")
        self.assertEqual(json.loads(website.read_text(encoding="utf-8")), json.loads((root / "backend" / "menu" / "data" / "menu.json").read_text(encoding="utf-8")))
