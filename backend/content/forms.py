"""The form of one Website content page, built from data/schema.json."""

import re

from django import forms
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.utils.dateparse import parse_time

from .models import ContentText, SitePhoto
from .photos import FOCUS, focus_value, prepare, save_photo
from .schema import decode, encode, image_slots

DAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
MAX_HOURS_ROWS = 7


def clean_line(value):
    """One line, single spaces, and the name always with its accent."""
    return re.sub(r"\bSOLE\b", "ŚOLE", re.sub(r"\s+", " ", value or "").strip())


def to_clock(time):
    """07:00 → "7:00am", as the website writes it"""
    return f"{time.hour % 12 or 12}:{time.minute:02d}{'am' if time.hour < 12 else 'pm'}"


def from_clock(text):
    """"7:00am" → "07:00", for a time input"""
    match = re.fullmatch(r"(\d{1,2}):(\d{2})(am|pm)", text or "")
    if not match:
        return ""
    hour = int(match[1]) % 12 + (12 if match[3] == "pm" else 0)
    return f"{hour:02d}:{match[2]}"


class HoursWidget(forms.Widget):
    template_name = "content/hours.html"

    def get_context(self, name, value, attrs):
        context = super().get_context(name, value, attrs)
        rows = list(value or [])
        rows += [{}] * min(2, MAX_HOURS_ROWS - len(rows))
        context["days"] = DAYS
        context["rows"] = [{"n": n, "from": r.get("from", ""), "to": r.get("to", ""), "open": r.get("open", ""), "close": r.get("close", "")} for n, r in enumerate(rows)]
        return context

    def value_from_datadict(self, data, files, name):
        rows = []
        for n in range(MAX_HOURS_ROWS):
            row = {part: (data.get(f"{name}-{n}-{part}") or "").strip() for part in ("from", "to", "open", "close")}
            if any(row.values()):
                rows.append(row)
        return rows

    def value_omitted_from_data(self, data, files, name):
        return f"{name}-0-from" not in data


class HoursField(forms.Field):
    widget = HoursWidget

    def prepare_value(self, value):
        """From the website's rows ("Monday – Friday", "7:00am") to the widget's; what was typed stays as it is."""
        rows = []
        for row in value or []:
            if "days" in row:
                first, _, last = row["days"].partition(" – ")
                row = {"from": first, "to": last or first, "open": from_clock(row["open"]), "close": from_clock(row["close"])}
            rows.append(row)
        return rows

    def clean(self, value):
        if not value:
            return []  # back to the original hours
        out, taken = [], set()
        for row in value:
            first, last = row["from"], row["to"] or row["from"]
            opens, closes = parse_time(row["open"] or "-"), parse_time(row["close"] or "-")
            if first not in DAYS or last not in DAYS or not opens or not closes:
                raise ValidationError("Fill in the days and both times on each line, or clear the whole line.")
            if closes <= opens:
                raise ValidationError(f"{first}: closing time has to be after opening time.")
            day = DAYS.index(first)
            while True:
                if day in taken:
                    raise ValidationError(f"{DAYS[day]} is on two lines.")
                taken.add(day)
                if DAYS[day] == last:
                    break
                day = (day + 1) % 7
            out.append({"days": first if first == last else f"{first} – {last}", "open": to_clock(opens), "close": to_clock(closes)})
        return out


class TextField(forms.CharField):
    """One line of the website: checked the way the page needs it."""

    def __init__(self, spec, **kwargs):
        self.spec = spec
        super().__init__(required=False, max_length=spec.get("max", 300), **kwargs)

    def clean(self, value):
        value = clean_line(super().clean(value))
        if not value:
            return ""
        kind, must = self.spec["kind"], self.spec.get("must")
        if must and (must not in value or not all(part.strip(" .") for part in value.split(must, 1))):
            raise ValidationError(f"Keep \"{must.strip()}\" between the two parts: the page puts each part on its own line.")
        longest = self.spec.get("part_max")
        if must and longest and any(len(part.strip()) > longest for part in value.split(must, 1)):
            raise ValidationError(f"Each side of \"{must.strip()}\" can have {longest} characters at most, so it fits on a phone.")
        if kind == "handle" and not re.fullmatch(r"@[A-Za-z0-9._]{1,30}", value):
            raise ValidationError("Enter the Instagram name, like @sole.coffee.house.bar.")
        if kind == "phone" and not re.fullmatch(r"\+?[\d ()-]{6,20}", value):
            raise ValidationError("Enter a phone number, like 08 8123 4567.")
        if kind == "email":
            validate_email(value)
        return value


