# Facebook posting for Anant Innovations

This folder holds the post text for all 199 products and a script that posts them
to a Facebook Page, one product per post.

Files:

- `facebook_posts.csv` — one row per product: name, price, photo path, link and caption.
- `post_to_facebook.py` — posts the rows through the Facebook Graph API and remembers
  which products are already posted in `posted.json`.
- `posted.json` — made by the script after the first post.
- `instagram_posts.csv` — the same products with a shorter caption and the public photo URL.
- `post_to_instagram.py` — posts to an Instagram Business account (see part 4).
- `ig_posted.json` — made by the Instagram script after the first post.

## 1. Make the Page (you must do this, it needs your Facebook login)

1. Open facebook.com, then Pages, then **Create new Page**.
2. Name: Anant Innovations. Category: Shopping and retail.
3. Add the logo, a cover photo, the phone number 8279385885, the email
   samarthmotors17@gmail.com and the site anantinnovations.online.

You can make one Page for the whole store, or one Page per category
(watches, audio, fragrance, home, care, drinks). The script posts to one Page
at a time, so run it with `--category` for each Page.

## 2. Get a Page access token

1. Open developers.facebook.com and make an app of type Business.
2. Add the product **Facebook Login** and the permission `pages_manage_posts`.
3. In the Graph API Explorer, pick your app, ask for `pages_manage_posts`,
   `pages_show_list` and `pages_read_engagement`, then log in as the Page owner.
4. Copy the Page token (not the user token) and the Page ID.

Keep the token private. Do not put it in a file that goes to GitHub.

## 3. Post

```bash
cd uf5/anant
pip install requests
export FB_PAGE_ID=1234567890
export FB_PAGE_TOKEN=EAAG...
python3 social/post_to_facebook.py --dry-run --limit 3   # check the text first
python3 social/post_to_facebook.py --limit 1             # post one product
python3 social/post_to_facebook.py --limit 5 --delay 300 # post five, 5 min apart
python3 social/post_to_facebook.py --category audio      # only audio products
```

The script stops on the first error and prints it. A product is never posted twice.

## 4. Instagram

I cannot make an Instagram account. Signup needs a phone or email code, so do it in the app:

1. Install Instagram. Sign up with the username `anantinnovations`, or add `.online`
   if the name is taken. Use the store email and phone number.
2. Set the profile: name "Anant Innovations", the logo, the bio
   "Watches, audio, attar and home items · COD · WhatsApp 8279385885",
   and the site link anantinnovations.online.
3. Change your password after signup and keep it private. Never send a password in chat.
4. Convert the account to Business (Settings, Account type). Link it to the Facebook Page.
5. Get the Instagram Business account ID and a token with `instagram_basic` and
   `instagram_content_publish` from the Meta app, then run:

```bash
cd uf5/anant
export IG_USER_ID=1784...
export FB_PAGE_TOKEN=EAAG...
python3 social/post_to_instagram.py --dry-run --limit 3
python3 social/post_to_instagram.py --limit 1
```

Instagram downloads each photo from `https://anantinnovations.online/...`, so the
photo must already be on the live site. All 199 are live now.

## Posting order

Post two to three products a day, not all 199 at once. Start with the six products
that carry a badge on the site, then go category by category. Meta Business Suite
can also schedule posts if you prefer to paste the captions by hand.
