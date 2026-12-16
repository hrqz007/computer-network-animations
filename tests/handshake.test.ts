import test from 'node:test';
import assert from 'node:assert/strict';
import {HANDSHAKE_DEFAULT,handshakeRun,handshakeFrame,tcpAdd} from '../src/handshakeModel.ts';
import type {HandshakeRun,HandshakePreset} from '../src/handshakeModel.ts';
import {lessonStories} from '../src/lessonStories.ts';
import {quizBank} from '../src/quizBank.ts';
import {catalogLessons,searchCatalog} from '../src/catalogModel.ts';
const frame=(r:HandshakeRun,key:string,p=1)=>handshakeFrame(r,r.steps.findIndex(s=>s.key===key),p);
test('handshake: basic control segments have two independent ISNs and valid flags',()=>{
 const r=handshakeRun(HANDSHAKE_DEFAULT);
 assert.deepEqual(Object.values(r.packets).map(p=>[p.name,p.seq,p.ack,p.syn,p.ackFlag,p.length]),[['SYN',1000,null,true,false,0],['SYN + ACK',8000,1001,true,true,0],['ACK',1001,8001,false,true,0],['ACK + 数据',1001,8001,false,true,4]]);
});
test('handshake: local initial states and unknown peer information are kept separate',()=>{
 const r=handshakeRun(HANDSHAKE_DEFAULT),start=frame(r,'meet'),listen=frame(r,'listen'),choose=frame(r,'choose-x');
 assert.equal(start.client,'CLOSED');assert.equal(start.server,'CLOSED');assert.equal(listen.server,'LISTEN');assert.equal(choose.clientNext,1000);assert.equal(choose.serverExpected,null);assert.equal(choose.serverNext,null);assert.equal(choose.clientExpected,null);
});
test('handshake: sending SYN changes only sender until receiver actually handles it',()=>{
 const r=handshakeRun(HANDSHAKE_DEFAULT);assert.equal(frame(r,'send-syn',.999).client,'CLOSED');const sent=frame(r,'send-syn');assert.equal(sent.client,'SYN-SENT');assert.equal(sent.clientNext,1001);assert.equal(sent.server,'LISTEN');assert.equal(sent.serverExpected,null);
 assert.equal(frame(r,'receive-syn',.999).server,'LISTEN');assert.equal(frame(r,'receive-syn').server,'SYN-RECEIVED');assert.equal(frame(r,'receive-syn').serverExpected,1001);
});
test('handshake: SYNACK send leaves server waiting, receipt establishes only client',()=>{
 const r=handshakeRun(HANDSHAKE_DEFAULT),sent=frame(r,'send-synack');assert.equal(sent.serverNext,8001);assert.equal(sent.server,'SYN-RECEIVED');assert.equal(sent.client,'SYN-SENT');assert.equal(sent.clientExpected,null);
 assert.equal(frame(r,'receive-synack',.999).client,'SYN-SENT');const got=frame(r,'receive-synack');assert.equal(got.client,'ESTABLISHED');assert.equal(got.clientExpected,8001);assert.equal(got.clientConfirmed,true);assert.equal(got.serverConfirmed,false);assert.equal(got.server,'SYN-RECEIVED');assert.equal(got.both,false);
});
test('handshake: third pure ACK consumes no sequence space and cannot establish remote early',()=>{
 const r=handshakeRun(HANDSHAKE_DEFAULT),sent=frame(r,'send-ack');assert.equal(sent.clientNext,1001);assert.equal(sent.serverNext,8001);assert.equal(sent.server,'SYN-RECEIVED');
 assert.equal(frame(r,'receive-ack',.999).server,'SYN-RECEIVED');const got=frame(r,'receive-ack');assert.equal(got.server,'ESTABLISHED');assert.equal(got.serverConfirmed,true);assert.equal(got.both,true);assert.equal(got.appBytes,0);
});
test('handshake: post-handshake data starts at same sequence as pure ACK and advances by bytes',()=>{
 const r=handshakeRun(HANDSHAKE_DEFAULT);assert.equal(r.packets.data.seq,r.packets.ack.seq);const sent=frame(r,'send-data');assert.equal(sent.clientNext,1005);assert.equal(sent.serverExpected,1001);assert.equal(sent.appBytes,0);assert.equal(frame(r,'receive-data',.999).appBytes,0);const got=frame(r,'receive-data');assert.equal(got.appBytes,4);assert.equal(got.serverExpected,1005);assert.equal(got.serverNext,8001);
});
test('handshake: first SYN loss leaves server listening and client retries original SYN',()=>{
 const r=handshakeRun({...HANDSHAKE_DEFAULT,preset:'syn-loss'}),lost=frame(r,'receive-syn');assert.equal(lost.server,'LISTEN');assert.equal(lost.serverExpected,null);assert.equal(lost.client,'SYN-SENT');assert.equal(lost.received.length,0);assert.equal(lost.lost.length,1);
 const sent=frame(r,'retry-send-syn');assert.equal(sent.clientNext,1001);assert.equal(sent.sent.filter(s=>s.packet==='syn').length,2);assert.equal(frame(r,'retry-receive-syn').server,'SYN-RECEIVED');assert.equal(frame(r,'recap').appBytes,4);
});
test('handshake: SYNACK loss keeps client SYN-SENT, recovery reuses server initial sequence',()=>{
 const r=handshakeRun({...HANDSHAKE_DEFAULT,preset:'synack-loss'}),lost=frame(r,'receive-synack');assert.equal(lost.client,'SYN-SENT');assert.equal(lost.clientExpected,null);assert.equal(lost.server,'SYN-RECEIVED');assert.equal(frame(r,'retry-send-synack').serverNext,8001);assert.equal(frame(r,'retry-receive-synack').client,'ESTABLISHED');assert.equal(frame(r,'recap').appBytes,4);
});
test('handshake: lost third ACK leaves asymmetric states, with no pure-ACK timer retransmission',()=>{
 const r=handshakeRun({...HANDSHAKE_DEFAULT,preset:'ack-loss'}),lost=frame(r,'receive-ack');assert.equal(lost.client,'ESTABLISHED');assert.equal(lost.server,'SYN-RECEIVED');assert.equal(lost.serverConfirmed,false);assert.equal(lost.appBytes,0);
 const retry=r.steps.findIndex(s=>s.key==='retry-send-synack'),repeat=r.steps.findIndex(s=>s.key==='repeat-ack');assert.ok(retry<repeat);assert.equal(r.steps[retry].packet,'synack');assert.equal(r.steps[repeat-1].event,'receive');assert.equal(r.steps[repeat-1].packet,'synack');
 assert.equal(frame(r,'retry-receive-synack').clientNext,1001);assert.equal(frame(r,'repeat-ack').clientNext,1001);assert.equal(frame(r,'repeat-ack-arrive',.999).server,'SYN-RECEIVED');assert.equal(frame(r,'repeat-ack-arrive').both,true);
});
test('handshake: one selected loss generates correct sent, handled and lost totals',()=>{
 for(const [preset,sent,received,length] of [['normal',4,4,26],['syn-loss',5,4,30],['synack-loss',5,4,30],['ack-loss',6,5,33]] as const){const r=handshakeRun({...HANDSHAKE_DEFAULT,preset}),f=frame(r,'recap');assert.equal(f.sent.length,sent);assert.equal(f.received.length,received);assert.equal(f.lost.length,preset==='normal'?0:1);assert.equal(r.steps.length,length);assert.equal(new Set(r.steps.map(s=>s.key)).size,length);assert.equal(f.appBytes,4);}
});
test('handshake: 32-bit wraparound handles SYN, ACK and subsequent four bytes',()=>{
 const r=handshakeRun({preset:'wrap',x:4294967295,y:4294967294});assert.equal(r.packets.synack.ack,0);assert.equal(r.packets.ack.seq,0);assert.equal(r.packets.ack.ack,4294967295);assert.equal(frame(r,'send-data').clientNext,4);assert.equal(frame(r,'recap').serverExpected,4);assert.equal(tcpAdd(4294967295,1),0);
});
test('handshake: arbitrary valid initial sequence pairs keep both directions consistent',()=>{
 for(const x of [0,1,9999,4294967292,4294967295])for(const y of [0,42,4294967295])for(const preset of ['normal','syn-loss','synack-loss','ack-loss'] as HandshakePreset[]){const r=handshakeRun({x,y,preset}),f=frame(r,'recap');assert.equal(f.clientNext,tcpAdd(x,5));assert.equal(f.serverExpected,tcpAdd(x,5));assert.equal(f.serverNext,tcpAdd(y,1));assert.equal(f.clientExpected,tcpAdd(y,1));assert.equal(f.both,true);}
});
test('handshake: all intermediate snapshots preserve causal state and received-data constraints',()=>{
 for(const preset of ['normal','syn-loss','synack-loss','ack-loss'] as HandshakePreset[]){const r=handshakeRun({...HANDSHAKE_DEFAULT,preset}),saved=JSON.stringify(r);for(let i=0;i<r.steps.length;i++)for(const p of [0,.5,.999,1]){const f=handshakeFrame(r,i,p);if(f.client==='ESTABLISHED')assert.ok(f.received.some(e=>e.packet==='synack'));if(f.server==='ESTABLISHED')assert.ok(f.received.some(e=>e.packet==='ack'));if(f.serverExpected!==null)assert.ok(f.received.some(e=>e.packet==='syn'));if(f.appBytes)assert.ok(f.both&&f.received.some(e=>e.packet==='data'));for(const e of f.received)assert.ok(f.sent.some(s=>s.packet===e.packet&&s.step<e.step));}assert.equal(JSON.stringify(r),saved);}
});
test('handshake: rewind restores unknown peer counters and clears all packet history',()=>{
 const r=handshakeRun({...HANDSHAKE_DEFAULT,preset:'ack-loss'});frame(r,'recap');const f=frame(r,'meet',0);assert.equal(f.client,'CLOSED');assert.equal(f.server,'CLOSED');assert.equal(f.clientNext,null);assert.equal(f.serverExpected,null);assert.equal(f.appBytes,0);assert.deepEqual(f.sent,[]);assert.deepEqual(f.received,[]);assert.deepEqual(f.lost,[]);
});
test('handshake: invalid ISNs and frame positions are rejected',()=>{
 for(const n of [-1,4294967296,NaN,1.5,Infinity])for(const field of ['x','y'])assert.throws(()=>handshakeRun({...HANDSHAKE_DEFAULT,[field]:n}),RangeError);
 const r=handshakeRun(HANDSHAKE_DEFAULT);for(const [i,p] of [[-1,0],[26,0],[1.5,0],[1,NaN]])assert.throws(()=>handshakeFrame(r,i,p),RangeError);assert.equal(handshakeFrame(r,0,-1).q,0);assert.equal(handshakeFrame(r,0,2).q,1);
});
test('handshake: independent transport entry keeps 26 scenes and ten explained questions',()=>{
 assert.equal(lessonStories['tcp/handshake'].scenes.length,26);assert.equal(quizBank['tcp/handshake'].length,10);assert.ok(catalogLessons.some(l=>l.key==='tcp/handshake'&&l.layer===3&&l.href==='#/transport/tcp/handshake'));assert.ok(searchCatalog('三次握手').some(l=>l.key==='tcp/handshake'));assert.equal(lessonStories['endpoints/ports'].scenes.length,22);
});
