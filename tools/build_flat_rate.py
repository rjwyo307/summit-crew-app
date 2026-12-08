"""Build public/flat-rate.json (the Flat rate tab's price list) from the Jobber import CSV.

Usage: python3 tools/build_flat_rate.py summit-pricebook-jobber-import.csv [version]

CSV columns: Name ("Category - Item"), Description, Unit Price (Unit Cost is ignored: part costs never go
in this public file). Optional columns: Tier (e.g. "Tier 1"), Tags (extra search words).
Rows with the same Name and different Tier become one item with a tier picker.
The Service Call row sets rules.diagnostic (charged on every visit, not credited). A Minimum Repair Visit row is ignored.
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
    if low.startswith('minimum repair visit'):
        continue  # dropped 2026-12-08: no minimum, the $99 service call is charged on every visit
    tier = (r.get('Tier') or '').strip()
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
cats = list(dict.fromkeys(i['cat'] for i in items))
out = {"version": version, "rules": rules, "cats": cats, "items": items}
dst = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'flat-rate.json'
dst.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
print(f'{len(items)} items, {len(cats)} categories, rules {rules} -> {dst}')
