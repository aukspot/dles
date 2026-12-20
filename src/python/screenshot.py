"""Add screenshots for games, ready for their /games/<slug> pages.

One game, using the newest image in ~/Pictures/tmp (moved to done/ after):
    python3 screenshot.py <name, slug or id>

One game, from a given image:
    python3 screenshot.py <name, slug or id> <image>

A batch, matched in id order to the images in a folder, oldest first:
    python3 screenshot.py --range 1,100 --folder ~/Pictures/tmp

The next games still missing a screenshot, a few at a time:
    python3 screenshot.py --next 10 --folder ~/Pictures/tmp [--open]

The first run lists the games (and with --open, opens them in browser tabs in
the same order) and saves that list in the folder. Take the screenshots in that
order, then run the same command again: it pairs them with the saved list,
asks before saving, moves the used images into done/ and lists the next games.

A thumbnail for one of a game's videos (1 is the first in its videos list),
cropped to 16:9 and saved as static/thumbnails/<yaml filename>-<video>.webp,
with its path written into that video's entry in the YAML file:
    python3 screenshot.py <name, slug or id> --video 1 [<image>]

To leave games out of --next and --range (say their site is down), add them
to the skip list, screenshot-skip.txt. Delete a line there to bring one back:
    python3 screenshot.py --skip <name, slug or id> [...]

Removed games are skipped in a batch, since their sites are gone. The batch
lists every pairing and asks before writing anything (--yes to skip that).

Each image can be any size or shape. It is padded out to 4:3 with the color
of its top-left pixel (so a capture with a plain backdrop blends in), scaled
to 960x720 and saved as static/screenshots/<yaml filename>.webp, with a
400x300 copy in static/screenshots/small/ for the list and grid views. Needs
ImageMagick (brew install imagemagick). Re-run generate.py afterwards.

To make any missing small copies (say after replacing images by hand):
    python3 screenshot.py --small
"""

import argparse
import json
import os
import re
import subprocess
import sys

from generate import SCREENSHOTS_DIR, YAML_DIR, read_yaml_files, slugify, write_yaml

WIDTH, HEIGHT = 960, 720
SMALL_WIDTH, SMALL_HEIGHT = 400, 300
SMALL_DIR = os.path.join(SCREENSHOTS_DIR, "small")
THUMB_WIDTH, THUMB_HEIGHT = 640, 360
THUMBNAILS_DIR = "../../static/thumbnails"
IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp", ".heic")
QUEUE_FILE = ".screenshot-queue.json"
DEFAULT_FOLDER = "~/Pictures/tmp"
SKIP_FILE = "screenshot-skip.txt"


def read_skipped():
    """Ids in the skip list. Each line is an id, then the name for readability."""
    if not os.path.exists(SKIP_FILE):
        return set()
    with open(SKIP_FILE) as f:
        return {int(line.split()[0]) for line in f if line.strip() and not line.startswith("#")}


def wanted(dle, skipped):
    return dle.get("status", "active") != "removed" and dle.get("id") not in skipped


def run_skip(games, queries):
    skipped = read_skipped()
    for query in queries:
        _, dle = find_game(games, query)
        if not dle:
            print(f"No game matches '{query}'")
            return 1
        if dle["id"] in skipped:
            print(f"Already skipping {dle['id']} {dle['name']}")
            continue
        with open(SKIP_FILE, "a") as f:
            f.write(f"{dle['id']} {dle['name']}\n")
        skipped.add(dle["id"])
        print(f"Skipping {dle['id']} {dle['name']}")
    return 0


def find_game(games, query):
    for filename, dle in games:
        if str(dle.get("id")) == query or slugify(dle.get("name") or "") == slugify(query):
            return filename, dle
    return None, None


def games_in_range(games, first, last):
    """Games with ids first..last, in id order, leaving out removed and skipped ones."""
    skipped = read_skipped()
    in_range = [
        (filename, dle)
        for filename, dle in games
        if isinstance(dle.get("id"), int)
        and first <= dle["id"] <= last
        and wanted(dle, skipped)
    ]
    return sorted(in_range, key=lambda game: game[1]["id"])


def images_in(folder):
    """Images in a folder, in the order they were taken."""
    paths = [
        os.path.join(folder, name)
        for name in os.listdir(folder)
        if name.lower().endswith(IMAGE_EXTENSIONS)
    ]
    created = lambda path: getattr(os.stat(path), "st_birthtime", os.path.getmtime(path))
    return sorted(paths, key=created)


def output_path(filename):
    return os.path.join(SCREENSHOTS_DIR, filename[: -len(".yaml")] + ".webp")


