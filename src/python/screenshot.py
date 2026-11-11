"""Add screenshots for games, ready for their /games/<slug> pages.

One game:
    python3 screenshot.py <name, slug or id> <image>

A batch, matched in id order to the images in a folder, oldest first:
    python3 screenshot.py --range 1,100 --folder ~/Pictures/tmp

Removed games are skipped in a batch, since their sites are gone. The batch
lists every pairing and asks before writing anything (--yes to skip that).

Each image can be any size or shape. It is padded out to 4:3 with the color
of its top-left pixel (so a capture with a plain backdrop blends in), scaled
to 960x720 and saved as static/screenshots/<yaml filename>.webp. Needs
ImageMagick (brew install imagemagick). Re-run generate.py afterwards.
"""

import argparse
import os
import subprocess
import sys

from generate import SCREENSHOTS_DIR, read_yaml_files, slugify

WIDTH, HEIGHT = 960, 720
IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp", ".heic")


def find_game(games, query):
    for filename, dle in games:
        if str(dle.get("id")) == query or slugify(dle.get("name") or "") == slugify(query):
            return filename, dle
    return None, None


def games_in_range(games, first, last):
    """Games with ids first..last, in id order, leaving out removed ones."""
    in_range = [
        (filename, dle)
        for filename, dle in games
        if isinstance(dle.get("id"), int)
        and first <= dle["id"] <= last
        and dle.get("status", "active") != "removed"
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
    return out


def run_single(games, query, image):
    filename, dle = find_game(games, query)
    if not filename:
        print(f"No game matches '{query}'")
        return 1
    out = save_screenshot(image, filename)
    print(f"Saved {dle['name']} screenshot to {os.path.relpath(out, '../..')}")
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
            f"{first}-{last} (removed games are skipped). Nothing was saved."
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


def parse_range(value):
    first, last = (int(part) for part in value.split(","))
    return first, last


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("game", nargs="?", help="name, slug or id of one game")
    parser.add_argument("image", nargs="?", help="screenshot of that game")
    parser.add_argument("--range", type=parse_range, help="first,last ids")
    parser.add_argument("--folder", help="folder of screenshots for --range")
    parser.add_argument("--yes", action="store_true", help="save without asking")
    args = parser.parse_args()

    image = args.image and os.path.abspath(os.path.expanduser(args.image))
    folder = args.folder and os.path.abspath(os.path.expanduser(args.folder))
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    games = read_yaml_files()

    if args.range and folder:
        return run_batch(games, *args.range, folder, args.yes)
    if args.game and image:
        return run_single(games, args.game, image)
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())
