"""Build crew-app-starter-kit.zip from the live app, with Summit's keys and domains swapped for placeholders.

Run after every app change that should go to Josh:
    python3 tools/make_kit.py            -> writes dist/crew-app-starter-kit.zip
The kit's own files (guide, change log, database setup, server functions, tools) live in kit-src/.
Summit-only files (the encrypted invoice SOP, the version stamp) are left out.
The build stops if any Summit key, project id or domain is still in the kit.
"""
import os, re, shutil, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, KIT_SRC = os.path.join(ROOT, 'public'), os.path.join(ROOT, 'kit-src')
OUT_DIR = os.path.join(ROOT, 'dist')
NAME = 'crew-app-starter-kit'
STAGE = os.path.join(OUT_DIR, NAME)
SKIP = {'invoice-sop.enc', 'invoice-sop.html', 'off-02.enc', 'off-04.enc', 'off-05.enc', 'off-06.enc', 'off-20.enc', 'off-21.enc', 'off-18.enc', 'handbook.enc', 'pricebook.enc','crw-01.enc','crw-02.enc','crw-03.enc','crw-05.enc','crw-08.enc','crw-11.enc','crw-12.enc','crw-04.enc', 'summit-logo.png'}
FORBIDDEN = re.compile(r'pnniomxkwbihakwatlmw|seswyo|eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBubmlv')

shutil.rmtree(STAGE, ignore_errors=True)
os.makedirs(STAGE)

# 1. the app, with placeholders
def ignore(d, names): return [n for n in names if n in SKIP]
shutil.copytree(SRC, os.path.join(STAGE, 'public'), ignore=ignore)
p = os.path.join(STAGE, 'public', 'index.html')
s = open(p, encoding='utf-8').read()
s, n1 = re.subn(r"'https://[a-z0-9]+\.supabase\.co','[^']+'", "'__SUPABASE_URL__','__SUPABASE_ANON_KEY__'", s, count=1)
s = s.replace("|seswyo\\.com)$/", "|__YOUR_DOMAIN_REGEX__)$/")
s = s.replace("@crew.seswyo.com", "@__LOGIN_DOMAIN__").replace("app.seswyo.com", "__APP_HOST__")
s = re.sub(r"const BUILD='[^']*'", "const BUILD='kit'", s)
assert n1 == 1, 'Supabase URL/key line not found in index.html'
open(os.path.join(STAGE, 'public', 'version.txt'), 'w').write('kit\n')
open(p, 'w', encoding='utf-8').write(s)

# 2. the kit's own files
for item in os.listdir(KIT_SRC):
    a, b = os.path.join(KIT_SRC, item), os.path.join(STAGE, item)
    (shutil.copytree if os.path.isdir(a) else shutil.copy2)(a, b)
shutil.copy2(os.path.join(ROOT, 'wrangler.jsonc'), STAGE)

# 3. nothing of Summit's private setup may leak
bad = []
for dp, _, fs in os.walk(STAGE):
    for f in fs:
        fp = os.path.join(dp, f)
        try: t = open(fp, encoding='utf-8').read()
        except UnicodeDecodeError: continue
        if FORBIDDEN.search(t): bad.append(os.path.relpath(fp, STAGE))
if bad:
    sys.exit('STOP: Summit keys or domains found in: ' + ', '.join(bad))

# 4. zip
zp = os.path.join(OUT_DIR, NAME + '.zip')
if os.path.exists(zp): os.remove(zp)
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for dp, _, fs in os.walk(STAGE):
        for f in sorted(fs):
            fp = os.path.join(dp, f)
            z.write(fp, os.path.relpath(fp, OUT_DIR))
print('Built', zp, f'({os.path.getsize(zp)//1024} KB)')
