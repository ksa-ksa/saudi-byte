import {mkdir,writeFile} from 'node:fs/promises';
import realtime from '../lib/lina-realtime.cjs';
import {synthesizeKokoro} from './kokoro-server.mjs';

const directory='server-cache/lina-heart';
await mkdir(directory,{recursive:true});
for(const [index,text] of realtime.basicReplies.entries()){
  const wav=await synthesizeKokoro(text,'af_heart',undefined,{profile:'preview'});
  await writeFile(directory+'/'+index+'.wav',wav);
}
