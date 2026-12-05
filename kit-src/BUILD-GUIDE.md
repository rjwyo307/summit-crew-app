# Crew App: Turnkey Build Guide

A phone app for an electrical contractor's crew: code lookups with pictures, calculators, pipe bending, the company handbook, SOPs, safety, and an "ask any code question" box. Each person signs in with their cell number, and what they see depends on their role (field, office, estimator, management).

This guide and the starter kit next to it were built from Summit Electrical Solutions' live app (Gillette, WY). Everything that had to be fixed to make it work is written in here, so the next build should go straight through.

**How to use this:** give Claude this guide and the zipped starter kit, then paste the prompt in Part 3. Claude does the building. You do the account sign-ups and a few clicks it can't do for you.

---

## Part 1: What you get

**Tabs (who sees them is set per tab)**

| Tab | What's in it | Field | Office | Estimator | Mgmt |
|---|---|---|---|---|---|
| Home | Company core values | ✓ | ✓ | ✓ | ✓ |
| Residential | Rough-in and trim rules: AFCI/GFCI, receptacle spacing, smoke/CO, attic protection, mounting heights | ✓ | | ✓ | ✓ |
| Commercial | GFCI in commercial kitchens and so on, commercial tidbits | ✓ | | ✓ | ✓ |
| Calculators | Wire (ampacity by amps, Romex 60°C vs THHN 75°C, voltage drop, conduit fill with Cu/Al and derating note), Motors, Power, A/C sizing from MCA/MOCP, Convert | ✓ | | ✓ | ✓ |
| Bending | Offsets, saddles, kicks, multipliers and shrink | ✓ | | ✓ | ✓ |
| Code | About 75 of the most looked-up NEC sections in plain language, tap to open, 40 drawn diagrams, plus the Ask box | ✓ | | ✓ | ✓ |
| Local | Your city/AHJ rules and phone numbers (some sections office only) | ✓ | ✓ | ✓ | ✓ |
| Handbook | Searchable company handbook | ✓ | ✓ | ✓ | ✓ |
| SOPs | Job duties (Apprentice / Journeyman), Truck policy, office SOPs (encrypted) | varies | | | ✓ |
| Safety | Safety steps | ✓ | ✓ | ✓ | ✓ |
| The 20 | Each person's 1-on-1 meetings: current goals, past 20s; private leader notes | own | own | own | own + field* |
| Invite list | Add people, change role, reset password, remove | | | | ✓ |

\* Field-crew 20s are visible only to people you switch on (`sees_field_20s`), not to every manager.

**Other features**

- Built for phones: a bottom tab bar (Home, Code, Calcs, Residential, More), a header that scrolls away while the search bar stays pinned, big readable tables with green Yes / grey No tags, tap-to-call phone numbers, and button rows that swipe sideways.
- Search bar that searches the whole app. It clears itself when you tap another tab.
- Updates itself: every time someone brings the app back up with signal, it checks the live site and reloads if anything changed. There's also a Refresh app button in More.
- Management can switch "view as" field, office or estimator to check what each role sees.
- Stays signed in. Removing someone from the Invite list kicks them out the next time they open the app.
- Installs to the phone home screen with your logo as the icon.
- Works with no cell signal. Opened once with signal, the app saves itself on the phone, and every later open with signal saves the newest version. Only Ask, the Invite list and office SOPs need signal; a yellow bar shows when there's none.
- The Ask box answers from your app's own text first (blue tag), or from general NEC knowledge (yellow tag, "verify in the book").

**What it costs to run:** GitHub, Cloudflare Pages and Supabase free tiers cover a crew-sized company. The Ask box uses the Anthropic API, which costs pennies a question. A domain you probably already own.

---

## Part 2: What you need before starting

