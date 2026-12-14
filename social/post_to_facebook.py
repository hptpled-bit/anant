#!/usr/bin/env python3
"""Post the Anant Innovations catalogue to a Facebook Page, one product per post.

Setup:
  pip install requests
  export FB_PAGE_ID=...        # the Page ID from the Page settings
  export FB_PAGE_TOKEN=...     # a Page access token with pages_manage_posts
  export SITE_URL=https://anantinnovations.online

Usage:
  python3 social/post_to_facebook.py --dry-run        # print the first 3 posts
  python3 social/post_to_facebook.py --limit 1        # post one product
  python3 social/post_to_facebook.py --start 0 --limit 10
  python3 social/post_to_facebook.py --category audio # only one category

The script keeps a log in social/posted.json so a product is never posted twice.
It waits between posts and stops on the first error. Photos are uploaded from
assets/img, so run it from the repo root: uf5/anant.
"""

import argparse
import csv
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "social" / "facebook_posts.csv"
LOG = ROOT / "social" / "posted.json"
GRAPH = "https://graph.facebook.com/v21.0"


def load_log():
    if LOG.exists():
        return json.loads(LOG.read_text(encoding="utf-8"))
    return {}


def save_log(log):
    LOG.write_text(json.dumps(log, indent=2), encoding="utf-8")


def post_photo(page_id, token, image_path, caption):
    import requests

    url = f"{GRAPH}/{page_id}/photos"
    with open(image_path, "rb") as fh:
        resp = requests.post(
            url,
            data={"caption": caption, "access_token": token},
            files={"source": fh},
            timeout=120,
        )
    data = resp.json()
    if "error" in data:
        raise RuntimeError(data["error"].get("message", "Unknown Facebook error"))
    return data.get("post_id") or data.get("id")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=1, help="how many posts to make")
    ap.add_argument("--start", type=int, default=0, help="skip this many rows")
    ap.add_argument("--category", help="only this category, e.g. watches")
    ap.add_argument("--delay", type=int, default=120, help="seconds between posts")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    page_id = os.environ.get("FB_PAGE_ID")
    token = os.environ.get("FB_PAGE_TOKEN")
    if not args.dry_run and (not page_id or not token):
        sys.exit("Set FB_PAGE_ID and FB_PAGE_TOKEN first. See the notes at the top of this file.")

    rows = list(csv.DictReader(POSTS.open(encoding="utf-8")))
    if args.category:
        rows = [r for r in rows if r["category"] == args.category]

    log = load_log()
    todo = [r for r in rows if r["sku"] not in log][args.start:]
    print(f"{len(todo)} products pending, posting {min(args.limit, len(todo))}")

    made = 0
    for row in todo:
        if made >= args.limit:
            break
        image = ROOT / row["image"]
        if not image.exists():
            print(f"skip {row['sku']}: photo missing at {image}")
            continue
        if args.dry_run:
            print("---", row["sku"], row["name"])
            print(row["caption"])
            print()
        else:
            post_id = post_photo(page_id, token, image, row["caption"])
            log[row["sku"]] = {"post_id": post_id, "time": int(time.time())}
            save_log(log)
            print(f"posted {row['sku']} -> {post_id}")
            time.sleep(args.delay)
        made += 1


if __name__ == "__main__":
    main()
