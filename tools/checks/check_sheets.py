"""Is every sheet of the city's 1:1000 map there that a plan asks for?   python tools/checks/check_sheets.py PLAN MTM_DIR"""
import json,sys
from pathlib import Path

missing=[f'{i}_{j}' for i,j in json.loads(Path(sys.argv[1]).read_text())['mtm'] if not (Path(sys.argv[2])/f'{i}_{j}.json').is_file()]
if missing: sys.exit(f'Missing municipal sheets: {missing[:8]}')
