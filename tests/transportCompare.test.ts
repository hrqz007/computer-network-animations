import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPARE_DEFAULT,COMPARE_PRESETS,comparePreset,compareRun,compareStoryRun,compareNext,compareStream,compareFrame} from '../src/transportCompareModel';
import {compareChapters,compareQuestions} from '../src/transportCompareLesson';
const run=(id:string)=>compareRun(comparePreset(id));
const at=(id:string,key:string)=>{const s=run(id).find(s=>s.key===key);assert.ok(s,key);return s;};
const final=(id:string)=>run(id).at(-1)!.after;
test('comparison contiguous prefix cannot skip missing bytes',()=>{
 for(const [ids,next,stream] of [[[],1001,''],[[1,2],1001,''],[[0,2],1003,'AB'],[[2,0,1],1007,'ABCDEF']] as [number[],number,string][]){assert.equal(compareNext(ids),next);assert.equal(compareStream(ids),stream);}
});
test('comparison arrivals update only when the visual action completes',()=>{
 const s=at('loss','arrival-2');assert.deepEqual(compareFrame(s,.99).tcpReceived,[0]);assert.deepEqual(compareFrame(s,1).tcpReceived,[0,2]);assert.equal(compareStream(s.after.tcpReceived),'AB');assert.deepEqual(s.after.udpReceived,[0,2]);assert.deepEqual(s.after.tcpReads,[]);
});
test('TCP repairs missing CD without retransmitting buffered EF or UDP data',()=>{
 const s=at('loss','retry');assert.equal(s.motion?.id,1);assert.equal(s.motion?.udp,undefined);assert.equal(compareStream(s.after.tcpReceived),'ABCDEF');const f=final('loss');assert.equal(f.ackReceived,1007);assert.equal(f.tcpRetransmits,1);assert.deepEqual(f.udpReceived,[0,2]);assert.deepEqual(f.tcpReads,['ABC','DEF']);
});
test('normal comparison delivers both transports without retries',()=>{
 const f=final('normal');assert.deepEqual(f.udpReceived,[0,1,2]);assert.deepEqual(f.tcpReceived,[0,1,2]);assert.equal(f.tcpRetransmits,0);assert.equal(f.udpRetries,0);assert.equal(f.tcpError,false);
});
test('reordering preserves UDP arrival order but TCP exposes only contiguous bytes',()=>{
 assert.equal(compareStream(at('reorder','arrival-1').after.tcpReceived),'AB');assert.equal(compareNext(at('reorder','arrival-1').after.tcpReceived),1003);assert.equal(compareStream(at('reorder','arrival-2').after.tcpReceived),'ABCDEF');assert.deepEqual(final('reorder').udpReceived,[0,2,1]);assert.equal(final('reorder').tcpRetransmits,0);
});
test('duplicate data is visible to UDP application and deduplicated by TCP',()=>{
 const f=final('duplicate');assert.deepEqual(f.udpReceived,[0,1,1,2]);assert.deepEqual(f.tcpReceived,[0,1,2]);assert.equal(f.tcpReads.join(''),'ABCDEF');assert.equal(f.tcpRetransmits,0);
});
test('checksum detection discards the corrupted copy on both lanes',()=>{
 const s=at('checksum','arrival-1');assert.equal(s.motion?.corrupt,true);assert.deepEqual(s.before.tcpReceived,s.after.tcpReceived);assert.deepEqual(s.before.udpReceived,s.after.udpReceived);assert.equal(final('checksum').tcpReads.join(''),'ABCDEF');assert.deepEqual(final('checksum').udpReceived,[0,2]);
});
test('lost acknowledgements leave sender uncertain without deleting receiver data',()=>{
 const s=at('ack-loss','ack-2');assert.equal(s.after.ackReceived,1001);assert.equal(compareStream(s.after.tcpReceived),'ABCDEF');assert.deepEqual(s.after.tcpReads,[]);const retry=at('ack-loss','retry');assert.equal(retry.motion?.id,0);assert.deepEqual(retry.after.tcpReceived,[0,1,2]);assert.equal(final('ack-loss').ackReceived,1007);assert.deepEqual(final('ack-loss').udpReceived,[0,1,2]);
});
test('ACK changes sender knowledge only after return arrival and not application reads',()=>{
 const s=at('normal','ack-0');assert.equal(compareFrame(s,.8).ackReceived,1001);assert.equal(compareFrame(s,1).ackReceived,1003);assert.deepEqual(s.after.tcpReads,[]);
});
test('persistent outage terminates in failure without fabricated bytes',()=>{
 const f=final('outage');assert.equal(f.tcpError,true);assert.equal(f.tcpRetransmits,2);assert.deepEqual(f.tcpReceived,[]);assert.deepEqual(f.udpReceived,[]);assert.deepEqual(f.tcpReads,[]);assert.equal(f.ackReceived,1001);
});
test('UDP recovery is an explicit application request and resend, not a UDP ACK',()=>{
 const request=at('app-retry','app-request-1');assert.equal(request.motion?.kind,'application');assert.equal(request.motion?.reverse,true);assert.equal(request.motion?.tcp,undefined);const f=final('app-retry');assert.equal(f.appRequests,1);assert.equal(f.udpRetries,1);assert.deepEqual(f.udpReceived,[0,2,1]);assert.equal(f.udpRebuilt,'ABCDEF');assert.equal(at('app-retry','app-rebuild').before.udpRebuilt,'');
});
test('application UDP reassembly deduplicates without inventing network sends',()=>{
 const f=compareRun({...comparePreset('duplicate'),udpRecovery:true}).at(-1)!.after;assert.deepEqual(f.udpReceived,[0,1,1,2]);assert.equal(f.udpRebuilt,'ABCDEF');assert.equal(f.appRequests,0);assert.equal(f.udpRetries,0);
});
test('UDP application requests cannot repair persistent network outage',()=>{
 const f=compareRun({...comparePreset('outage'),udpRecovery:true}).at(-1)!.after;assert.equal(f.appRequests,3);assert.equal(f.udpRetries,0);assert.equal(f.udpRebuilt,'');assert.deepEqual(f.udpReceived,[]);
});
test('TCP stream reads can cross write boundaries without changing UDP message boundaries',()=>{
 for(const size of [1,2,3,4,6]){const r=compareRun({...comparePreset('normal'),readSize:size}),s=r.find(s=>s.key==='read')!;assert.deepEqual(s.before.tcpReads,[]);assert.equal(s.after.tcpReads.join(''),'ABCDEF');assert.ok(s.after.tcpReads.every(v=>v.length<=size));assert.deepEqual(s.after.udpReceived,[0,1,2]);}assert.deepEqual(final('normal').tcpReads,['ABC','DEF']);
});
test('established connections skip handshake rather than creating one per message',()=>{
 const r=run('reuse');assert.ok(!r.some(s=>['syn','synack','handshake'].includes(s.key)));assert.equal(r[0].before.client,'ESTABLISHED');assert.ok(r.some(s=>s.key==='reuse'));const r2=compareRun({...COMPARE_DEFAULT,established:true});assert.ok(r2.some(s=>s.key==='retry'));
});
test('small example chooses RTO and launches all original data before ACKs',()=>{
 const r=run('loss');assert.ok(r.findIndex(s=>s.key==='launch')<r.findIndex(s=>s.motion?.kind==='ack'));assert.ok(r.findIndex(s=>s.key==='timeout')<r.findIndex(s=>s.key==='retry'));assert.match(at('loss','timeout').body,/不足/);
});
test('comparison rejects invalid inputs and retains independent earlier snapshots',()=>{
 for(const readSize of [0,7,1.5,NaN])assert.throws(()=>compareRun({...COMPARE_DEFAULT,readSize}));assert.throws(()=>comparePreset('missing'));const c={...COMPARE_DEFAULT},r=compareRun(c);c.readSize=6;assert.equal(r[0].config.readSize,3);assert.deepEqual(r[0].after.tcpReceived,[]);r.at(-1)!.after.tcpReceived.push(99);assert.deepEqual(r[0].after.tcpReceived,[]);
});
test('comparison story, branches and questions remain fully linked',()=>{
 const r=compareStoryRun();assert.equal(r.length,31);assert.equal(new Set(r.map(s=>s.key)).size,31);assert.equal(new Set(r.map(s=>s.title)).size,31);assert.equal(compareChapters.length,11);assert.equal(compareQuestions.length,18);assert.equal(COMPARE_PRESETS.length,10);for(const q of compareQuestions)assert.ok(q.answers[q.correct]&&q.why.length>10);
});
