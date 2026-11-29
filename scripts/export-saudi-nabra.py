import sys, os, json, pathlib, shutil
import numpy as np
import torch
import onnx
import onnxruntime as ort
source,out,upstream=map(pathlib.Path,sys.argv[1:4])
sys.path.insert(0,str(upstream/"export"))
from export_onnx import export
sys.path.insert(0,str(source/"kokoro_patched"))
sys.path.insert(0,str(source))
from kokoro import KModel
from kokoro.model import KModelForONNX
from arabic_g2p import EXTRA_SYMBOLS, ArabicG2P
torch.set_num_threads(2)
m=KModel(repo_id="oddadmix/Nabra-Saudi-7M",config=str(source/"config.json"),model=str(source/"nabra_saudi_7m.pth"),disable_complex=True).eval()
m.vocab.update(EXTRA_SYMBOLS)
out.mkdir(parents=True,exist_ok=True)
p=str(out/"model.onnx")
export(KModelForONNX(m).eval(),p)
onnx.checker.check_model(p)
voice=torch.load(source/"af_msa.pt",map_location="cpu",weights_only=True).reshape(-1,256).float().numpy()
voice.astype("<f4").tofile(out/"af_msa.bin")
g=ArabicG2P(diacritize=False)
text="\u0647\u0644\u0627 \u0648\u0627\u0644\u0644\u0647\u060c \u062d\u064a\u0627\u0643 \u0627\u0644\u0644\u0647 \u0641\u064a \u0633\u0639\u0648\u062f\u064a \u0628\u0627\u064a\u062a."
ps=g.process(text)[1]
ids=[0]+[m.vocab[c] for c in ps if c in m.vocab]+[0]
s=ort.InferenceSession(p,providers=["CPUExecutionProvider"])
wav,_=s.run(None,{"input_ids":np.array([ids],dtype=np.int64),"style":voice[min(len(ps)-1,len(voice)-1)].reshape(1,256),"speed":np.array([1.0],dtype=np.float32)})
assert 12000<wav.size<1440000 and np.isfinite(wav).all() and np.max(np.abs(wav))>.001
report={"checkpoint":"oddadmix/Nabra-Saudi-7M","revision":"ef45d882f20355767190dffb2a34393ed1df74fa","modelBytes":os.path.getsize(p),"sampleSeconds":wav.size/24000,"browserTested":False}
(out/"report.json").write_text(json.dumps(report))
print("SAUDI_ONNX_SYNTHESIS_OK",json.dumps(report),flush=True)
