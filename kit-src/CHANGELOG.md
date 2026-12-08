# Change log

Newest first. One entry per change: date, what changed, files touched.
Keep your own copy of this in your app's repo in the same format, so the two shops can compare and borrow from each other.

## 2026-12-07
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
