import test from 'node:test';
import assert from 'node:assert/strict';
import {createMediaSession,mediaKind} from '../nexus/tv-media.mjs';
import r2 from '../nexus/tv-r2.json' with {type:'json'};

test('R2 sources have unique channels and HTTPS manifests',()=>{
 for(const key of ['key','source','en'])assert.equal(new Set(r2.map(row=>row[key])).size,r2.length);
 assert.ok(r2.every(row=>mediaKind(row.source)==='hls'));
});
test('recognizes signed HLS and MP4 URLs, rejects unexpected schemes and suffixes',()=>{
 assert.equal(mediaKind('https://media.test/live.M3U8?token=abc'),'hls');
 assert.equal(mediaKind('https://media.test/clip.mp4#t=2'),'mp4');
 for(const url of ['javascript:alert(1)','http://test/live.m3u8','https://a:b@test/live.mp4','https://test/a?name=a.m3u8'])assert.equal(mediaKind(url),null);
});

function setup(t,apple=false){
 const video={style:{},canPlayType:()=>apple?'probably':'',play:async()=>{},pause(){},load(){},remove(){this.removed=true},removeAttribute(){delete this.src}};
 const frame={style:{cssText:''},after(){}};
 const doc=Object.getOwnPropertyDescriptor(globalThis,'document'),nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 Object.defineProperty(globalThis,'document',{value:{createElement:()=>video},configurable:true});
 Object.defineProperty(globalThis,'navigator',{value:{vendor:apple?'Apple Computer, Inc.':'Google Inc.'},configurable:true});
 t.after(()=>{for(const [key,desc] of [['document',doc],['navigator',nav]]){if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key]}});
 return {frame,video,events:{fail:()=>assert.fail('unexpected playback error')}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
for(const [name,source,apple] of [['native HLS on Apple','https://tv.test/live.m3u8',true],['direct MP4','https://tv.test/test.mp4',false]]){
 test(name+' attaches natively and releases the media on stop',async t=>{
  const {frame,video,events}=setup(t,apple);
  const session=createMediaSession(frame,source,events,()=>assert.fail('unnecessary library load'));
  await tick();assert.equal(video.src,source);assert.equal(frame.hidden,true);
  session.close();assert.equal(video.src,undefined);assert.equal(video.removed,true);assert.equal(frame.hidden,false);
 });
}
test('switching channel during lazy HLS import discards the stale result',async t=>{
 const {frame,events}=setup(t);let resolve;
 const session=createMediaSession(frame,'https://tv.test/live.m3u8',events,()=>new Promise(r=>{resolve=r}));
 await tick();session.close();resolve({default:null});await tick();assert.equal(frame.hidden,false);
});
test('fatal HLS error is reported and active loader destroyed on close',async t=>{
 const {frame,events}=setup(t);let handler,destroyed=false,failed=false;
 class FakeHls{
  static isSupported(){return true}
  static Events={ERROR:1,MEDIA_ATTACHED:2,MANIFEST_PARSED:3};
  on(type,fn){if(type===1)handler=fn}
  attachMedia(){}
  destroy(){destroyed=true}
 }
 events.fail=()=>{failed=true};
 const session=createMediaSession(frame,'https://tv.test/stream.m3u8',events,async()=>({default:FakeHls}));
 await tick();handler(null,{fatal:false});assert.equal(failed,false);handler(null,{fatal:true});assert.equal(failed,true);
 session.close();assert.equal(destroyed,true);
});
