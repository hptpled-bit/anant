#!/usr/bin/env python3
"""Post the Anant Innovations catalogue to Instagram, one product per post.

This needs an Instagram Business or Creator account, linked to a Facebook Page,
and a Meta developer app. That is the only way to post through the API.

Setup:
  pip install requests
  export IG_USER_ID=...        # Instagram Business account ID
  export FB_PAGE_TOKEN=...     # token with instagram_basic + instagram_content_publish

Usage:
  python3 social/post_to_instagram.py --dry-run --limit 3
  python3 social/post_to_instagram.py --limit 1
  python3 social/post_to_instagram.py --limit 5 --delay 300
  python3 social/post_to_instagram.py --category watches

Each post needs two API calls: make a media container, then publish it.
Instagram downloads the photo from the public site URL, so the site must be
live and the photo must already be deployed. Posts are logged in ig_posted.json.
"""

import argparse
import csv
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "social" / "instagram_posts.csv"
LOG = ROOT / "social" / "ig_posted.json"
GRAPH = "https://graph.facebook.com/v21.0"


def load_log():
    if LOG.exists():
        return json.loads(LOG.read_text(encoding="utf-8"))
    return {}


def publish(ig_user_id, token, image_url, caption):
    import requests

    made = requests.post(
        f"{GRAPH}/{ig_user_id}/media",
        data={"image_url": image_url, "caption": caption, "access_token": token},
        timeout=120,
    ).json()
    if "error" in made:
        raise RuntimeError(made["error"].get("message", "Unknown Instagram error"))
    creation_id = made["id"]

    for _ in range(20):
        state = requests.get(
            f"{GRAPH}/{creation_id}",
            params={"fields": "status_code", "access_token": token},
            timeout=60,
        ).json()
        if state.get("status_code") == "FINISHED":
            break
        if state.get("status_code") == "ERROR":
            raise RuntimeError("Instagram could not load the photo")
        time.sleep(5)

    done = requests.post(
        f"{GRAPH}/{ig_user_id}/media_publish",
        data={"creation_id": creation_id, "access_token": token},
        timeout=120,
    ).json()
    if "error" in done:
        raise RuntimeError(done["error"].get("message", "Unknown Instagram error"))
    return done["id"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=1)
    ap.add_argument("--start", type=int, default=0)
    ap.add_argument("--category")
    ap.add_argument("--delay", type=int, default=120, help="seconds between posts")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    ig_user_id = os.environ.get("IG_USER_ID")
    token = os.environ.get("FB_PAGE_TOKEN")
    if not args.dry_run and (not ig_user_id or not token):
        sys.exit("Set IG_USER_ID and FB_PAGE_TOKEN first. See the notes at the top of this file.")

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
        if args.dry_run:
            print("---", row["sku"], row["image_url"])
            print(row["caption"])
            print()
        else:
            media_id = publish(ig_user_id, token, row["image_url"], row["caption"])
            log[row["sku"]] = {"media_id": media_id, "time": int(time.time())}
            LOG.write_text(json.dumps(log, indent=2), encoding="utf-8")
            print(f"posted {row['sku']} -> {media_id}")
            time.sleep(args.delay)
        made += 1


if __name__ == "__main__":
    main()
