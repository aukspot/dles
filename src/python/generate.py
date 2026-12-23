import datetime
import json
import os
import re
import sys

import yaml

YAML_DIR = "../../data/dles"
DLES_FILE = "../lib/data/dles.json"
ARCHIVED_DLES_FILE = "../lib/data/archived_dles.json"
REMOVED_DLES_FILE = "../lib/data/removed_dles.json"
REMOVED_NAMES_FILE = "../lib/data/removed_names.json"
DLES_METADATA_FILE = "../lib/data/dles_metadata.json"
DLE_PAGES_FILE = "../lib/data/dle_pages.json"
SCREENSHOTS_DIR = "../../static/screenshots"

ACTIVE_FIELDS = ["name", "aliases", "url", "description", "category", "themes", "reset", "schedule", "id"]

FULL_FIELDS = [
    "id",
    "name",
    "aliases",
    "url",
    "description",
    "category",
    "themes",
    "same_as",
    "reset",
    "schedule",
    "tags",
    "archive_url",
    "notes",
    "previous_urls",
    "previous_names",
    "history",
    "videos",
    "news",
    "links",
]

YAML_FIELD_ORDER = [
    "id",
    "name",
    "aliases",
    "url",
    "description",
    "category",
    "themes",
    "same_as",
    "reset",
    "schedule",
    "tags",
    "status",
    "archive_url",
    "notes",
    "previous_urls",
    "previous_names",
    "history",
    "videos",
    "news",
    "links",
]


def slugify(name):
    """Lowercase, hyphen-separated form of a game name, for filenames."""
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def id_prefix(dle_id):
    """Zero-padded id prefix. Early games use M-prefixed ids, kept verbatim."""
    return f"{dle_id:04d}" if isinstance(dle_id, int) else str(dle_id)


def filename_for(dle):
    """The settled filename for a game that has an id."""
    return f"{id_prefix(dle['id'])}-{slugify(dle['name'])}.yaml"


def current_date():
    return datetime.datetime.now().strftime("%Y-%m-%d")


def read_metadata():
    with open(DLES_METADATA_FILE) as f:
        return json.load(f)


def write_metadata(metadata):
    with open(DLES_METADATA_FILE, "w") as f:
        f.write(json.dumps(metadata, indent=2))


def read_yaml_files():
    """Load every game, returning (filename, record) pairs in filename order."""
    games = []
    for name in sorted(os.listdir(YAML_DIR)):
        if not name.endswith(".yaml"):
            continue
        with open(os.path.join(YAML_DIR, name)) as f:
            games.append((name, yaml.safe_load(f)))
    return games


def split_out_drafts(games):
    """Hold back stubs that have not been filled in yet.

    new_dle.py writes a stub with empty fields. Until it has at least a name
    it cannot claim a filename or an id, so it is kept out of the build
    instead of registering as an unnamed game.
    """
    ready, drafts = [], []
    for filename, dle in games:
        if "id" not in dle and not (dle.get("name") or "").strip():
            drafts.append(filename)
        else:
            ready.append((filename, dle))
    return ready, drafts


def write_yaml(path, dle):
    """Write one game back out, with fields in the canonical order."""
    ordered = {k: dle[k] for k in YAML_FIELD_ORDER if k in dle}
    for key in sorted(dle):
        if key not in ordered:
            ordered[key] = dle[key]

    with open(path, "w") as f:
        yaml.safe_dump(
            ordered,
            f,
            sort_keys=False,
            allow_unicode=True,
            default_flow_style=False,
            width=1000,
        )


def old_slugs(filename, dle):
    """Slugs a game had before being renamed.

    A game's filename keeps the slug of its original name, and previous_names
    lists any names it had since. Pages at those slugs redirect to the
    current one, so links keep working after a rename.
    """
    slugs = [slugify(name) for name in dle.get("previous_names", [])]
    if "id" in dle:
        slugs.append(filename[: -len(".yaml")].split("-", 1)[1])
    current = slugify(dle["name"])
    return list(dict.fromkeys(slug for slug in slugs if slug != current))


def check_duplicate_slugs(games):
    """Refuse to run when two games would claim the same slug.

    Each game claims its current slug and every old slug, since /games/<slug>
    pages exist for all of them. Two games sharing one would make a page or
    a redirect silently point at the wrong game, so this fails instead.
    """
    seen = {}
    clashes = []
    for filename, dle in games:
        for slug in [slugify(dle["name"]), *old_slugs(filename, dle)]:
            if slug in seen:
                clashes.append((slug, seen[slug], filename))
            seen[slug] = filename
    return clashes


def check_same_as(games):
    """Find same_as entries that point at no game, or at the game itself."""
    ids = {dle["id"] for _, dle in games if "id" in dle}
    problems = []
    for filename, dle in games:
        for other in dle.get("same_as") or []:
            if other == dle.get("id"):
                problems.append((filename, other, "points at itself"))
            elif other not in ids:
                problems.append((filename, other, "is not a known id"))
    return problems


def build_redirects(games):
    """Map every old slug to the current slug of the game that had it."""
    redirects = {
        old: slugify(dle["name"])
        for filename, dle in games
        for old in old_slugs(filename, dle)
    }
    return dict(sorted(redirects.items()))


STATUS_EVENTS = {
    "active": ("added", "readded"),
    "removed": ("removed",),
    "archived": ("archived",),
}


