# Change log

Newest first. One entry per change: date, what changed, files touched.
Keep your own copy of this in your app's repo in the same format, so the two shops can compare and borrow from each other.

## 2026-12-10
- **Local tab (Summit content).** Link to the City of Gillette Line Extension Policy and capital contribution fee examples. Kit users replace the Local tab with their own area.

## 2026-12-09
- **Job # search finds status.** Typing a status (unscheduled, late, today, upcoming, active) in the Job # search lists those jobs. Files: public/index.html (`jobRender`).
- **Standard heights (Summit content).** Summit's heights table and its diagram are content, not code: kit users set their own in `HT` and the heights figure.

## 2026-12-08
- **Receptacle face drawings.** The NEMA cards and the lookup now show a face drawing for 1-15, 5-15, 5-20, 6-15, 6-20, 14-30 and 14-50 (`FACE` in public/index.html). Other configurations show text only until their faces are drawn and checked.
- **Plugs & receptacles lookup (Calcs tab).** New "Look up" group with a NEMA lookup: type any NEMA number (L6-20, 14-50R, L21-30P, TT-30) to get volts, amps, wires, ground or not, usual copper wire size and what it's used for. Below it, cards for 23 common straight-blade and twist-lock configurations, filterable by voltage and blade type. Also in the whole-app search. Files: public/index.html (`#c-nema`).
- **Beta login by number.** The phone field brings up a number pad, so the beta login also works with the number 000-000-0000 (typing "beta" still works). Files: public/index.html (`toEmail`).

