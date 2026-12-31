from geo import *
_g=None
def ground(x,z):
    """terrain height exactly as the game samples it: bilinear on the 100 m grid quantised to 0.1 m"""
    global _g
    if _g is None:_g=np.round(np.load('../data/h100.npy')*10)/10
    c=(np.asarray(x)+OX-E0)/100;r=(N1-(OZ-np.asarray(z)))/100
    c=np.clip(c,0,_g.shape[1]-1.001);r=np.clip(r,0,_g.shape[0]-1.001)
    i=np.floor(r).astype(int);j=np.floor(c).astype(int);u=c-j;v=r-i
    return (_g[i,j]*(1-u)+_g[i,j+1]*u)*(1-v)+(_g[i+1,j]*(1-u)+_g[i+1,j+1]*u)*v