def record_status_changes(games, dry_run=False):
    recorded = []
    for filename, dle in games:
        if "id" not in dle:
            continue

        status = dle.get("status", "active")
        expected = STATUS_EVENTS.get(status)
        if not expected:
            continue

        history = dle.setdefault("history", [])
        last = history[-1]["event"] if history else None
        if last in expected:
            continue

        event = "readded" if status == "active" else expected[0]
        history.append({"date": current_date(), "event": event})
        recorded.append((dle["name"], status, event))

        if not dry_run:
            write_yaml(os.path.join(YAML_DIR, filename), dle)

    return recorded


def register_new_games(games, dry_run=False):
    """Assign ids and add dates to each game that does not have them yet.
    """
    metadata = read_metadata()
    next_id = int(metadata["max_id"]) + 1

    registered = []
    for index, (filename, dle) in enumerate(games):
        if "id" in dle:
            continue

        dle["id"] = next_id
        next_id += 1

        history = dle.setdefault("history", [])
        if not any(event["event"] == "added" for event in history):
            history.insert(0, {"date": current_date(), "event": "added"})

        dle.setdefault("status", "active")

        old_path = os.path.join(YAML_DIR, filename)
        new_name = filename_for(dle)
        new_path = os.path.join(YAML_DIR, new_name)
        registered.append((filename, new_name, dle["id"]))

        if not dry_run:
            write_yaml(old_path, dle)
            if new_name != filename:
                os.rename(old_path, new_path)
            games[index] = (new_name, dle)

    if registered and not dry_run:
        metadata["max_id"] = next_id - 1
        write_metadata(metadata)

    return registered


def project(dle, fields):
    return {k: dle[k] for k in fields if k in dle}


def entry_count(records):
    return len(records["dles"]) if "dles" in records else len(records)


def json_default(value):
    if isinstance(value, datetime.date):
        return value.isoformat()
    raise TypeError(f"Can't write {type(value).__name__} to JSON")


def write_json(path, records):
    with open(path, "w") as f:
        f.write(json.dumps(records, indent=2, default=json_default))


def screenshot_for(filename):
    """Site path of a game's screenshot, if one exists.

    Screenshots are named after the game's YAML file (0810-fermi.yaml ->
    0810-fermi.webp), which never changes on rename.
    """
    name = filename[: -len(".yaml")] + ".webp"
    if os.path.exists(os.path.join(SCREENSHOTS_DIR, name)):
        return f"/screenshots/{name}"
    return None


def build_outputs(games, redirects):
    """Split games by status into the site-facing JSON files, plus one
    file with every game for the /games/<slug> pages."""
    by_status = {"active": [], "archived": [], "removed": []}
    screenshots = {}
    for filename, dle in games:
        status = dle.get("status", "active")
        by_status.setdefault(status, []).append(dle)
        screenshots[slugify(dle["name"])] = screenshot_for(filename)

    active = sorted(by_status["active"], key=lambda d: d["name"].lower())
    archived = sorted(by_status["archived"], key=lambda d: d["name"].lower())
    removed = sorted(by_status["removed"], key=lambda d: d["name"].lower())

    def with_shot(d, fields):
        shot = screenshots[slugify(d["name"])]
        return {**project(d, fields), **({"screenshot": shot} if shot else {})}

    def with_added(d):
        added = next(
            (e["date"] for e in d.get("history", []) if e["event"] == "added"), None
        )
        return {**with_shot(d, ACTIVE_FIELDS), **({"added": added} if added else {})}

    return {
        DLES_FILE: [with_added(d) for d in active],
        ARCHIVED_DLES_FILE: [with_shot(d, FULL_FIELDS) for d in archived],
        REMOVED_DLES_FILE: [with_shot(d, FULL_FIELDS) for d in removed],
        REMOVED_NAMES_FILE: {str(d["id"]): d["name"] for d in removed},
        DLE_PAGES_FILE: {
            "dles": [
                {
                    "slug": slugify(d["name"]),
                    "status": d.get("status", "active"),
                    **with_shot(d, FULL_FIELDS),
                }
                for d in active + archived + removed
            ],
            "redirects": redirects,
        },
    }


def main(dry_run=False):
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    games = read_yaml_files()

    games, drafts = split_out_drafts(games)
    for filename in drafts:
        print(f"Skipping {filename}: no name yet")

    clashes = check_duplicate_slugs(games)
    if clashes:
        for slug, first, second in clashes:
            print(f"ERROR: '{slug}' claimed by both {first} and {second}")
        print("Give the games distinct names, or fix the clashing previous_names entry.")
        return 1

    same_as_problems = check_same_as(games)
    if same_as_problems:
        for filename, other, reason in same_as_problems:
            print(f"ERROR: {filename}: same_as {other} {reason}")
        return 1

    registered = register_new_games(games, dry_run)
    for old_name, new_name, dle_id in registered:
        arrow = "would be" if dry_run else ""
        print(f"Registered id {dle_id}: {old_name} {arrow} -> {new_name}")

    recorded = record_status_changes(games, dry_run)
    for name, status, event in recorded:
        verb = "would record" if dry_run else "Recorded"
        print(f"{verb} {event} for {name} (status: {status})")

    outputs = build_outputs(games, build_redirects(games))

    for path, records in outputs.items():
        label = os.path.basename(path)
        if dry_run:
            existing = []
            if os.path.exists(path):
                with open(path) as f:
                    existing = json.load(f)
            fresh = json.loads(json.dumps(records, default=json_default))
            state = "unchanged" if existing == fresh else "WOULD CHANGE"
            print(f"  {label}: {entry_count(records)} entries ({state})")
        else:
            write_json(path, records)
            print(f"  {label}: {entry_count(records)} entries")

    return 0


if __name__ == "__main__":
    sys.exit(main(dry_run="--check" in sys.argv))
