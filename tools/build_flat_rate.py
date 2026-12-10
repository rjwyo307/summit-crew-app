"""Build public/flat-rate.json (the Flat rate tab's price list) from the Jobber import CSV.

Usage: python3 tools/build_flat_rate.py summit-pricebook-jobber-import.csv [version]

CSV columns: Name ("Category - Item"), Description, Unit Price (Unit Cost is ignored: part costs never go
in this public file). Optional columns: Tier (e.g. "Tier 1"), Tags (extra search words). A name ending in
" - Tier N" (e.g. "GFCI - GFCI Outlet - Tier 2") is read as that item's tier (Bronze, Silver and Gold too).
Rows with the same Name and different Tier become one item with a tier picker.
The Service Call row sets rules.diagnostic (charged on every visit, not credited); an
After-Hours Service Call row sets rules.afterHours. A Minimum Repair Visit row is ignored.
"""
import csv, json, re, sys, datetime, pathlib

src = sys.argv[1]
version = sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat()
rules = {"diagnostic": 99}
items, by_key = [], {}
for r in csv.DictReader(open(src, newline='', encoding='utf-8-sig')):
    name = r['Name'].strip()
    cat, _, item = name.partition(' - ')
    if not item:
        cat, item = 'Other', name
    price = float(r['Unit Price'])
    price = int(price) if price == int(price) else price
    low = item.lower()
    if low.startswith('service call'):
        rules['diagnostic'] = price; continue
    if low.startswith('after-hours') and 'service call' in low:
        rules['afterHours'] = price; continue
    if low.startswith('minimum repair visit'):
        continue  # dropped 2026-12-08: no minimum, the $99 service call is charged on every visit
    tier = (r.get('Tier') or '').strip()
    m = re.match(r'^(.*?)\s+-\s+(Tier\s*\d+|Bronze|Silver|Gold)$', item)
    if m and not tier:
        item, tier = m.group(1), m.group(2)
    key = cat + '|' + item
    if key not in by_key:
        slug = re.sub(r'[^a-z0-9]+', '-', key.lower()).strip('-')[:60]
        it = {"id": slug, "cat": cat, "name": item, "desc": r['Description'].strip()}
        if r.get('Tags'):
            it['tags'] = r['Tags'].strip()
        by_key[key] = it; items.append(it)
    it = by_key[key]
    if tier:
        it.setdefault('tiers', []).append({"tier": tier, "price": price, "desc": r['Description'].strip()})
        it['price'] = min(t['price'] for t in it['tiers'])
    else:
        it['price'] = price
for it in items:  # tiered items: "Tier 1 (straight swap): ..." -> short labels on the item, no repeated "Tier 1" in each tier
    ts = it.get('tiers') or []
    ms = [re.match(r'^Tier\s*\d+\s*\(([^)]+)\):\s*(.*)$', t['desc'], re.S) for t in ts]
    if ts and all(ms):
        for t, m in zip(ts, ms):
            t['desc'] = m.group(1)[0].upper() + m.group(1)[1:] + ': ' + m.group(2)
        it['desc'] = 'Pick a tier: ' + ', '.join(m.group(1) for m in ms) + '.'
cats = list(dict.fromkeys(i['cat'] for i in items))
# Discounts shown on the ticket (one per ticket, taken off the whole ticket). Change pct here and rebuild.
discounts = [
    {"id": "senior", "name": "Senior citizen", "pct": 10},
    {"id": "veteran", "name": "Veteran", "pct": 10},
    {"id": "responder", "name": "First responder", "pct": 10},
]
out = {"version": version, "rules": rules, "discounts": discounts, "cats": cats, "items": items}
dst = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'flat-rate.json'
dst.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
print(f'{len(items)} items, {len(cats)} categories, rules {rules} -> {dst}')
