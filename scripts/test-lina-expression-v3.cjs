'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../assets/dhlive-preview/sb-face-expressions.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../assets/dhlive-preview/index.html'),'utf8');
const scope={window:{}};vm.runInNewContext(code,scope);const a=scope.window.LinaExpressions;
for(const [input,expected] of [['I am happy','happy'],['Sorry about your loss','sad'],['Wow!','surprised'],['Maybe?','thinking'],['This is important','serious'],['Congratulations!','excited'],['That is funny','laughing'],['Be careful','concerned']])assert.equal(a.choose(input),expected);
const schedule=a.cues('I am happy! Sorry about that. Maybe?',9);
assert.equal(schedule.length,3);assert.equal(schedule[0].at,0);assert.equal(schedule[1].mood,'sad');assert.equal(schedule[2].mood,'thinking');assert(schedule[2].at<9&&schedule[2].at>schedule[1].at);
for(const id of ['headEnabled','breathingEnabled','emotion','expressionCanvas','expressionStrength','expressionStatus','expressionsEnabled'])assert(html.includes('id="'+id+'"'));
console.log('SB_LINA_V3_LOGIC_OK: mood selection, approximate sentence timing, required controls');

const wave=new Float32Array(16000*4);wave.fill(.09);wave.fill(0,16000*1.8,16000*2.2);
const pauses=a.audioPauses({length:wave.length,sampleRate:16000,getChannelData:()=>wave});
assert.equal(pauses.length,1);assert(Math.abs(pauses[0]-2)<.03);
const aligned=a.cues('Happy now! Sorry now.',4,pauses);assert.equal(aligned.length,2);assert(Math.abs(aligned[1].at-2)<.03);
assert.equal(a.cues('',0)[0].mood,'neutral');
assert.equal(a.cues('Hello.',NaN)[0].at,0);
console.log('SB_LINA_V4_OK: actual PCM pause detection, aligned mood cues and empty-input safety');
