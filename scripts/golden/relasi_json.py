"""Golden: tabel hubungan di lapangan (scripts/save/relasi_fms.py) untuk tests/saveFms.test.ts."""
import os
import runpy

runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'save', 'relasi_fms.py'), run_name='__main__')
