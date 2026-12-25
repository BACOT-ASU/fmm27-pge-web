"""Golden trait staf: keluaran scripts/save/trait_staf_fms.py --json."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'save'))
from trait_staf_fms import main  # noqa: E402

main([sys.argv[1], '--json'])
