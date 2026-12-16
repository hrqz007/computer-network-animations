import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSE_DEFAULT,closeRun,closeFrame} from '../src/teardownModel.ts';
import type {CloseRun,ClosePreset} from '../src/teardownModel.ts';
import {lessonStories} from '../src/lessonStories.ts';
import {quizBank} from '../src/quizBank.ts';
import {catalogLessons,searchCatalog} from '../src/catalogModel.ts';
const frame=(r:CloseRun,k:string,p=1)=>closeFrame(r,r.steps.findIndex(s=>s.key===k),p);
test('close: starts established with acknowledged prior data, no new logs or timer',()=>{
 const f=frame(closeRun(CLOSE_DEFAULT),'meet');assert.equal(f.a,'ESTABLISHED');assert.equal(f.b,'ESTABLISHED');assert.equal(f.aNext,1001);assert.equal(f.bNext,8001);assert.equal(f.sent.length,0);assert.equal(f.remaining,0);assert.equal(f.timerStarts,0);assert.equal(f.appBytes,0);
});
test('close: sending FIN closes only its sender application direction and consumes one sequence',()=>{
 const r=closeRun(CLOSE_DEFAULT),f=frame(r,'send-fin-a');assert.equal(f.a,'FIN-WAIT-1');assert.equal(f.b,'ESTABLISHED');assert.equal(f.aFinSent,true);assert.equal(f.bFinSent,false);assert.equal(f.aNext,1002);assert.equal(f.bExpected,1001);assert.equal(f.bEof,false);assert.equal(frame(r,'send-fin-a',.999).aFinSent,false);
});
test('close: receiving FIN changes passive state only on local receipt',()=>{
 const r=closeRun(CLOSE_DEFAULT);assert.equal(frame(r,'receive-fin-a',.999).b,'ESTABLISHED');const f=frame(r,'receive-fin-a');assert.equal(f.b,'CLOSE-WAIT');assert.equal(f.bExpected,1002);assert.equal(f.bEof,true);assert.equal(f.aEof,false);assert.equal(f.aFinAcked,false);
});
test('close: ACK consumes zero and FIN-WAIT-2 starts only when acknowledgment arrives',()=>{
 const r=closeRun(CLOSE_DEFAULT),send=frame(r,'send-ack-a');assert.equal(send.bNext,8001);assert.equal(send.b,'CLOSE-WAIT');assert.equal(send.a,'FIN-WAIT-1');assert.equal(frame(r,'receive-ack-a',.999).a,'FIN-WAIT-1');assert.equal(frame(r,'receive-ack-a').a,'FIN-WAIT-2');assert.equal(frame(r,'half-closed').aFinAcked,true);assert.equal(frame(r,'half-closed').bFinSent,false);
});
test('close: CLOSE-WAIT has no TIME_WAIT countdown and both FINs have valid ACKs',()=>{
 const r=closeRun(CLOSE_DEFAULT),f=frame(r,'b-working');assert.equal(f.remaining,0);assert.equal(f.b,'CLOSE-WAIT');assert.deepEqual(Object.values(r.packets).filter(p=>['fin-a','ack-a','fin-b','last-ack'].includes(p.id)).map(p=>[p.id,p.seq,p.ack,p.fin]),[['fin-a',1001,8001,true],['ack-a',8001,1002,false],['fin-b',8001,1002,true],['last-ack',1002,8002,false]]);
});
test('close: TIME_WAIT starts on received FIN while passive side remains LAST-ACK',()=>{
 const r=closeRun(CLOSE_DEFAULT),sent=frame(r,'send-fin-b');assert.equal(sent.b,'LAST-ACK');assert.equal(sent.bNext,8002);assert.equal(sent.a,'FIN-WAIT-2');assert.equal(sent.remaining,0);assert.equal(frame(r,'receive-fin-b',.999).a,'FIN-WAIT-2');const got=frame(r,'receive-fin-b');assert.equal(got.a,'TIME-WAIT');assert.equal(got.aExpected,8002);assert.equal(got.aEof,true);assert.equal(got.remaining,20);assert.equal(got.timerStarts,1);assert.equal(got.b,'LAST-ACK');
});
test('close: final ACK closes only passive side and does not consume sequence',()=>{
 const r=closeRun(CLOSE_DEFAULT),sent=frame(r,'send-last-ack');assert.equal(sent.aNext,1002);assert.equal(sent.b,'LAST-ACK');assert.equal(sent.a,'TIME-WAIT');assert.equal(frame(r,'receive-last-ack',.999).b,'LAST-ACK');assert.equal(frame(r,'receive-last-ack').b,'CLOSED');assert.equal(frame(r,'receive-last-ack').remaining,20);
});
test('close: deterministic timeout progresses only in time scene and closes at expiry',()=>{
 const r=closeRun(CLOSE_DEFAULT);assert.equal(frame(r,'old-copies',.9).remaining,20);assert.equal(frame(r,'two-msl').remaining,20);const mid=frame(r,'wait-expire',.5);assert.equal(mid.remaining,10);assert.equal(mid.a,'TIME-WAIT');assert.equal(frame(r,'wait-expire',.999).a,'TIME-WAIT');const done=frame(r,'wait-expire');assert.equal(done.remaining,0);assert.equal(done.bothClosed,true);assert.equal(done.sent.length,4);assert.equal(done.received.length,4);
});
test('close: half closed side can receive four data bytes before passive FIN and acknowledge them',()=>{
 const r=closeRun({...CLOSE_DEFAULT,preset:'half-data'}),sent=frame(r,'send-data-b');assert.equal(sent.a,'FIN-WAIT-2');assert.equal(sent.b,'CLOSE-WAIT');assert.equal(sent.aFinSent,true);assert.equal(sent.bNext,8005);assert.equal(sent.appBytes,0);assert.equal(frame(r,'receive-data-b',.99).appBytes,0);const got=frame(r,'receive-data-b');assert.equal(got.appBytes,4);assert.equal(got.aExpected,8005);assert.equal(got.aNext,1002);assert.equal(frame(r,'send-data-ack').aNext,1002);assert.equal(r.packets['fin-b'].seq,8005);assert.equal(r.packets['last-ack'].ack,8006);assert.equal(frame(r,'recap').sent.length,6);
});
test('close: lost final ACK leaves passive side waiting; it retransmits FIN, not ACK timer',()=>{
 const r=closeRun({...CLOSE_DEFAULT,preset:'last-ack-loss'}),lost=frame(r,'receive-last-ack');assert.equal(lost.a,'TIME-WAIT');assert.equal(lost.b,'LAST-ACK');assert.equal(lost.lost.length,1);assert.equal(lost.received.length,3);const retry=frame(r,'retry-fin-send');assert.equal(retry.sent.at(-1)?.packet,'fin-b');assert.equal(retry.bNext,8002);assert.equal(retry.remaining,15);assert.equal(retry.b,'LAST-ACK');
});
test('close: duplicate FIN restarts full 2MSL only on receipt and keeps original sequence',()=>{
 const r=closeRun({...CLOSE_DEFAULT,preset:'last-ack-loss'});assert.equal(frame(r,'loss-wait',.5).remaining,17.5);assert.equal(frame(r,'retry-fin-receive',.999).remaining,15);const got=frame(r,'retry-fin-receive');assert.equal(got.remaining,20);assert.equal(got.timerStarts,2);assert.equal(got.a,'TIME-WAIT');assert.equal(got.aExpected,8002);assert.equal(got.appBytes,0);const ack=frame(r,'repeat-ack-send');assert.equal(ack.sent.at(-1)?.packet,'last-ack');assert.equal(ack.aNext,1002);assert.equal(ack.b,'LAST-ACK');assert.equal(frame(r,'repeat-ack-receive').b,'CLOSED');assert.equal(frame(r,'recap').received.length,5);
});
test('close: timely combined ACK and FIN closes with three transmitted segments',()=>{
 const r=closeRun({...CLOSE_DEFAULT,preset:'combined'});assert.equal(r.steps.some(s=>s.packet==='ack-a'),false);assert.equal(frame(r,'send-fin-b').a,'FIN-WAIT-1');const f=frame(r,'receive-fin-b');assert.equal(f.a,'TIME-WAIT');assert.equal(f.aFinAcked,true);assert.equal(f.aEof,true);assert.deepEqual(frame(r,'recap').sent.map(l=>l.packet),['fin-a','fin-b','last-ack']);assert.equal(frame(r,'recap').bothClosed,true);
});
test('close: active server uses server sequence and is the waiting endpoint',()=>{
 const r=closeRun({...CLOSE_DEFAULT,active:'server'});assert.equal(r.a,8001);assert.equal(r.b,1001);assert.equal(r.packets['fin-a'].seq,8001);assert.equal(r.packets['last-ack'].ack,1002);assert.equal(frame(r,'receive-fin-b').a,'TIME-WAIT');assert.equal(frame(r,'receive-fin-b').b,'LAST-ACK');
});
test('close: every preset and role preserve causal receipts, timer bounds and conservation',()=>{
 for(const preset of ['normal','half-data','last-ack-loss','combined'] as ClosePreset[])for(const active of ['client','server'] as const)for(const msl of [1,5,10,60]){
  const r=closeRun({preset,active,msl});assert.equal(new Set(r.steps.map(s=>s.key)).size,r.steps.length);
  for(let i=0;i<r.steps.length;i++)for(const p of [0,.5,.999,1]){const f=closeFrame(r,i,p);assert.ok(f.remaining>=0&&f.remaining<=2*msl);assert.equal(f.received.length,r.steps.slice(0,i+(p===1?1:0)).filter(s=>s.event==='receive').length);if(f.b==='CLOSED')assert.ok(f.received.some(l=>l.packet==='last-ack'));if(f.a==='TIME-WAIT')assert.ok(f.received.some(l=>l.packet==='fin-b'));if(f.appBytes)assert.ok(f.received.some(l=>l.packet==='data-b'));}
  const end=frame(r,'recap');assert.equal(end.bothClosed,true);assert.equal(end.aNext,r.a+1);assert.equal(end.bExpected,end.aNext);assert.equal(end.bNext,r.b+(preset==='half-data'?4:0)+1);assert.equal(end.aExpected,end.bNext);assert.equal(end.sent.length-end.received.length,end.lost.length);
 }
});
test('close: rewinding clears timers and logs; model is immutable; invalid input rejected',()=>{
 const r=closeRun(CLOSE_DEFAULT),before=JSON.stringify(r);frame(r,'recap');assert.equal(frame(r,'meet').sent.length,0);assert.equal(frame(r,'meet').a,'ESTABLISHED');assert.equal(JSON.stringify(r),before);for(const msl of [0,-1,61,1.5,NaN])assert.throws(()=>closeRun({...CLOSE_DEFAULT,msl}));assert.throws(()=>closeFrame(r,-1,0));assert.throws(()=>closeFrame(r,r.steps.length,0));assert.throws(()=>closeFrame(r,0,NaN));
});
test('close: lesson lives in transport catalog with its own story and twelve questions',()=>{
 const r=closeRun(CLOSE_DEFAULT);assert.equal(lessonStories['tcp/teardown'].scenes.length,r.steps.length);assert.equal(quizBank['tcp/teardown'].length,12);assert.ok(catalogLessons.some(l=>l.key==='tcp/teardown'&&l.layer===3&&l.href==='#/transport/tcp/teardown'));assert.ok(searchCatalog('TIME_WAIT').some(l=>l.key==='tcp/teardown'));assert.equal(lessonStories['tcp/handshake'].scenes.length,26);
});
