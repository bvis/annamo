# where things lie: WORK is a folder for the sources and the steps in between (RONDAS_WORK, or .rondas in the repository, which git ignores)
import os,sys
from repo import ROOT
WORLD=ROOT+'/public/world/'
WORK=os.path.join(os.path.abspath(os.environ.get('RONDAS_WORK',ROOT+'/.rondas')),''); BEFORE=WORK+'before/'; AFTER=WORK+'after/'