def corner_color(image):
    result = subprocess.run(
        ["magick", image, "-format", "%[pixel:p{0,0}]", "info:"],
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.strip()


def save_screenshot(image, filename):
    out = output_path(filename)
    os.makedirs(SCREENSHOTS_DIR, exist_ok=True)
    subprocess.run(
        [
            "magick", image,
            "-resize", f"{WIDTH}x{HEIGHT}",
            "-background", corner_color(image),
            "-gravity", "center",
            "-extent", f"{WIDTH}x{HEIGHT}",
            "-quality", "80",
            out,
        ],
        check=True,
    )
    save_small(out)
    return out


def save_small(screenshot):
    os.makedirs(SMALL_DIR, exist_ok=True)
    subprocess.run(
        [
            "magick", screenshot,
            "-resize", f"{SMALL_WIDTH}x{SMALL_HEIGHT}",
            "-quality", "75",
            os.path.join(SMALL_DIR, os.path.basename(screenshot)),
        ],
        check=True,
    )


def run_small():
    made = 0
    for name in sorted(os.listdir(SCREENSHOTS_DIR)):
        full = os.path.join(SCREENSHOTS_DIR, name)
        small = os.path.join(SMALL_DIR, name)
        if not name.endswith(".webp"):
            continue
        if os.path.exists(small) and os.path.getmtime(small) >= os.path.getmtime(full):
            continue
        save_small(full)
        made += 1
    print(f"Made {made} small screenshot(s)")
    return 0


def video_key(video, number):
    """YouTube id when there is one, so the file name survives reordering the list."""
    match = re.search(r"(?:youtu\.be/|[?&]v=)([\w-]{11})", video.get("url", ""))
    return match.group(1) if match else str(number)


def save_thumbnail(image, filename, dle, number):
    video = dle["videos"][number - 1]
    name = f"{filename[: -len('.yaml')]}-{video_key(video, number)}.webp"
    out = os.path.join(THUMBNAILS_DIR, name)
    os.makedirs(THUMBNAILS_DIR, exist_ok=True)
    subprocess.run(
        [
            "magick", image,
            "-resize", f"{THUMB_WIDTH}x{THUMB_HEIGHT}^",
            "-gravity", "center",
            "-extent", f"{THUMB_WIDTH}x{THUMB_HEIGHT}",
            "-quality", "80",
            out,
        ],
        check=True,
    )
    video["thumbnail"] = f"/thumbnails/{name}"
    write_yaml(os.path.join(YAML_DIR, filename), dle)
    return out


def run_single(games, query, image, folder, yes, video=None):
    filename, dle = find_game(games, query)
    if not filename:
        print(f"No game matches '{query}'")
        return 1

    if video is not None:
        videos = dle.get("videos") or []
        if not 1 <= video <= len(videos):
            print(f"{dle['name']} has {len(videos)} video(s), no video {video}")
            return 1
        target = f"{dle['name']} video {video} ({videos[video - 1].get('title', '')})"
        replaces = bool(videos[video - 1].get("thumbnail"))
    else:
        target = f"{dle['id']} {dle['name']}"
        replaces = os.path.exists(output_path(filename))

    from_folder = image is None
    if from_folder:
        images = images_in(folder) if os.path.isdir(folder) else []
        if not images:
            print(f"No images in {folder}")
            return 1
        image = images[-1]
        note = " (replaces existing)" if replaces else ""
        print(f"  {os.path.basename(image)} -> {target}{note}")
        # With several images it's easy to grab the wrong one, so check first
        if len(images) > 1 and not yes:
            if input(f"{len(images)} images in the folder, use the newest? [y/N] ").lower() != "y":
                print("Nothing was saved.")
                return 1

    if video is not None:
        out = save_thumbnail(image, filename, dle, video)
    else:
        out = save_screenshot(image, filename)
    if from_folder:
        done = os.path.join(folder, "done")
        os.makedirs(done, exist_ok=True)
        os.rename(image, os.path.join(done, os.path.basename(image)))
    kind = "video thumbnail" if video is not None else "screenshot"
    print(f"Saved {dle['name']} {kind} to {os.path.relpath(out, '../..')}")
    return 0


def run_batch(games, first, last, folder, yes):
    targets = games_in_range(games, first, last)
    images = images_in(folder)

    for (filename, dle), image in zip(targets, images):
        note = " (replaces existing)" if os.path.exists(output_path(filename)) else ""
        print(f"  {os.path.basename(image)} -> {dle['id']} {dle['name']}{note}")

    if len(images) != len(targets):
        print(
            f"ERROR: {len(images)} images but {len(targets)} games in "
            f"{first}-{last} (removed and skipped games are left out). Nothing was saved."
        )
        for _, dle in targets[len(images):]:
            print(f"  no image for {dle['id']} {dle['name']}")
        for image in images[len(targets):]:
            print(f"  no game for {os.path.basename(image)}")
        return 1

    if not yes and input(f"Save {len(images)} screenshots? [y/N] ").lower() != "y":
        print("Nothing was saved.")
        return 1

    for (filename, dle), image in zip(targets, images):
        save_screenshot(image, filename)
    print(f"Saved {len(images)} screenshots to {os.path.relpath(SCREENSHOTS_DIR, '../..')}")
    return 0


def confirm_and_save(pairs, yes):
    """pairs is a list of ((filename, dle), image). Returns True if saved."""
    for (filename, dle), image in pairs:
        note = " (replaces existing)" if os.path.exists(output_path(filename)) else ""
        print(f"  {os.path.basename(image)} -> {dle['id']} {dle['name']}{note}")
    if not yes and input(f"Save {len(pairs)} screenshots? [y/N] ").lower() != "y":
        print("Nothing was saved.")
        return False
    for (filename, dle), image in pairs:
        save_screenshot(image, filename)
    print(f"Saved {len(pairs)} screenshots to {os.path.relpath(SCREENSHOTS_DIR, '../..')}")
    return True


def show_queue(queue, open_urls, start=1):
    print("Take screenshots of these games, in this order:")
    for number, (_, dle) in enumerate(queue, start):
        print(f"  {number:>2}. {dle['id']} {dle['name']} - {dle.get('url', '')}")
    if open_urls:
        for _, dle in queue:
            if dle.get("url"):
                subprocess.run(["open", dle["url"]])


def run_next(games, count, folder, yes, open_urls):
    queue_path = os.path.join(folder, QUEUE_FILE)
    by_filename = dict(games)
    images = images_in(folder)
    skipped = read_skipped()

    if os.path.exists(queue_path):
        with open(queue_path) as f:
            queue = [
                (name, by_filename[name])
                for name in json.load(f)
                if name in by_filename and by_filename[name].get("id") not in skipped
            ]

        if len(images) < len(queue):
            print(f"{len(images)} of {len(queue)} screenshots taken so far:")
            for (_, dle), image in zip(queue, images):
                print(f"  {os.path.basename(image)} -> {dle['id']} {dle['name']}")
            print()
            show_queue(queue[len(images):], open_urls, start=len(images) + 1)
            return 0

        if len(images) > len(queue):
            print(f"ERROR: {len(images)} images but {len(queue)} games queued. Nothing was saved.")
            for image in images[len(queue):]:
                print(f"  no game for {os.path.basename(image)}")
            return 1

        if not confirm_and_save(list(zip(queue, images)), yes):
            return 1

        done = os.path.join(folder, "done")
        os.makedirs(done, exist_ok=True)
        for image in images:
            os.rename(image, os.path.join(done, os.path.basename(image)))
        os.remove(queue_path)
        print()
    elif images:
        print(f"ERROR: {folder} already has images but no saved list. Move them out first.")
        return 1

    queue = [
        (filename, dle)
        for filename, dle in games
        if wanted(dle, skipped) and not os.path.exists(output_path(filename))
    ][:count]
    if not queue:
        print("Every game has a screenshot.")
        return 0

    with open(queue_path, "w") as f:
        json.dump([filename for filename, _ in queue], f, indent=2)
    show_queue(queue, open_urls)
    return 0


def parse_range(value):
    first, last = (int(part) for part in value.split(","))
    return first, last


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("game", nargs="?", help="name, slug or id of one game")
    parser.add_argument("image", nargs="?", help="screenshot of that game (default: newest in --folder)")
    parser.add_argument("--range", type=parse_range, help="first,last ids")
    parser.add_argument("--next", type=int, metavar="N", help="queue the next N games missing a screenshot")
    parser.add_argument("--folder", default=DEFAULT_FOLDER, help=f"folder of screenshots (default: {DEFAULT_FOLDER})")
    parser.add_argument("--open", action="store_true", help="with --next, open the queued games in the browser")
    parser.add_argument("--skip", nargs="+", metavar="GAME", help="add games to the skip list")
    parser.add_argument("--video", type=int, metavar="N", help="save a thumbnail for the game's Nth video instead")
    parser.add_argument("--yes", action="store_true", help="save without asking")
    parser.add_argument("--small", action="store_true", help="make any missing small copies of screenshots")
    args = parser.parse_args()

    image = args.image and os.path.abspath(os.path.expanduser(args.image))
    folder = args.folder and os.path.abspath(os.path.expanduser(args.folder))
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    if args.small:
        return run_small()
    games = read_yaml_files()

    if args.skip:
        return run_skip(games, args.skip)
    if args.next:
        os.makedirs(folder, exist_ok=True)
        return run_next(games, args.next, folder, args.yes, args.open)
    if args.range:
        return run_batch(games, *args.range, folder, args.yes)
    if args.game:
        return run_single(games, args.game, image, folder, args.yes, args.video)
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())