def build_field(spec):
    kind = spec["kind"]
    common = {"label": spec["label"], "help_text": spec.get("help", "")}
    if kind == "hours":
        return HoursField(required=False, **common)
    if kind == "flag":
        return forms.BooleanField(required=False, **common)
    if kind == "choice":
        return forms.ChoiceField(choices=spec["options"], required=False, **common)
    if kind == "url":
        return forms.URLField(required=False, max_length=300, assume_scheme="https", widget=forms.URLInput(attrs={"class": "hv-field"}), **common)
    widget = forms.Textarea(attrs={"class": "hv-field", "rows": 4}) if kind == "long" else forms.TextInput(attrs={"class": "hv-field"})
    return TextField(spec, widget=widget, **common)


class ContentForm(forms.Form):
    """Every field starts with what the website shows. A field left empty goes back to the original line."""

    def __init__(self, page, *args, **kwargs):
        self.page = page
        specs = [f for section in page["sections"] for f in section["fields"]]
        slots = [slot for section in page["sections"] for slot in section["images"]]
        self.rows = {row.key: row for row in ContentText.objects.filter(key__in=[f["key"] for f in specs])}
        self.photos = {p.slot: p for p in SitePhoto.objects.filter(slot__in=slots).defer("data")}
        super().__init__(*args, **kwargs)
        for spec in specs:
            row = self.rows.get(spec["key"])
            self.fields[spec["key"]] = build_field(spec)
            self.initial[spec["key"]] = decode(spec, row.value) if row and row.value else spec["default"]
            if spec.get("es"):
                self.fields[f"es:{spec['key']}"] = TextField(
                    {**spec, "must": None, "max": spec["max_es"]}, label=f"{spec['label']}, in Spanish",
                    widget=forms.Textarea(attrs={"class": "hv-field", "rows": 3, "lang": "es"}) if spec["kind"] == "long" else forms.TextInput(attrs={"class": "hv-field", "lang": "es"}),
                )
                # the original Spanish belongs to the original line only
                self.initial[f"es:{spec['key']}"] = (row.value_es if row else "") or ("" if row and row.value else spec["default_es"])
        for slot in slots:
            info, photo = image_slots()[slot], self.photos.get(slot)
            self.fields[f"photo:{slot}"] = forms.FileField(label=info["label"], required=False, widget=forms.FileInput(attrs={"accept": "image/jpeg,image/png,image/webp"}))
            if info.get("ratio"):
                self.fields[f"focus:{slot}"] = forms.ChoiceField(label="Keep in view", choices=FOCUS, required=False)
                self.initial[f"focus:{slot}"] = focus_value(photo)
                self.fields[f"alt:{slot}"] = forms.CharField(label="What the photo shows", required=False, max_length=160, widget=forms.TextInput(attrs={"class": "hv-field"}))
                self.initial[f"alt:{slot}"] = photo.alt if photo else ""
            self.fields[f"remove:{slot}"] = forms.BooleanField(label="Go back to the original picture", required=False)

    def clean(self):
        data = super().clean()
        self.prepared = {}
        for slot, info in self.slots():
            upload = data.get(f"photo:{slot}")
            if not upload:
                continue
            try:
                self.prepared[slot] = prepare(upload, cutout=bool(info.get("cutout")))
            except ValidationError as problem:
                self.add_error(f"photo:{slot}", problem)
            if info.get("ratio") and not data.get(f"alt:{slot}"):
                self.add_error(f"alt:{slot}", "Say in a few words what the photo shows, for visitors who can't see it.")
        return data

    def slots(self):
        return [(slot, image_slots()[slot]) for section in self.page["sections"] for slot in section["images"]]

    def save(self):
        """Keep only what differs from the website's own copy. Returns the labels of what changed."""
        changed = []
        for section in self.page["sections"]:
            for spec in section["fields"]:
                if self._save_text(spec):
                    changed.append(f"{section['title']}: {spec['label']}")
        for slot, info in self.slots():
            data = self.cleaned_data
            if save_photo(slot, self.prepared.get(slot), data.get(f"focus:{slot}") or "50,50", clean_line(data.get(f"alt:{slot}")), data[f"remove:{slot}"]):
                changed.append(f"Photo: {info['label']}")
        return changed

    def _save_text(self, spec):
        key = spec["key"]
        value = self.cleaned_data[key]
        stored = "" if value == spec["default"] else encode(spec, value)
        es = ""
        if spec.get("es"):
            es = self.cleaned_data[f"es:{key}"]
            if es == spec["default_es"]:
                es = ""  # with a new English line, the original Spanish would say something else
        row = self.rows.get(key)
        if (stored, es) == ((row.value, row.value_es) if row else ("", "")):
            return False
        if stored or es:
            ContentText.objects.update_or_create(key=key, defaults={"value": stored, "value_es": es})
        else:
            row.delete()
        return True
