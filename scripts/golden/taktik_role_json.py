"""Golden role taktik: sha256 save sesudah scripts/save/taktik_fms.py set_roles. Argumen: save, nama taktik, klub|timnas, 11 nomor role."""
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'save'))
from taktik_fms import set_roles  # noqa: E402

d = Path(sys.argv[1]).read_bytes()
out = set_roles(d, sys.argv[2].encode(), ('klub', 'timnas').index(sys.argv[3]), dict(enumerate(map(int, sys.argv[4].split()))))
print(json.dumps(hashlib.sha256(out).hexdigest()))
