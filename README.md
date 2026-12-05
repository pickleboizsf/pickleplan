# 🥒🏓 Pickleplan — Pickleboyz Men's Retreat 2027ish

A tiny static site for the Pickleboyz to vote on trip weekends (and later locations and houses).
It's hosted free on GitHub Pages. Votes are saved in a Google Sheet through a small Google Apps Script.

```
index.html          the page
style.css           the look
app.js              voting logic
config.js           ← weekends, roster, and the Sheet URL live here
assets/             images
apps-script/Code.gs ← paste this into Google Apps Script (it runs on Google, not GitHub)
```

Until `SCRIPT_URL` is filled in, the site runs in **demo mode**. Votes are saved only in your own browser, and some sample votes are added so you can see how it looks.

---

## 1. Set up the Google Sheet (about 10 min, one time)

1. Go to [sheets.new](https://sheets.new) and name the sheet something like **Pickleplan votes**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete whatever is in `Code.gs` and paste in the full contents of `apps-script/Code.gs` from this repo. Click 💾 **Save**.
4. **Set the group password.** It's kept here so it never appears on GitHub:
   - Click ⚙️ **Project Settings** (left sidebar) and scroll down to **Script Properties**.
   - Click **Add script property**. Property: `PASSWORD`, Value: your group password. Then **Save**.
5. Click **Deploy → New deployment**.
   - Click the gear next to "Select type" and choose **Web app**.
   - **Execute as:** Me
   - **Who has access:** Anyone
   - Click **Deploy**.
6. Google asks you to authorize the script.
   - Choose your account. If you see "Google hasn't verified this app", click **Advanced → Go to (project name) (unsafe)**. It's your own script, so this is expected.
   - Allow access.
7. Copy the **Web app URL** (it ends in `/exec`).
8. Open `config.js` and paste the URL between the quotes:
   ```js
   SCRIPT_URL: "https://script.google.com/macros/s/XXXXXXXX/exec",
   ```

The first vote creates a `votes` tab in the sheet. Each row shows who voted, on which weekend, and how.

## 2. Publish on GitHub Pages

1. Upload every file and folder in this repo to the root of `pickleboizsf/pickleplan` (on GitHub: **Add file → Upload files**, then drag them all in).
2. In the repo, go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, **Branch** to `main`, and **Folder** to `/ (root)`. Click **Save**.
4. After a minute or two the site is live at **https://pickleboizsf.github.io/pickleplan/**.

Send that link and the password to the group chat.

---

## Changing things later

| Want to… | Edit |
|---|---|
| Add or remove a weekend | `WEEKENDS` in `config.js` (use the Friday's date) |
| Grey out a weekend on the calendar | `BLOCKED` in `config.js` |
| Add or remove a person | `ROSTER` in **both** `config.js` and `apps-script/Code.gs` |
| Change the password | Script Properties in Apps Script (no redeploy needed) |
| Change `Code.gs` | Paste the new code, then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same. |
| Clear a bad vote | Delete its row in the `votes` tab |

## How it works

- Everyone picks their name and enters the group password. The browser remembers them after that.
- ✓ means "I can make it Fri–Sun" and ✗ means "I can't". Tapping your current choice again clears it.
- The page re-checks the sheet every 20 seconds, so other people's votes show up on their own.
- The password and roster are checked by the Apps Script on Google's side. Someone who finds the site can't vote without the password.
- Votes are stored generically (`poll`, `option`, `name`, `vote`), so the Locations and Houses tabs can reuse the same sheet later.
