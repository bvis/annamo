import unittest
import numpy as np
from city_survey import setback, exposed, frame


class CitySurvey(unittest.TestCase):
    def setUp(self):
        self.u=[100,3,1,0,50,0,[[0,0,0,200,200,0,0,-200]],
                [0,0,200,0,0,0,0,200,0,0,-200,0,0,0,0,-200,0,0]]
        self.origin=np.array([frame.e0,frame.n0])-100
        self.grid=np.ones((2,200,200))*5
        self.grid[0]=15
        self.grid[0,90:96,104:112]=18

    def test_isolated_walls_only(self):
        self.assertTrue(exposed(self.u))
        self.u[7][4]=40
        self.assertFalse(exposed(self.u))
        self.u[7]=self.u[7][:-4]
        self.u[7][4]=0
        self.assertFalse(exposed(self.u))

    def test_setback_uses_height_and_footprint(self):
        r=setback(self.u,np.zeros(2),self.origin,self.grid)
        self.assertEqual(r[0],30)
        self.assertEqual(len(r),9)
        self.assertTrue(all(10<x<190 for x in r[1:]))

    def test_ignore_scattered_or_bad_ground(self):
        self.grid[1]=12
        self.assertIsNone(setback(self.u,np.zeros(2),self.origin,self.grid))
        self.grid[1]=5
        self.grid[0,90:96:2,104:112]=15
        self.assertIsNone(setback(self.u,np.zeros(2),self.origin,self.grid))


if __name__=='__main__': unittest.main()
