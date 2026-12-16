import test from 'node:test';
import assert from 'node:assert/strict';
import {RELIABLE_DEFAULT,RELIABLE_TEXT,reliableRun,reliableFrame} from '../src/reliableModel.ts';
import type {ReliableRun,ReliablePreset,ReliableStep} from '../src/reliableModel.ts';
import {lessonStories} from '../src/lessonStories.ts';
import {quizBank} from '../src/quizBank.ts';
import {catalogLessons,searchCatalog} from '../src/catalogModel.ts';
const normal=()=>reliableRun({...RELIABLE_DEFAULT,preset:'normal'});
const frame=(r:ReliableRun,key:string,p=1)=>reliableFrame(r,r.steps.findIndex(s=>s.key===key),p);
test('reliable: sequence positions depend on byte lengths, not packet count',()=>{
 const r=normal();assert.deepEqual(r.segments.map(p=>[p.text,p.seq,p.length]),[['ABCD',1001,4],['EFG',1005,3],['HIJKL',1008,5]]);assert.equal(r.end,1013);assert.deepEqual([r.packets.a1.ack,r.packets.a2.ack,r.packets.a3.ack],[1005,1008,1013]);
});
test('reliable: start has no deliveries, outstanding data or active timer',()=>{
 const f=frame(normal(),'meet');assert.equal(f.next,1001);assert.equal(f.una,1001);assert.equal(f.rcv,1001);assert.equal(f.app,'');assert.equal(f.remaining,0);assert.equal(f.running,false);assert.equal(f.sent.length,0);
});
test('reliable: data send retains a copy and starts timer without remote knowledge',()=>{
 const r=normal();assert.equal(frame(r,'send-d1',.999).next,1001);const f=frame(r,'send-d1');assert.equal(f.next,1005);assert.equal(f.una,1001);assert.equal(f.rcv,1001);assert.equal(f.app,'');assert.equal(f.remaining,10);assert.equal(f.timerStarts,1);assert.deepEqual(f.outstanding.map(p=>p.id),['d1']);
});
test('reliable: data is delivered only after receipt, not during flight',()=>{
 const r=normal();assert.equal(frame(r,'fly-d1').app,'');assert.equal(frame(r,'receive-d1',.999).app,'');const f=frame(r,'receive-d1');assert.equal(f.app,'ABCD');assert.equal(f.rcv,1005);assert.equal(f.una,1001);assert.equal(f.outstanding.length,1);assert.equal(f.running,true);
});
test('reliable: pure ACK consumes no sequence and only its arrival releases sender copy',()=>{
 const r=normal();const sent=frame(r,'send-ack-1');assert.equal(sent.next,1005);assert.equal(sent.una,1001);assert.equal(r.packets.a1.seq,8001);assert.equal(r.packets.a1.length,0);assert.equal(frame(r,'receive-ack-1',.999).una,1001);const got=frame(r,'receive-ack-1');assert.equal(got.una,1005);assert.equal(got.remaining,0);assert.equal(got.running,false);assert.equal(got.outstanding.length,0);
});
test('reliable: normal completes twelve bytes with six segments and no retransmission',()=>{
 const f=frame(normal(),'recap');assert.equal(f.app,RELIABLE_TEXT);assert.equal(f.next,1013);assert.equal(f.una,1013);assert.equal(f.rcv,1013);assert.equal(f.complete,true);assert.equal(f.sent.length,6);assert.equal(f.received.length,6);assert.equal(f.timeouts,0);assert.equal(f.running,false);assert.equal(f.duplicates,0);
});
test('reliable: lost middle data changes no receiver state and produces no invented ACK',()=>{
 const r=reliableRun(RELIABLE_DEFAULT),f=frame(r,'receive-d2');assert.equal(f.app,'ABCD');assert.equal(f.rcv,1005);assert.equal(f.una,1005);assert.equal(f.next,1008);assert.equal(f.lost.length,1);assert.equal(f.received.length,2);assert.deepEqual(f.outstanding.map(p=>p.id),['d2']);assert.equal(f.sent.some(l=>l.packet==='a2'),false);
});
test('reliable: only timeout scene advances logical waiting, expires at its end and doubles RTO',()=>{
 const r=reliableRun(RELIABLE_DEFAULT);assert.equal(frame(r,'before-timeout',.9).remaining,10);const mid=frame(r,'wait-timeout',.5);assert.equal(mid.remaining,5);assert.equal(mid.running,true);assert.equal(mid.timeouts,0);const end=frame(r,'wait-timeout');assert.equal(end.remaining,0);assert.equal(end.running,false);assert.equal(end.timeouts,1);assert.equal(end.rto,20);assert.equal(end.sent.filter(l=>l.packet==='d2').length,1);
});
test('reliable: RTO retry uses same byte positions, does not advance next new sequence and starts backed off timer',()=>{
 const r=reliableRun(RELIABLE_DEFAULT),before=frame(r,'retry-reason'),sent=frame(r,'send-retry-d2');assert.equal(before.next,1008);assert.equal(sent.next,1008);assert.equal(sent.rto,20);assert.equal(sent.remaining,20);assert.equal(sent.running,true);assert.equal(sent.sent.at(-1)?.packet,'d2');assert.equal(sent.sent.at(-1)?.retry,true);assert.equal(frame(r,'receive-retry-d2').app,'ABCDEFG');assert.equal(frame(r,'recap').complete,true);
});
test('reliable: ACK loss leaves sender unconfirmed although receiver already delivered bytes',()=>{
 const r=reliableRun({...RELIABLE_DEFAULT,preset:'ack-loss'}),f=frame(r,'receive-ack-1');assert.equal(f.app,'ABCD');assert.equal(f.rcv,1005);assert.equal(f.una,1001);assert.equal(f.next,1005);assert.equal(f.lost[0].packet,'a1');assert.deepEqual(f.outstanding.map(p=>p.id),['d1']);
});
test('reliable: duplicate data is recognized and re-acknowledged without second app delivery',()=>{
 const r=reliableRun({...RELIABLE_DEFAULT,preset:'ack-loss'});assert.equal(frame(r,'receive-retry-d1',.99).duplicates,0);const f=frame(r,'receive-retry-d1');assert.equal(f.duplicates,1);assert.equal(f.app,'ABCD');assert.equal(f.receivedBytes.length,4);assert.equal(f.rcv,1005);assert.equal(f.next,1005);assert.equal(f.una,1001);const ack=frame(r,'receive-ack-retry');assert.equal(ack.una,1005);assert.equal(ack.outstanding.length,0);assert.equal(ack.duplicateAcks,0);assert.equal(frame(r,'recap').app,RELIABLE_TEXT);
});
test('reliable: later segment can be buffered but cannot move cumulative ACK across missing bytes',()=>{
 const r=reliableRun({...RELIABLE_DEFAULT,preset:'gap'}),sent=frame(r,'send-d3');assert.equal(sent.next,1013);assert.equal(sent.timerStarts,2);assert.equal(sent.una,1005);const f=frame(r,'receive-d3');assert.equal(f.rcv,1005);assert.equal(f.app,'ABCD');assert.deepEqual(f.cache,[1008,1009,1010,1011,1012]);assert.equal(f.receivedBytes.length,9);assert.equal(f.outstanding.length,2);assert.equal(r.packets['duplicate-ack'].ack,1005);
});
test('reliable: duplicate ACK does not restart timer or release unacknowledged data',()=>{
 const r=reliableRun({...RELIABLE_DEFAULT,preset:'gap'}),before=frame(r,'send-gap-ack'),f=frame(r,'receive-gap-ack');assert.equal(f.timerStarts,before.timerStarts);assert.equal(f.remaining,before.remaining);assert.equal(f.una,1005);assert.equal(f.duplicateAcks,1);assert.deepEqual(f.outstanding.map(p=>p.id),['d2','d3']);
});
test('reliable: filling gap drains ordered cache and later cumulative ACK releases multiple segments',()=>{
 const r=reliableRun({...RELIABLE_DEFAULT,preset:'gap'});const f=frame(r,'receive-retry-d2');assert.equal(f.app,RELIABLE_TEXT);assert.equal(f.cache.length,0);assert.equal(f.rcv,1013);assert.equal(f.una,1005);assert.equal(f.outstanding.length,2);const ack=frame(r,'receive-cumulative-ack');assert.equal(ack.una,1013);assert.equal(ack.outstanding.length,0);assert.equal(ack.running,false);assert.equal(ack.sent.filter(l=>l.packet==='d3').length,1);assert.equal(ack.complete,true);
});
test('reliable: ACK that advances sender with data still outstanding restarts timer',()=>{
 const r=normal(),keys=['send-d1','send-d2','receive-d1','send-ack-1','receive-ack-1'];const steps=keys.map(k=>r.steps.find(s=>s.key===k)!);const custom={...r,steps};const before=reliableFrame(custom,3,1),after=reliableFrame(custom,4,1);assert.equal(before.timerStarts,1);assert.equal(after.timerStarts,2);assert.equal(after.una,1005);assert.equal(after.next,1008);assert.equal(after.remaining,10);assert.equal(after.running,true);
});
test('reliable: preset, base and RTO combinations preserve causal events and byte conservation',()=>{
 for(const preset of ['normal','data-loss','ack-loss','gap'] as ReliablePreset[])for(const base of [0,1,1001,1000000])for(const rto of [1,10,60]){
  const r=reliableRun({preset,base,rto});assert.equal(new Set(r.steps.map(s=>s.key)).size,r.steps.length);
  for(let i=0;i<r.steps.length;i++)for(const p of [0,.5,.999,1]){const f=reliableFrame(r,i,p);assert.ok(f.una<=f.next&&f.rcv<=r.end);assert.equal(f.app,RELIABLE_TEXT.slice(0,f.rcv-base));assert.equal(f.receivedBytes.length,f.app.length+f.cache.length);assert.ok(f.cache.every(n=>n>=f.rcv));assert.ok(f.remaining>=0&&f.remaining<=f.rto);assert.equal(f.received.length,r.steps.slice(0,i+(p===1?1:0)).filter(s=>s.event==='receive').length);if(f.una>base)assert.ok(f.received.some(l=>r.packets[l.packet].kind==='ack'));}
  const end=frame(r,'recap');assert.equal(end.complete,true);assert.equal(end.app,RELIABLE_TEXT);assert.equal(end.una,base+12);assert.equal(end.next,base+12);assert.equal(end.sent.length-end.received.length,end.lost.length);assert.equal(end.duplicates,preset==='ack-loss'?1:0);assert.equal(end.timeouts,preset==='normal'?0:1);
 }
});
test('reliable: replay is immutable, reset clears evidence and invalid input or impossible event is rejected',()=>{
 const r=normal(),snapshot=JSON.stringify(r);frame(r,'recap');const start=frame(r,'meet');assert.equal(start.sent.length,0);assert.equal(start.receivedBytes.length,0);assert.equal(start.timerStarts,0);assert.equal(JSON.stringify(r),snapshot);for(const base of [-1,1000001,.5,NaN])assert.throws(()=>reliableRun({...RELIABLE_DEFAULT,base}));for(const rto of [0,61,.5,NaN])assert.throws(()=>reliableRun({...RELIABLE_DEFAULT,rto}));assert.throws(()=>reliableFrame(r,-1,0));assert.throws(()=>reliableFrame(r,r.steps.length,0));assert.throws(()=>reliableFrame(r,0,NaN));const bad:ReliableStep={key:'bad',title:'',body:'',cue:'',prop:'clock',event:'timeout'};assert.throws(()=>reliableFrame({...r,steps:[bad]},0,1));
});
test('reliable: independent transport entry includes full default story and twelve questions',()=>{
 assert.equal(lessonStories['tcp/reliable'].scenes.length,reliableRun(RELIABLE_DEFAULT).steps.length);assert.equal(quizBank['tcp/reliable'].length,12);assert.ok(catalogLessons.some(l=>l.key==='tcp/reliable'&&l.layer===3&&l.href==='#/transport/tcp/reliable'));assert.ok(searchCatalog('超时重传').some(l=>l.key==='tcp/reliable'));assert.equal(lessonStories['tcp/handshake'].scenes.length,26);assert.equal(lessonStories['tcp/teardown'].scenes.length,31);
});
