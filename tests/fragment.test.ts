import test from 'node:test';
import assert from 'node:assert/strict';
import {FRAGMENT_DEFAULT,FRAGMENT_PHASES,splitDatagram,assembleFragments,fragmentRun,fragmentFrame,fragmentPreset} from '../src/fragmentModel.ts';
import {fragmentSetup,fragmentPingAnswers} from '../src/fragmentCommands.ts';
import {catalogLessons,searchCatalog} from '../src/catalogModel.ts';
import {lessonStories} from '../src/lessonStories.ts';
import {quizBank} from '../src/quizBank.ts';
test('fragment: default lengths, offsets and header overhead are exact',()=>{
 const f=splitDatagram(1400,620);assert.deepEqual(f.map(x=>[x.bytes,x.total,x.offset,x.mf]),[[600,620,0,1],[600,620,75,1],[180,200,150,0]]);
 assert.equal(f.reduce((sum,x)=>sum+x.total,0)-1400,40);assert.equal(new Set(f.map(x=>x.id)).size,1);
});
test('fragment: MTU is a ceiling and only non-final payloads require alignment',()=>{
 const f=splitDatagram(1401,625);assert.deepEqual(f.map(x=>x.bytes),[600,600,181]);assert.equal(f[0].total,620);assert.equal(f[2].mf,0);
});
test('fragment: fitting datagrams pass even with DF, oversized DF produces no fragments',()=>{
 for(const df of [false,true])for(const total of [600,620])assert.deepEqual(splitDatagram(total,620,df).map(x=>[x.bytes,x.mf,x.offset]),[[total-20,0,0]]);
 assert.deepEqual(splitDatagram(621,620,true),[]);
});
test('fragment: valid sizes conserve all bytes with no gaps and correct MTU bounds',()=>{
 for(let total=64;total<=1500;total+=13)for(let mtu=300;mtu<=1500;mtu+=17){
  const parts=splitDatagram(total,mtu);let next=0;
  parts.forEach((p,i)=>{assert.equal(p.start,next);assert.equal(p.offset*8,next);assert.ok(p.total<=mtu);assert.equal(p.mf,i===parts.length-1?0:1);if(p.mf)assert.equal(p.bytes%8,0);next+=p.bytes;});
  assert.equal(next,total-20);assert.equal(assembleFragments(parts).status,'complete');
 }
});
test('fragment: full IPv4 length and smallest supported protocol MTU remain valid',()=>{
 for(const [total,mtu] of [[65535,68],[65535,1500],[21,68],[1500,1500]]){const a=assembleFragments(splitDatagram(total,mtu));assert.equal(a.status,'complete');assert.equal(a.bytes,total-20);}
});
test('fragment: reject invalid input sizes and classroom ranges',()=>{
 for(const [total,mtu] of [[20,620],[65536,620],[1400,67],[1400,65536],[NaN,620],[1400,620.5]])assert.throws(()=>splitDatagram(total,mtu),RangeError);
 for(const c of [{total:63},{total:1501},{mtu:299},{mtu:1501},{total:1400.5}])assert.throws(()=>fragmentRun({...FRAGMENT_DEFAULT,...c}),RangeError);
 for(const [s,p] of [[-1,0],[20,0],[1.5,0],[1,NaN]])assert.throws(()=>fragmentFrame(fragmentRun(FRAGMENT_DEFAULT),s,p),RangeError);
});
test('fragment: all default arrival permutations complete only after every piece arrives',()=>{
 const f=splitDatagram(1400,620);
 for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){assert.equal(assembleFragments([f[order[0]]]).status,'waiting');assert.equal(assembleFragments(order.slice(0,2).map(i=>f[i])).status,'waiting');assert.equal(assembleFragments(order.map(i=>f[i])).status,'complete');}
 const last=assembleFragments([f[2]]);assert.equal(last.end,1380);assert.equal(last.bytes,180);
});
test('fragment: missing first, middle or last cannot be silently completed',()=>{
 const f=splitDatagram(1400,620);for(let missing=0;missing<3;missing++){const a=assembleFragments(f.filter((_,i)=>i!==missing));assert.equal(a.status,'waiting');assert.equal(a.end,missing===2?null:1380);}
 assert.equal(assembleFragments([]).end,null);
});
test('fragment: duplicate receipt neither inflates bytes nor mutates input',()=>{
 const f=splitDatagram(1400,620),snapshot=JSON.stringify(f),a=assembleFragments([f[2],f[2],f[0],f[1],f[0]]);assert.equal(a.status,'complete');assert.equal(a.bytes,1380);assert.equal(a.pieces.length,3);assert.equal(JSON.stringify(f),snapshot);
});
test('fragment: different reassembly identity fields cannot mix',()=>{
 const f=splitDatagram(1400,620);for(const change of [{id:4243},{source:'192.168.10.11'},{destination:'192.168.20.21'},{protocol:17}])assert.equal(assembleFragments([f[0],{...f[1],...change},f[2]]).status,'invalid');
});
test('fragment: reject overlap, inconsistent ends and malformed offsets',()=>{
 const f=splitDatagram(1400,620);
 for(const altered of [{...f[1],start:592,offset:74},{...f[1],offset:76},{...f[1],bytes:601,total:621},{...f[1],bytes:600.5,total:620.5},{...f[2],start:65528,offset:8191}])assert.equal(assembleFragments([f[0],altered,f[2]]).status,'invalid');
 assert.equal(assembleFragments([f[2],{...f[2],bytes:188,total:208}]).status,'invalid');
});
test('fragment: receipt, completion and delivery have separate causal boundaries',()=>{
 const r=fragmentRun(FRAGMENT_DEFAULT);
 assert.equal(fragmentFrame(r,14,1).received.length,0);
 for(const [p,n] of [[0,0],[.32,0],[.34,1],[.67,2],[.999,2],[1,3]])assert.equal(fragmentFrame(r,15,p).received.length,n);
 assert.equal(fragmentFrame(r,17,.999).complete,false);assert.equal(fragmentFrame(r,17,1).complete,true);
 assert.equal(fragmentFrame(r,18,.999).delivered,false);const delivered=fragmentFrame(r,18,1);assert.equal(delivered.delivered,true);assert.deepEqual(delivered.cached,[]);assert.equal(delivered.cachedBytes,0);
 assert.deepEqual(fragmentFrame(r,0,0).received,[]);
});
test('fragment: reverse arrival exposes final end without premature delivery',()=>{
 const r=fragmentRun(fragmentPreset('reverse')),f=fragmentFrame(r,15,.34);assert.deepEqual(f.received,[2]);assert.equal(f.assembly.end,1380);assert.equal(f.assembly.status,'waiting');assert.equal(f.delivered,false);
});
test('fragment: missing fragment waits then releases cache without delivery',()=>{
 const r=fragmentRun(fragmentPreset('loss'));assert.deepEqual(r.arrivals,[0,2]);
 assert.equal(fragmentFrame(r,19,.999).timedOut,false);assert.equal(fragmentFrame(r,19,.999).cachedBytes,780);
 const f=fragmentFrame(r,19,1);assert.equal(f.timedOut,true);assert.equal(f.delivered,false);assert.equal(f.complete,false);assert.deepEqual(f.cached,[]);assert.equal(f.cachedBytes,0);assert.deepEqual(f.received,[0,2]);
});
test('fragment: DF failure never creates received pieces, and error return takes time',()=>{
 const r=fragmentRun(fragmentPreset('df'));assert.equal(fragmentFrame(r,6,.999).errorAtSource,false);assert.equal(fragmentFrame(r,6,1).errorAtSource,true);
 for(let phase=0;phase<20;phase++){const f=fragmentFrame(r,phase,1);assert.equal(f.delivered,false);assert.equal(f.timedOut,false);assert.deepEqual(f.received,[]);assert.equal(f.visibleFragments,false);}
 assert.equal(fragmentRun({...fragmentPreset('fit'),df:true}).blocked,false);
});
test('fragment: router commands set only R1 egress MTU and include return routes',()=>{
 const c=fragmentPreset('alignment'),a=fragmentSetup('A',c),r1=fragmentSetup('R1',c),r2=fragmentSetup('R2',c);
 assert.match(r1,/interface gigabitEthernet 0\/1\n ip address 10\.0\.12\.1 255\.255\.255\.252\n ip mtu 625/);assert.doesNotMatch(a+r2,/ip mtu|switchport/);
 assert.match(a,/ip route 0\.0\.0\.0 0\.0\.0\.0 192\.168\.10\.1/);assert.match(r1,/ip route 192\.168\.20\.0/);assert.match(r2,/ip route 192\.168\.10\.0/);
 const ping=fragmentPingAnswers({...c,total:1300,df:true});assert.match(ping,/Datagram size \[100\]: 1300/);assert.match(ping,/\[no\]: yes/);
});
test('fragment: independent network-layer entry has 20 scenes and eight questions',()=>{
 assert.equal(FRAGMENT_PHASES.length,20);assert.equal(lessonStories['datagram/fragment'].scenes.length,20);assert.equal(quizBank['datagram/fragment'].length,8);
 assert.ok(catalogLessons.some(l=>l.key==='datagram/fragment'&&l.layer===2&&l.href==='#/network/datagram/fragment'));assert.ok(searchCatalog('MF').some(l=>l.key==='datagram/fragment'));
});
