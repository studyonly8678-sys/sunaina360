# land mask for the far view: same extent as sat_all (x -27000..31000, z -23000..67000)
import numpy as np,os
from PIL import Image
L=np.load('../data/landr.npy').astype(np.float32);I=Image.fromarray((np.clip(L,0,1)*255).astype(np.uint8))
a=I.resize((1320,2048),Image.BOX);b=np.asarray(a).astype(int);b=(np.round(b/255*15)*17).astype(np.uint8)
o='/home/user/sunaina360/deera/data/land.png';Image.fromarray(b).save(o,optimize=True);print(I.size,os.path.getsize(o))
