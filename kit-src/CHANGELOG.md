# Change log

Newest first. One entry per change: date, what changed, files touched.
Keep your own copy of this in your app's repo in the same format, so the two shops can compare and borrow from each other.

## 2026-12-05
- **Office SOPs: Scheduling quotes and Scheduling jobs.** Two new SOP pages for office and management, under SOPs: quote fees shown as big cards (free within 30 miles, $89 beyond it, real estate agents get a free ballpark or a $49 on-site quote, fees credited on the final invoice), phone scripts, the estimator's three quote windows, which jobs go to which schedule, and how to log every lead in the tracking sheet. Fee amounts, windows and names are Summit's: replace them with yours. Files: public/index.html (`#t-sq`, `#t-sj`, `.fee` cards, `SUBS`, `SOPD`).
- **Auto-refresh on reopen.** Every time the app comes back on screen with signal, it compares the live page's fingerprint (ETag) and `version.txt` and reloads if anything changed. A **Refresh app** button is in More. Files: public/index.html (`verCheck`, `pageTag`), public/_headers, public/sw.js.
- **Removed people stay locked out.** Only a lost connection can open the saved offline copy. A rejected or deleted login erases the saved copy and shows sign-in. Files: public/index.html (`netErr`, `loadMe`).
- **The 20.** New tab (last in the list) with each employee's 1-on-1s: a current goals card, past 20s, and short "meeting notes" entries for meetings that weren't a full 20. Private leader notes are visible only to the leader who ran the 20. Field-crew recaps are visible only to people switched on with `sees_field_20s`. A database guard rejects a 20 whose name or cell last-4 doesn't match the employee. Files: public/index.html, supabase/schema.sql, supabase/first-owner.sql.
- **Phone layout.** Bottom tab bar plus a More sheet, a header that scrolls away with a pinned search bar, bigger table text with Yes/No tags, tap-to-call phone numbers, swipeable button rows, and nothing under 14 px. Files: public/index.html.
- **Works offline.** Service worker saves the app on the phone; the sign-in library and fonts are hosted with the app. Files: public/sw.js, public/vendor/, public/fonts/, public/_headers, public/index.html.
- **Diagrams.** 40 code diagrams plus Residential pictures (receptacle spacing, bath basin, smoke/CO floor plan, attic protection, mounting heights). Files: public/index.html (`FIG`/`FIGX`).

## Earlier (first build)
- Phone + password sign-in, roles (field, office, estimator, management), view-as switch, Invite list, code sections with the Ask box, calculators, bending, Residential, Commercial, Local, Handbook, SOPs (job duties, truck policy, encrypted office SOP), Safety, whole-app search.