1. **Claude** with the **GitHub** and **Supabase** connectors turned on (Settings > Connectors). With these, Claude can push code and set up the database for you.
2. **A GitHub account.** Create an empty repo yourself (for example `yourco-crew-app`). Claude can't create repos. Then install the **Claude GitHub App** on that repo, or Claude's pushes get refused.
3. **A Supabase account** (supabase.com). Create one project (for example `yourco-crew-app`), with the region nearest you.
4. **A Cloudflare account** (cloudflare.com), free plan.
5. **An Anthropic API account** (console.anthropic.com) for the Ask box. Choose "Individual" if asked. Add a few dollars of credit. You'll create a key in Step 5.
6. **Your company content.** Collect what you have of the following. Anything missing can start as a sample and get filled in later:
   - Logo (PNG or PDF) and brand colors
   - Core values
   - Employee handbook (Google Doc, Word or PDF)
   - Apprentice and Journeyman job duties
   - Truck policy, safety program, any office SOPs
   - Your standard mounting heights (receptacles, switches, under-cabinet feed, and so on)
   - Your city or county: which NEC edition is enforced inside and outside city limits, local amendments, and phone numbers for the building department and utility
   - Your crew list: name, cell, role, and a starting password for each (Summit uses each person's 6-digit birthday)
   - Which software you use for jobs (Summit uses Jobber; change wording if you use something else)

---

## Part 3: The prompt to give Claude

Start a new Claude chat (ideally inside a Project). Attach `crew-app-starter-kit.zip` and this guide, then paste:

> I run [COMPANY NAME], an electrical contractor in [TOWN, STATE]. Attached is a starter kit and build guide for a crew app another contractor built. Build me the same app for my company by following BUILD-GUIDE.md step by step. My GitHub repo is [OWNER/REPO]. My Supabase project is [PROJECT NAME]. My domain is [yourdomain.com] and I want the app at [app.yourdomain.com]. Rebrand everything to my company: logo, colors, name and wording. Replace the sample company content with mine as I give it to you. Keep anything that's from the NEC and general trade knowledge. Tell me each time you need me to click something or sign up for something, one step at a time.

Then work through Part 4 together.

---

## Part 4: Step by step

### Step 1: Unzip the kit and look it over (Claude)

```
public/index.html            the whole app: one file, no build step
public/manifest.webmanifest  home-screen app name and colors
public/sw.js                 offline support (saves the app on the phone)
public/_headers              tells Cloudflare not to cache sw.js and the page
public/vendor/supabase.js    sign-in library, hosted with the app so it works offline
public/fonts/                Staatliches and Barlow fonts, hosted with the app
public/*.png                 icons (replace with your logo)
wrangler.jsonc               Cloudflare config (serves public/)
supabase/schema.sql          database tables, security rules, grants
supabase/first-owner.sql     makes the owner's account a manager
supabase/functions/admin-users/index.ts   Invite list backend
supabase/functions/ask-code/index.ts      Ask box backend
tools/encrypt_doc.py         locks office-only documents
```

Five placeholders in `public/index.html` must be filled in:

| Placeholder | Put in |
|---|---|
| `__SUPABASE_URL__` | Supabase > Project Settings > API > Project URL |
| `__SUPABASE_ANON_KEY__` | The **legacy anon** key (the long one starting `eyJ...`) |
| `__YOUR_DOMAIN_REGEX__` | Your domain written for a regex, e.g. `yourco\.com` |
| `__LOGIN_DOMAIN__` | A made-up sign-in domain, e.g. `crew.yourco.com` (no email is ever sent there) |
| `__APP_HOST__` | e.g. `app.yourco.com` |

`__LOGIN_DOMAIN__` must also go in `LOGIN_DOMAIN` at the top of `admin-users/index.ts`, and the two must match exactly.

### Step 2: Push to GitHub (Claude)

Claude copies the kit into your repo on branch `main` and pushes. If the push gets a 403 error, the Claude GitHub App isn't installed on that repo yet (Part 2, item 2).

### Step 3: Set up the database (Claude, via the Supabase connector)

Claude runs `supabase/schema.sql` on your project. It creates:

- `profiles`: name, 10-digit phone, role
- `doc_keys`: keys for locked office documents
- `my_role()`: a helper so security rules can check your role
- Row-level security: each person sees only their own profile, management sees everyone, and doc keys go only to the roles listed

**Don't skip the GRANT lines at the bottom.** New Supabase projects don't give tables any access by default. Without them:
- sign-in shows "Couldn't reach the server", because `authenticated` can't read `profiles`
- adding people says "Management only", because `service_role` can't read `profiles`

In **Authentication > Sign In / Providers > Email**, leave email sign-in on. Accounts are created already confirmed, so no emails go out. Turn **leaked password protection** off (Authentication > Policies). It blocks simple birthday passwords.

### Step 4: Deploy the two server functions (Claude)

Claude deploys `admin-users` and `ask-code` as Supabase Edge Functions, both with **Verify JWT on**. Before that, it fills in the settings at the top of `ask-code/index.ts`:
- company name
- town
- who to ask when unsure
- which NEC editions are enforced locally

Keep `max_tokens: 2000`. A lower number cut the last line off answers.

### Step 5: Add the API key (you, not Claude)

1. Go to console.anthropic.com > API Keys > Create key, and copy it.
2. Go to Supabase > Edge Functions > Secrets > Add new secret.
3. Name it `ANTHROPIC_API_KEY`, paste the key as the value, and save.

**Never paste the API key into a chat or commit it to GitHub.** It only lives in Supabase secrets.

### Step 6: Host it on Cloudflare Pages (you, with Claude walking you through)

1. In Cloudflare, go to **Workers & Pages > Create > Pages** (the Pages tab, **not** Workers) > Connect to Git, and pick your repo.
2. Framework preset: **None**. Build command: leave it **empty**. Build output directory: **`public`**.
3. Deploy. You get `yourrepo.pages.dev`. Every push to `main` now goes live in about a minute.

Use **Pages**, not a Worker. A Worker can't take a custom domain whose DNS is at another company (GoDaddy, Google, and so on). Summit built it as a Worker first and had to redo it.

### Step 7: Point your domain at it (you)

1. In Cloudflare Pages: your project > **Custom domains** > Set up a domain > `app.yourdomain.com`.
2. At whoever runs your DNS (GoDaddy, Google, Squarespace, ...), add a **CNAME** record:
   - Name: `app`
   - Value: `yourrepo.pages.dev`
3. Wait for Cloudflare to show **Active** (minutes to an hour).

### Step 8: Make the owner's account (you + Claude)

1. Supabase > **Authentication > Users > Add user > Create new user**:
   - Email: `<your 10-digit cell>@<LOGIN_DOMAIN>`, for example `3075551234@crew.yourco.com`
   - Password: your choice, 6+ characters
   - Tick **Auto confirm user**
2. Claude fills in and runs `supabase/first-owner.sql` with your name and cell. This makes you `management`.
3. Open `app.yourdomain.com` and sign in with your cell number and password.

### Step 9: Make it yours (Claude)

Give Claude your content and it updates `index.html`. Where things live:

| What | Where in index.html |
|---|---|
| Brand colors | CSS variables at the top (`--blue`, `--grey`, `--ink`) and the theme comment block |
| Fonts | Google Fonts link (Staatliches for headings, Barlow for text) |
| Logo | `.logo{background:url(data:image/webp;base64,...)}`. Replace it with your logo as base64. Also replace the PNG icons in `public/` (180, 192, 512 and 32 px) and the name in `manifest.webmanifest`. |
| Company name | `<title>`, the apple-mobile-web-app-title meta, headings, "Summit" throughout (search for it) |
| Core values | `#t-home` |
| Residential / Commercial | `#t-res`, `#t-com` (the mounting heights section is `#r-ht`) |
| Code sections | the `CODE` array (title, article, text). Diagrams are in `FIG`/`FIGX`, keyed by the same title. |
| Local rules | `#t-local`. Claude should research your city's building department and electrical rules. Wrap office-only sections in `data-roles="office estimator management"`. |
| Handbook | `#t-hb` (searchable) |
| Job duties | `#t-appr` (Apprentice), `#t-jman` (Journeyman). Items use a permanent check mark, not tick boxes. |
| Truck policy, Safety | `#t-truck`, `#t-safe` |
| Office SOP | `#t-sop` (loads the encrypted file, see Step 11) |
| "Ask the owner" wording | search for "RJ" and replace it with your name |
| Software names | search for "Jobber" |
| Sample people on the preview Invite list | `PEOPLE` array (preview only) |

**Who sees what.** Every tab is a `<section class="tab" data-roles="...">`. A section inside a tab can have its own `data-roles` to hide just that part. The tab bar order is the `TABS` array. Pages that open from inside the SOPs tab are listed in `SUBS`. Apprentice and Journeyman open from the Job duties card (`CHILD`).

**Codes.** The code text is written from the **2023 NEC** and says so. If your city enforces a different edition, update the line in the Code, Residential and Commercial tab headers and the `EDITIONS` setting in `ask-code`.

**Previewing.** Claude can open `index.html` anywhere other than your domain (for example as a Claude artifact). It then runs in **preview mode**: no sign-in, with role buttons so you can check each view. The live database is only used on `*.pages.dev` and your domain (the `LIVE` line).

### Step 10: Add the crew (you, in the app)

Sign in, then open **Invite list** and add each person:
- name
- cell
- role
- starting password

There's no forced password change. Text each person the link and their password. On iPhone: open in **Safari > Share > Add to Home Screen**. On Android: open in **Chrome > menu > Add to Home screen**.

To fire someone, remove them from the list. They're signed out the next time the app opens.

### Step 11: Office-only documents (optional, Claude)

For an SOP that only some roles should read (Summit's invoice follow-up SOP is office and management only):

1. Write the SOP as a standalone HTML page, for example `invoice-sop.html`. Keep this file **out of the repo**.
2. Run `python3 tools/encrypt_doc.py invoice-sop.html public/invoice-sop.enc`. It prints a key.
3. Save the key in Supabase:
   `insert into doc_keys (slug, roles, key_b64) values ('invoice-sop', array['office','management'], '<key>');`
4. Commit only `invoice-sop.enc`.

The app fetches the key (row-level security only hands it to those roles) and unlocks the file on the phone. For more documents, use a new slug and file, and copy the `invoice-sop` loader code in `index.html`.

If a plain version ever got pushed by mistake, delete it and also delete old deployments in Cloudflare Pages (project > Deployments). Old builds stay reachable otherwise.

### Step 12: Making changes later

Tell Claude what to change. It edits `index.html`, previews it, and pushes to `main`, and the change is live in about a minute. Nothing needs re-installing on phones: they get the new version the next time they open the app with signal, and that's the version they see offline after that. If you add a new file the app needs offline (a font, an image file, a script), add it to the CORE list in `public/sw.js` and change `crew-v1` to `crew-v2`. A good habit is to keep one Claude Project for the app and just keep a running "things to add" list in it.

---

### Step 13: The 20 (optional)

The 20 is a weekly or biweekly 20-minute 1-on-1 with each employee. After each one, the owner tells Claude whose it was, Claude pulls the recording (Summit uses Pocket), fills in the recap and posts it to that person's 20 tab.

- The employee sees: last time's goals (hit / partial / miss), wins, focus, numbers, their 3 goals, coaching, and the Golden 10. Meetings that weren't a full 20 can be posted as short meeting notes (`recap.kind = 'note'`: a title, a few highlights, next steps).
- Leader notes (corrections, anything said in confidence, anything about a manager who can read the recaps) go in `twenty_leader_notes`, visible only to the leader who ran the 20.
- Turn on `sees_field_20s` only for the people who should read every field employee's recaps (the owner, a field manager).
- **Wrong-person guard:** every 20 must carry the employee's exact name and the last 4 of their cell. The database rejects it if either doesn't match. Claude also reads it back from that employee's login before telling the owner it's posted.

## Part 5: Everything that broke the first time (so it doesn't again)

| Problem | Cause | Fix |
|---|---|---|
| Claude couldn't create the GitHub repo | Not allowed by the connector | Create the empty repo yourself |
| Pushes refused (403) | Claude GitHub App not installed on the repo | Install it on that repo |
| Custom domain wouldn't attach | Deployed as a Worker | Use Cloudflare **Pages**, output dir `public` |
| "Couldn't reach the server" at sign-in | No table grants for `authenticated` | `grant select ... to authenticated` (in schema.sql) |
| "Management only" when adding someone | No grants for `service_role` | Grant select/insert/update/delete to `service_role` |
| Birthday passwords rejected | Leaked password protection | Turn it off; the minimum length is 6 |
| Home-screen icon was a plain letter | No icons | `apple-touch-icon.png` (180), `icon-192`, `icon-512`, `favicon-32`, plus the manifest |
| Ask answers cut off on the last line | `max_tokens` too low | 2000, plus a "≤120 words" instruction |
| Search highlight garbled text | Replacing one word at a time broke the `<mark>` tags | Highlight with one combined pattern |
| Search missed content after signing in again | Index skipped anything inside a hidden tab | Only skip role-hidden sections (`.rs.hide`) |
| Search results stuck around | Not cleared on tab change | `show()` clears the global, Code and Handbook searches |
| Office SOP was readable by anyone | Plain HTML file in `public/` | Encrypt it (Step 11) and delete old deployments |
| Diagram wires filled in black | SVG paths default to fill | `fill:none` on wire paths |
| Blank screen offline for someone already signed in | The sign-in library keeps retrying with no signal | 4-second limit, then open with the saved profile |
| Removed person could get back in through the offline copy | Any sign-in error opened the saved copy | Only a lost connection opens the saved copy; a rejected login erases it |
| Phones kept showing an old version | Home-screen apps don't reload when switched back to | Check the live page's fingerprint on every reopen and reload if it changed |
| Header covered a quarter of a phone screen | Logo, search and tab row all pinned | Bottom tab bar; logo row scrolls away; only the search bar stays pinned |
| Fonts and sign-in missing offline | Loaded from Google and a CDN | Host them in `public/fonts` and `public/vendor` |

**Decisions Summit made you might want too:**
- Romex is always sized from the **60°C** column and THHN in pipe from **75°C**, with no toggle.
- THHN is the default in conduit fill, with an option for others; copper is the default, with aluminum as an option.
- The conduit fill result pops up a note about current-carrying conductors and derating.
- Nothing is pinned to the top of the Code tab: everything is tap-to-open and searchable.
- Job duties and truck policy use permanent check marks, not tick boxes.
- Safety is separate from SOPs and visible to office.
- Estimator sees everything except office SOPs.
- Passwords are assigned by management and stay the same: no forced change, no texts, no Twilio needed.

---

## Part 6: Keeping two shops' apps in sync

Summit and your shop can keep improving each other's apps.

- **CHANGELOG.md** in the kit lists every change, newest first: the date, what changed in plain words, and the files touched. Summit's Claude adds an entry and rebuilds the kit every time it changes the app.
- **Your Claude should keep your own CHANGELOG.md the same way:** one entry per change, same format, in your repo. Ask it to do that from day one.
- **To compare:** swap zips (or just the CHANGELOG.md files). Each owner gives their Claude the other shop's zip. Claude reads the other change log, finds what's new, and asks whether you want it too. Then it brings it over, rebranded to your company. Company-specific content (core values, handbook, local rules, crew names) is never copied across, only features and fixes.

## Part 7: How the app is built (for Claude)

- **One static file:** `public/index.html` holds the HTML, CSS and JS with no build step. It loads Supabase JS v2 (UMD from jsdelivr) and Google Fonts.
- **Sign in:**
  - Phone → `<10 digits>@LOGIN_DOMAIN` → `signInWithPassword`.
  - The session persists, with auto-refresh.
  - `loadMe()` reads the user's own `profiles` row. No row means "not on the list".
  - `checkAccess()` re-checks when the app comes back into view, at most every 5 s, and signs out anyone removed.
- **Roles:**
  - `enter()` shows the tabs whose `data-roles` include the role, and hides inner `[data-roles]` blocks.
  - `realRole === 'management'` shows the `#viewAs` switcher.
  - Server-side protection is row-level security plus the management check inside `admin-users`. The `data-roles` hiding is for tidiness only, so anything truly private must be encrypted (Step 11).
- **Invite list:** calls `functions/v1/admin-users` with actions `create`, `reset`, `role`, `remove`.
- **Ask box:**
  - `buildCtx()` joins the app's own text (Code sections, Residential, Commercial, Local) to about 40k characters.
  - It posts `{question, context}` to `functions/v1/ask-code`.
  - `showAnswer()` reads the `Source:` and `Sections:` lines: a blue tag for app answers, yellow for general knowledge, plus chips that open the matching code cards.
- **Diagrams:**
  - Each diagram is an inline SVG in `FIG`/`FIGX`, keyed by its Code section title.
  - Helpers are in `window.__FH`: `hd`/`vd` for dimension lines, `svg` for the wrapper (viewBox 400 wide), `rec` for a receptacle.
  - Styles are the `.cfsvg .xxx` classes.
  - `figHTML(title)` puts a diagram in a card. Residential diagrams are inserted at load into `#r-space`, `#r-smoke`, `#r-attic`, `#r-ht`.
- **Offline:** `sw.js` is registered only when LIVE. The page itself is network-first, so every open with signal saves the newest copy. Fonts, icons and the library are cache-first. Supabase calls and `.enc` files are never cached. After a good sign-in, `loadMe()` saves the profile in localStorage (`crew.me`). With no signal, or if Supabase doesn't answer in 4 s, it opens with that saved profile and re-checks when signal returns (the `online` event). Signing out or being removed clears it.
- **Phone layout:** at 760 px and below, `#tabs` is hidden and `#bnav` (bottom bar) plus `#more` (the full section grid) take over. `PRI` sets which 4 tabs get the bottom bar for each role. The header is sticky with a negative top (`--hdTop`, set by `pinSearch()`), so only the search bar stays pinned.
- **Auto-refresh:** `verCheck()` runs on reopen (visibilitychange, pageshow, focus, online). It compares the live page's ETag to the one it loaded with, plus `version.txt` against `BUILD`, and reloads when either changed and no one is typing.
- **The 20:** `load20s()` reads `twenties` and `twenty_leader_notes` (row-level security decides what comes back) and caches them for offline use. `t20Render()` shows the current goals card and the past list, with a person picker for leaders.
- **LIVE flag:** `LIVE` is true only on `*.pages.dev` and your domain. Anywhere else (a preview), there's no database, role buttons appear on the sign-in screen, and the Ask box shows a note instead.

---

## Part 8: Test before handing it to the crew

- [ ] Sign in as yourself; you see every tab and the view-as switcher
- [ ] Add a test field user; sign in on another phone; field sees no Invite list, no office SOP, no office-only Local sections
- [ ] Switch view-as to office and estimator and check what shows
- [ ] Ask a code question in the app's content (blue tag) and one outside it (yellow tag)
- [ ] Global search finds a word from the handbook; tapping a tab clears it
- [ ] Office SOP opens for office/management and not for field
- [ ] Remove the test user; their phone gets signed out on reopen
- [ ] Add to Home Screen shows your logo
- [ ] On a phone: the bottom bar shows, the search bar stays pinned while scrolling, a phone number on Local dials when tapped
- [ ] Push a small change, then reopen the app on a phone: it reloads to the new version by itself
- [ ] Post a test 20 with the wrong name: the database refuses it
- [ ] Open the app with signal, then turn on airplane mode and open it again: it opens, the yellow bar shows, calculators and code work
- [ ] Have a few field guys use it for a week, then take their "can you add..." list to Claude
