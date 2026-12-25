import torch,sys,time,numpy as np
from PIL import Image
from spandrel import ModelLoader
torch.set_num_threads(2)
def carica(p): return ModelLoader(device='cpu').load_from_file(p).model.eval()
@torch.inference_mode()
def ingrandisci(m,a,tegola=160,bordo=12):
    h,w,_=a.shape; t=torch.from_numpy(a.astype(np.float32)/255).permute(2,0,1)[None]
    t=torch.nn.functional.pad(t,(bordo,bordo,bordo,bordo),mode='reflect'); o=np.zeros((h*4,w*4,3),np.float32)
    for y in range(0,h,tegola):
        for x in range(0,w,tegola):
            y1=min(h,y+tegola);x1=min(w,x+tegola); p=t[:,:,y:y1+2*bordo,x:x1+2*bordo]
            r=m(p)[0].permute(1,2,0).numpy(); o[y*4:y1*4,x*4:x1*4]=r[bordo*4:bordo*4+(y1-y)*4,bordo*4:bordo*4+(x1-x)*4]
    return (o.clip(0,1)*255+.5).astype(np.uint8)
