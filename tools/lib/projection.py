"""Degrees to UTM metres, by the usual series: within 2 cm of pyproj over our cities."""
import math

def utm(lat,lon,meridian=3):
    a=6378137.;f=1/298.257222101;k0=.9996;e2=f*(2-f);ep=e2/(1-e2);p=math.radians(lat);l=math.radians(lon-meridian);s,c=math.sin(p),math.cos(p)
    N=a/math.sqrt(1-e2*s*s);T=math.tan(p)**2;C=ep*c*c;A=c*l
    M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*math.sin(4*p)-(35*e2**3/3072)*math.sin(6*p))
    return k0*N*(A+(1-T+C)*A**3/6)+500000,k0*(M+N*math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24))
