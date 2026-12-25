"""Golden formasi dasar: sha256 save sesudah scripts/save/taktik_fms.py set_base. Argumen: save, klub|timnas, formasi, letak susunan (berulang)."""
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'save'))
from taktik_fms import set_base, user_tactics  # noqa: E402

d = Path(sys.argv[1]).read_bytes()
out = []
for who, pos, lineup in zip(*[iter(sys.argv[2:])] * 3):
    side = ('klub', 'timnas').index(who)
    out.append(hashlib.sha256(set_base(d, user_tactics(d)[side], side, pos.split(), int(lineup))).hexdigest())
print(json.dumps(out))
