"""Regression checks for map footprints crossing 400 m tile borders."""
import unittest

import numpy as np

from paper_buildings import BUILDING, building_spills, paint_spills


class PaperBuildingsTest(unittest.TestCase):
    def test_only_overflow_paints_beyond_the_home_tile(self):
        image = np.full((250, 500, 3), 250, np.uint8)
        tile = {'units': [
            [0] * 6 + [[[3920, 1000, 160, 0, 0, 160, -160, 0]]],
            [0] * 6 + [[[3200, 1000, 160, 0, 0, 160, -160, 0]]],
        ]}
        spills = list(building_spills('0_0', tile))
        self.assertEqual(len(spills), 1)
        paint_spills(image, [0, 0, 800, 400], spills)

        np.testing.assert_array_equal(image[67, 254], BUILDING)
        np.testing.assert_array_equal(image[67, 247], (250, 250, 250))
        np.testing.assert_array_equal(image[67, 260], (250, 250, 250))

    def test_existing_expressway_highlight_stays_visible(self):
        image = np.full((250, 500, 3), 250, np.uint8)
        highway = (92, 193, 241)
        image[67, 254] = highway
        ring = np.array([[392, 100], [408, 100], [408, 116], [392, 116]])
        paint_spills(image, [0, 0, 800, 400], [(np.array([0, 0]), ring)])

        np.testing.assert_array_equal(image[67, 254], highway)
        np.testing.assert_array_equal(image[67, 253], BUILDING)


if __name__ == '__main__':
    unittest.main()
