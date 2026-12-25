"""Golden angka layar atribut: scripts/save/nilai_layar.py. Argumen: jumlah kasus. Keluaran: [[argumen..., hasil], ...]."""
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'save'))
from nilai_layar import BIT, shown  # noqa: E402

rnd = random.Random(7)
out = []
for _ in range(int(sys.argv[1])):
    c = [rnd.choice([*BIT, 'communication']), rnd.randint(-128, 127), rnd.randint(1, 200), rnd.randint(1, 200), rnd.randint(14, 42),
         rnd.randint(0, 60000), [rnd.choice([1, 1, 1, 14, 15, 19, 20]) for _ in range(15)], rnd.randint(0, 65535)]
    out.append([*c, shown(*c)])
print(json.dumps(out))
