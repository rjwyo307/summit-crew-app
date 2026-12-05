"""Encrypt an office-only page (for example an SOP) so only certain roles can open it.

Usage:  python3 encrypt_doc.py invoice-sop.html public/invoice-sop.enc
Prints a base64 key. Save it in Supabase with:
  insert into public.doc_keys (slug, roles, key_b64)
  values ('invoice-sop', array['office','management'], '<PRINTED KEY>');
Never commit the plain .html file or the key to GitHub. Only the .enc file goes in public/.
The app reads the key from doc_keys (row-level security only gives it to the listed roles)
and decrypts the file in the browser. File format: 12-byte IV followed by AES-GCM ciphertext.
"""
import base64, os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

src, dst = sys.argv[1], sys.argv[2]
key = AESGCM.generate_key(bit_length=256)
iv = os.urandom(12)
data = open(src, "rb").read()
open(dst, "wb").write(iv + AESGCM(key).encrypt(iv, data, None))
print(base64.b64encode(key).decode())
