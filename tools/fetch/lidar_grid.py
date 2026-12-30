"""ICGC LiDAR Territorial v3r1 LAZ to 1 m building and ground grids.

python tools/fetch/lidar_grid.py /tmp/429581.laz
Requires numpy, laspy and lazrs. Input file names are the six digit sheet ID.
"""
import sys
from pathlib import Path
import numpy as np
import laspy


def convert(path):
    key=path.stem
    origin=np.array([int(key[:3]),4000+int(key[3:])])*1000
    zsum=np.zeros((2,1000000))
    counts=np.zeros_like(zsum)
    selection=laspy.DecompressionSelection.base().decompress_z().decompress_classification()
    with laspy.open(path,decompression_selection=selection) as reader:
        assert np.allclose(origin,reader.header.mins[:2],atol=2,rtol=0)
        for points in reader.chunk_iterator(500000):
            c=np.asarray(points.classification)
            x=np.floor(points.x-origin[0]).astype(int)
            y=np.floor(points.y-origin[1]).astype(int)
            ok=(x>=0)&(x<1000)&(y>=0)&(y<1000)
            for i,kind in enumerate([6,2]):
                mask=(c==kind)&ok
                ids=y[mask]*1000+x[mask]
                zsum[i]+=np.bincount(ids,np.asarray(points.z)[mask],minlength=1000000)
                counts[i]+=np.bincount(ids,minlength=1000000)
    heights=np.full_like(zsum,np.nan)
    np.divide(zsum,counts,out=heights,where=counts>=2)
    np.save(path.with_suffix('.npy'),heights.astype('f').reshape(2,1000,1000))
    print(key,np.isfinite(heights).sum(axis=1),flush=True)


if __name__=='__main__':
    for name in sys.argv[1:]:
        convert(Path(name))