## 2026-12-07
- **Ask questions are saved to the Code tab.** Every question asked with Ask (and its answer) is saved and shows under a new **Crew questions** category in the Code tab, newest first, searchable from the Code search and the whole-app search. Repeat questions aren't saved twice. Marked "not reviewed"; the owner can remove any of them. The demo login can read them but its questions aren't saved. Needs table `code_asks` (see Summit's migration `code_asks`). Files: public/index.html (`ASKS`, `loadAsks`, `saveAsk`, `askBody`).
- **Floating Top button.** Once you scroll more than a screen and a bit down any page (the handbook especially), a round Top button floats above the bottom bar. Files: public/index.html (`#ftop`).
- **Price book open to estimators.** The tab shows for the owner and the estimator role; other management logins still can't see it. `doc_keys.owner_only` now means "no management login but the owner"; other roles listed in `roles` can still read the key (see Summit's migration `pricebook_estimator`). Files: public/index.html.
- **Price book content swapped (Summit content only).** The owner's Price book tab now shows the flat-rate prices and tiers instead of the 2024 spreadsheet. Same key, view only. No code change beyond the tab's subtitle. Files: public/pricebook.enc, public/index.html.
- **Price book tab (owner only).** The flat-rate price book as an encrypted page (slug `pricebook`), with categories, prices, member prices, hours and a search box. `doc_keys` gained an `owner_only` column so a page can be limited to the owner. Files: public/index.html; migration `doc_keys_owner_only`.
- **Dwelling service calc shows the ground.** Under each phase size: the equipment grounding conductor from Table 250.122 for that breaker size. The note below gives the GEC from Table 250.66. Files: public/index.html (`SVCG`).
- **Top button.** Every page ends with a Top button that scrolls back to the top. Files: public/index.html.
- **Activity screen (owner only).** Logs each time someone opens the app (at most once per 15 minutes per person, kept 90 days) and shows the owner each person's last open, opens in the last 7 and 30 days, phone or computer, and a recent feed. Only a profile with `is_owner = true` can see the tab or read the data; other management logins can't. Needs: `profiles.is_owner`, table `app_opens`, functions `log_open`, `activity_people`, `activity_recent`, `i_am_owner` (see Summit's migration `owner_activity_log`). Files: public/index.html (`logOpen`, `loadActivity`).
- **Handbook tab is now the full handbook.** The placeholder list is replaced by the real employee handbook as an encrypted page (slug `handbook`, every role), with core values, a contents list, its own search box, and whole-app search. The kit keeps the tab; drop in your own handbook page with `tools/encrypt_doc.py`. `loadX` now loads encrypted pages for any role that can see the tab. Files: public/index.html.
- **Demo login (`demo` role).** A shareable account that sees the management view without anything private: no Invite list, no phone numbers, and the 20 tab lists employee names only (from a `staff_names()` function), never the 20s. Sign in with the word `beta` in place of a cell number. To set one up: allow `demo` in the profiles role check, create the user and profile, add `demo` to the doc_keys roles you want it to open, and create `staff_names()` (see Summit's migration `beta_demo_account`). Files: public/index.html (`R`, `DEMO`, `toEmail`, `load20s`, `t20Render`).
- **Job # tab.** Next to Home on the bottom bar, for every role. Every open Jobber job (archived ones drop off), newest first, with a search box (job #, client, address, title); tap a number to copy it. Office and management also get an Open in Jobber link. Saved on the phone for offline use. Data lives in a new `jobs` table (read-only to the app); a scheduled Claude task pulls new and changed jobs from Jobber through the Jobber connector. Files: public/index.html (`loadJobs`, `jobRender`), supabase/schema.sql.

## 2026-12-05
- **Three more encrypted office SOPs.** Daily office routine, Intake calls, and Quote fee invoices, each its own card under SOPs for office and management only. Same encryption as the invoice SOP: one `.enc` file and one `doc_keys` row per SOP (`off-02`, `off-04`, `off-05`). Links inside a page jump to another SOP tab (`href="#go:t-off2"`), and the whole-app search finds text inside them. Your kit has the tabs but not Summit's `.enc` files: encrypt your own pages with `tools/encrypt_doc.py`, or delete the three entries from `TABS`, `SUBS` and `XSOP`. Files: public/index.html (`XSOP`, `loadX`, `indexX`).
- **Fourth encrypted office SOP slot (`t-off6`, slug `off-06`).** Same pattern as the other three. Files: public/index.html.
- **Office SOP updates (Summit content only).** Answered open questions in OFF-02, OFF-04 and OFF-05; re-encrypted with the same keys. No code change.
- **Search inside SOP pages fixed.** Search now indexes the encrypted SOP pages once they load (it was only checking top-row tabs). Files: public/index.html.
- **Auto-refresh on reopen.** Every time the app comes back on screen with signal, it compares the live page's fingerprint (ETag) and `version.txt` and reloads if anything changed. A **Refresh app** button is in More. Files: public/index.html (`verCheck`, `pageTag`), public/_headers, public/sw.js.
- **Removed people stay locked out.** Only a lost connection can open the saved offline copy. A rejected or deleted login erases the saved copy and shows sign-in. Files: public/index.html (`netErr`, `loadMe`).
- **The 20.** New tab (last in the list) with each employee's 1-on-1s: a current goals card, past 20s, and short "meeting notes" entries for meetings that weren't a full 20. Private leader notes are visible only to the leader who ran the 20. Field-crew recaps are visible only to people switched on with `sees_field_20s`. A database guard rejects a 20 whose name or cell last-4 doesn't match the employee. Files: public/index.html, supabase/schema.sql, supabase/first-owner.sql.
- **Phone layout.** Bottom tab bar plus a More sheet, a header that scrolls away with a pinned search bar, bigger table text with Yes/No tags, tap-to-call phone numbers, swipeable button rows, and nothing under 14 px. Files: public/index.html.
- **Works offline.** Service worker saves the app on the phone; the sign-in library and fonts are hosted with the app. Files: public/sw.js, public/vendor/, public/fonts/, public/_headers, public/index.html.
- **Diagrams.** 40 code diagrams plus Residential pictures (receptacle spacing, bath basin, smoke/CO floor plan, attic protection, mounting heights). Files: public/index.html (`FIG`/`FIGX`).

## Earlier (first build)
- Phone + password sign-in, roles (field, office, estimator, management), view-as switch, Invite list, code sections with the Ask box, calculators, bending, Residential, Commercial, Local, Handbook, SOPs (job duties, truck policy, encrypted office SOP), Safety, whole-app search.
