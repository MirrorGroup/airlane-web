# -*- coding: utf-8 -*-
# Generate the TG lifetime-membership code batch:
#   1 shared group code (max_uses capped) + N single-use codes.
# Usage: python gen_gift_codes.py            -> inserts into gift_codes
#        python gen_gift_codes.py --print    -> just print, no insert
import json, secrets, string, sys, urllib.request

BATCH = "tg-2027-01"
SHARED_CODE = "TG-LIFE-2026"
SHARED_MAX_USES = 300          # group size headroom; revoke to kill
SINGLE_USE_COUNT = 100         # per-member one-shot codes
PLAN_UNTIL = "2099-12-31T00:00:00+00:00"

ALPH = "".join(c for c in string.ascii_uppercase + string.digits
               if c not in "01IO")          # no ambiguous chars

def code() -> str:
    return "TG26-" + "-".join(
        "".join(secrets.choice(ALPH) for _ in range(4)) for _ in range(3)
    )

rows = [{
    "code": SHARED_CODE, "batch": BATCH, "max_uses": SHARED_MAX_USES,
    "plan": "pro", "plan_until": PLAN_UNTIL,
    "note": "Telegram group shared code",
}]
seen = set()
for _ in range(SINGLE_USE_COUNT):
    c = code()
    while c in seen:
        c = code()
    seen.add(c)
    rows.append({
        "code": c, "batch": BATCH, "max_uses": 1,
        "plan": "pro", "plan_until": PLAN_UNTIL, "note": "single-use",
    })

if "--print" in sys.argv:
    for r in rows:
        print(r["code"], r["max_uses"])
    sys.exit(0)

env = {k: v.strip('"').strip("'") for k, v in
       (l.strip().split('=', 1) for l in open('.env', encoding='utf-8')
        if '=' in l and not l.startswith('#'))}
r = urllib.request.Request(
    env['SUPABASE_URL'].rstrip('/') + '/rest/v1/gift_codes',
    data=json.dumps(rows).encode(),
    headers={
        'apikey': env['SUPABASE_SERVICE_ROLE_KEY'],
        'Authorization': 'Bearer ' + env['SUPABASE_SERVICE_ROLE_KEY'],
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal,resolution=ignore-duplicates',
    })
urllib.request.urlopen(r)
print(f"inserted {len(rows)} codes (batch {BATCH})")
