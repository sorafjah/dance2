# 肌・服の絵を webp に。黒いスーツは 夜の舞台で しずまないよう 少し紺に持ち上げる。 python3 tools/tex.py（bake.mjs のあと）
from PIL import Image
import numpy as np
a=np.asarray(Image.open('/tmp/w/ojisan.jpg').convert('RGB')).astype(float)
k=np.clip(1-a.max(2,keepdims=True)/110,0,1)
a=a+k*np.array([20,22,44])
Image.fromarray(np.clip(a,0,255).astype('uint8')).save('assets/face_ojisan.webp',quality=86,method=6)
Image.open('/tmp/w/trainer.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS).save('assets/face_trainer.webp',quality=86,method=6)
# 部品ごとの絵を 1まいに まとめる（bake.mjs が書いた 並べ方のとおり）
import json,os
for n in('shirt','jersey','parka'):
    if not os.path.exists(f'/tmp/w/{n}_atlas.json'):continue
    J=json.load(open(f'/tmp/w/{n}_atlas.json'));W,H=J['size'];o=np.zeros((H,W,3));o[:]=90;P=J['pad']
    for c in J['cells']:
        x,y,w,h=c['rect'];r=c['range'];im=Image.open(f"/tmp/w/{n}_{c['img']}.img").convert('RGB');iw,ih=im.size
        # 細かい絵は 先に縮めて ちらつきを ふせぐ
        k=max(1,min(iw*(r[2]-r[0])/w,ih*(r[3]-r[1])/h));im=im.resize((round(iw/k),round(ih/k)),Image.LANCZOS);a=np.asarray(im).astype(float);ih,iw=a.shape[:2]
        U=(r[0]+(np.arange(w)+.5-P)/(w-2*P)*(r[2]-r[0]))*iw-.5;Q=(r[1]+(np.arange(h)+.5-P)/(h-2*P)*(r[3]-r[1]))*ih-.5
        u0=np.floor(U).astype(int);v0=np.floor(Q).astype(int);fu=(U-u0)[None,:,None];fv=(Q-v0)[:,None,None]
        g=lambda v,u:a[np.ix_(v%ih,u%iw)]
        o[y:y+h,x:x+w]=(g(v0,u0)*(1-fu)+g(v0,u0+1)*fu)*(1-fv)+(g(v0+1,u0)*(1-fu)+g(v0+1,u0+1)*fu)*fv
    for c in J['cols']:x,y=c['at'];o[y:y+32,x:x+32]=c['rgb']
    if n=='shirt':  # 焼きこまれた わきの影は、うでを上げると よごれに見えるので うすくする
        s=o[:,1024:];g=s.max(2,keepdims=True);m=np.clip((18-(g-s.min(2,keepdims=True)))/8,0,1)*np.clip((g-70)/40,0,1);o[:,1024:]=s+m*(238-g)*.6*(g<238)
    if n!='parka':k=np.clip(1-o.max(2,keepdims=True)/110,0,1);o+=k*np.array([20,22,44])*(1 if n=='shirt' else .55)
    Image.fromarray(np.clip(o,0,255).astype('uint8')).save(f'assets/face_{n}.webp',quality=86,method=6)
