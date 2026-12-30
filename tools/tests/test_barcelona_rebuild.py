"""Small checks that don't download the geographic sources."""
import json
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
build = runpy.run_path(str(ROOT/'cities/barcelona/tools/rebuild.py'))


class Rebuild(unittest.TestCase):
    def test_graph(self):
        plan = build['order']('core')
        self.assertEqual(len(plan), len(build['STEPS']))
        for name in plan:
            for dep in build['STEPS'][name].needs.split():
                self.assertLess(plan.index(dep), plan.index(name))
        self.assertLess(plan.index('uses'), plan.index('before'))
        self.assertLess(plan.index('before'), plan.index('rondas'))
        self.assertNotIn('rondas', build['order']('map'))

    def test_missing_sources(self):
        with tempfile.TemporaryDirectory() as d:
            raw = Path(d)
            plan = build['order']('plan')
            self.assertIn('bcn/segment.json', build['missing'](raw, plan))
            (raw/'bcn').mkdir()
            for f in build['inputs'](plan):
                (raw/f).write_text('{}')
            self.assertFalse(build['missing'](raw, plan))
            build['stage'](raw/'out', raw, plan)
            self.assertTrue((raw/'out/raw/bcn/segment.json').is_file())
            with self.assertRaises(FileExistsError):
                build['stage'](raw/'out', raw, plan)

    def test_snapshot(self):
        with tempfile.TemporaryDirectory() as d:
            world = Path(d)
            city = world/'city.json'
            city.write_text(json.dumps({'tiles': [[-1, 0]]}))
            check = build['check_tiles']
            with self.assertRaises(ValueError):
                check(world, city)
            tile = world/'-1_0.json'
            tile.write_text('{"-1_0": {}}')
            self.assertEqual(check(world, city, True), 1)
            tile.write_text('{"-1_0": {"road": {"edges": []}}}')
            with self.assertRaises(ValueError):
                check(world, city, True)
            tile.rename(world/'0_0.json')
            with self.assertRaises(ValueError):
                check(world, city)

    def test_failed_worker(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)
            (path/'plan.json').write_text('{"tiles":[[-1,0]]}')
            script = path/'build_all.sh'
            script.write_bytes((ROOT/'tools/world/build_all.sh').read_bytes())
            (path/'build_world.py').write_text('raise SystemExit(1)')
            command = ['bash', str(script), sys.executable, d, str(path/'squares')]
            self.assertNotEqual(subprocess.run(command, capture_output=True).returncode, 0)
            self.assertIn('failed -1 0', (path/'squares/log/failed.txt').read_text())
