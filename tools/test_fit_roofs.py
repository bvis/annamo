"""Synthetic scans exercising both the quality gates and the packed game format."""
import unittest
from unittest.mock import patch
import numpy as np
from fit_roofs import estimate, measure


class RoofTest(unittest.TestCase):
    def setUp(self):
        self.r = np.array([[-6.,-4.],[6.,-4.],[6.,4.],[-6.,4.]])
        self.x,self.y = np.mgrid[-5.25:5.5:.5,-3.25:3.5:.5].reshape(2,-1)
        self.details = {}

    def fit(self,z):
        points = np.column_stack((self.x,self.y,100+z))
        return estimate(points,self.r,True,self.details)

    def test_flat_ignores_chimney(self):
        z = np.zeros_like(self.x)
        z[10:20] = 2
        self.assertEqual(self.fit(z)[0],'flat')

    def test_hip(self):
        z = .35*np.minimum(6-abs(self.x),4-abs(self.y))
        self.assertEqual(self.fit(z)[2],[0,350])
        self.assertAlmostEqual(self.details['peak'],101.4,places=2)

    def test_single(self):
        self.assertEqual(self.fit(-self.y*.17)[2],[1,170,-900])
        self.assertAlmostEqual(self.details['eave'],99.32)

    def test_offset(self):
        z = -.4*abs(self.y-.8)
        row = self.fit(z)[2]
        self.assertEqual(row[:3],[2,400,900])
        self.assertAlmostEqual(row[3],80,delta=2)

    def test_multiple(self):
        z = .30*(2-abs((self.x+6)%4-2))
        self.assertEqual(self.fit(z)[2],[3,300,0,3])

    def test_uncertain(self):
        z = np.random.default_rng(42).normal(0,1,len(self.x))
        self.assertIsNone(self.fit(z)[2])

    def test_height_boundary(self):
        u = [46,1,1,0,162,0,[[0,0,120,0,0,80,-120,0]],[]]
        for z,expected in [(26.8,'flat'),(26.81,'height_mismatch')]:
            q = np.column_stack((self.x,self.y,np.full_like(self.x,z)))
            with patch('fit_roofs.samples',return_value=q):
                self.assertEqual(measure(u,np.zeros(2),{},self.details)[0],expected)

    def test_missing_data(self):
        u = [46,1,1,0,250,0,[[0,0,120,0,0,80,-120,0]],[]]
        self.assertEqual(measure(u,np.zeros(2),{},self.details)[0],'sparse')

if __name__ == '__main__':
    unittest.main()
