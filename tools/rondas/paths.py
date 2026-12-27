# where things lie: WORK is a folder for the sources and the steps in between (RONDAS_WORK, or .rondas in the repository, which git ignores)
import os,sys
ROOT=os.path.abspath(os.path.dirname(__file__)+'/../..'); TOOLS=ROOT+'/tools'; WORLD=ROOT+'/public/world/'
WORK=os.path.join(os.path.abspath(os.environ.get('RONDAS_WORK',ROOT+'/.rondas')),''); BEFORE=WORK+'before/'; AFTER=WORK+'after/'; sys.path.insert(0,TOOLS)
