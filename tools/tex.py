# 肌・服の絵を webp に。黒いスーツは 夜の舞台で しずまないよう 少し紺に持ち上げる。 python3 tools/tex.py（bake.mjs のあと）
from PIL import Image
import numpy as np
a=np.asarray(Image.open('/tmp/w/ojisan.jpg').convert('RGB')).astype(float)
k=np.clip(1-a.max(2,keepdims=True)/110,0,1)
a=a+k*np.array([20,22,44])
Image.fromarray(np.clip(a,0,255).astype('uint8')).save('assets/face_ojisan.webp',quality=86,method=6)
Image.open('/tmp/w/trainer.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS).save('assets/face_trainer.webp',quality=86,method=6)
