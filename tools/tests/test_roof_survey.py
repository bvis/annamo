"""Run with python tools/tests/test_roof_survey.py."""
import copy
import unittest
import numpy as np
from roof_survey import extend, measurement, frame


class RoofSurvey(unittest.TestCase):
    def setUp(self):
        self.unit=[78,2,1234,0,100,0,[[0,0,0,100,100,0,0,-100]],[0,0,100,0,0,0]]
        self.origin=np.array([frame.e0,frame.n0])-100
        self.grid=np.ones((2,200,200))*10
        self.grid[0]=21.2

    def measure(self):
        return measurement(self.unit,np.zeros(2),self.origin,self.grid)

    def test_roof_relative_to_ground(self):
        self.assertEqual(self.measure(),112)
        self.grid[1]=7
        self.assertIsNone(self.measure())

    def test_reject_sparse_or_split_roof(self):
        self.grid[0,:,::2]=28
        self.assertIsNone(self.measure())
        self.grid[0,:,::2]=np.nan
        self.assertIsNone(self.measure())

    def test_close_hidden_edges(self):
        self.assertTrue(extend(self.unit,112))
        self.assertEqual(self.unit[:2],[112,3])
        chain=self.unit[7]
        self.assertEqual(chain[:6],[0,0,100,0,0,0])
        self.assertEqual(len(chain),27)
        for k in range(6,len(chain),7):
            self.assertEqual(chain[k],9999)
            self.assertEqual(chain[k+5:k+7],[78,3])

    def test_partial_wall_does_not_change_volume(self):
        self.unit[7][2]=50
        old=copy.deepcopy(self.unit)
        self.assertFalse(extend(self.unit,112))
        self.assertEqual(self.unit,old)


if __name__=='__main__':
    unittest.main()
