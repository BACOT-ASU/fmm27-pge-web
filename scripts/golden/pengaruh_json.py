"""Golden: pengaruh ke tim (scripts/save/pengaruh_fms.py) untuk tests/saveFms.test.ts."""
import os
import runpy
import sys

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "save")
sys.path.insert(0, HERE)
runpy.run_path(os.path.join(HERE, "pengaruh_fms.py"), run_name="__main__")
