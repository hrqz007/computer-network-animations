import test from 'node:test';
import assert from 'node:assert/strict';
import {JOURNEY_DEFAULT,JOURNEY_MAC,JOURNEY_PAYLOAD,journeyPacket,journeyReceiveCheck,journeyRun,journeyFrame} from '../src/journeyModel';
import {internetChecksum,crc32} from '../src/linkModel';
import {JOURNEY_PARTS,journeyQuestionSets,journeyStories} from '../src/journeyLesson';

test('journey real byte sizes and protocol identifiers agree across all layers',()=>{
 const p=journeyPacket(0);assert.equal(JOURNEY_PAYLOAD.length,12);assert.equal(p.payload.length,12);assert.equal(p.tcp.length,32);assert.equal(p.ip.length,20);assert.equal(p.frame.length,66);assert.equal(p.wire.length,70);
 assert.deepEqual(p.frame.slice(12,14),[8,0]);assert.equal(p.ip[9],6);assert.equal(p.ip[2]*256+p.ip[3],52);assert.equal(p.tcp[0]*256+p.tcp[1],49152);assert.equal(p.tcp[2]*256+p.tcp[3],5000);
 assert.equal(p.tcp.slice(4,8).reduce((v,b)=>v*256+b,0),1001);assert.equal(p.tcp[12]>>>4,5);assert.equal(p.ip[0]&15,5);
});
test('journey checksums verify whole IPv4 headers, TCP pseudo headers, and Ethernet frames',()=>{
 for(const hop of [0,1,2]){const p=journeyPacket(hop);assert.equal(internetChecksum(p.ip),0);assert.equal(internetChecksum([...p.pseudo,...p.tcp]),0);assert.equal(crc32(p.frame),p.fcs);assert.equal(crc32(p.wire),0x2144df1c);}
});
test('routing preserves TCP bytes and endpoints while changing TTL, IP checksum and Ethernet addresses',()=>{
 const a=journeyPacket(0),b=journeyPacket(1),c=journeyPacket(2);assert.deepEqual([a.ttl,b.ttl,c.ttl],[64,63,62]);assert.deepEqual(a.tcp,b.tcp);assert.deepEqual(b.tcp,c.tcp);
 assert.deepEqual(a.ip.slice(12),c.ip.slice(12));assert.equal(new Set([a.ipChecksum,b.ipChecksum,c.ipChecksum]).size,3);assert.equal(new Set([a.fcs,b.fcs,c.fcs]).size,3);
 assert.deepEqual([a.sourceMac,a.destinationMac,b.sourceMac,b.destinationMac,c.sourceMac,c.destinationMac],JOURNEY_MAC);
});
test('source port experiment changes TCP checksum and FCS but not IP header checksum or payload',()=>{
 const a=journeyPacket(0),b=journeyPacket(0,{...JOURNEY_DEFAULT,sourcePort:53000});assert.notEqual(a.tcpChecksum,b.tcpChecksum);assert.notEqual(a.fcs,b.fcs);assert.deepEqual(a.ip,b.ip);assert.deepEqual(a.payload,b.payload);
});
test('ordinary bit corruption fails FCS whereas deliberately recomputed FCS can pass with bad TCP',()=>{
 assert.deepEqual([journeyReceiveCheck().frameOK,journeyReceiveCheck().tcpOK],[true,true]);
 const a=journeyReceiveCheck('fcs'),b=journeyReceiveCheck('tcp');assert.equal(a.frameOK,false);assert.equal(a.ipOK,true);assert.equal(a.tcpOK,false);assert.equal(b.frameOK,true);assert.equal(b.ipOK,true);assert.equal(b.tcpOK,false);
});
test('switch forwarding leaves TTL and hop identity intact',()=>{
 const run=journeyRun('forward');for(const key of ['s1-check','s1-forward','s2-check','to-server']){const s=run.steps.find(s=>s.key===key)!;assert.equal(s.before.ttl,s.after.ttl);assert.equal(s.before.hop,s.after.hop);}
});
test('TTL and header checksum commit on completion of each router processing step',()=>{
 const run=journeyRun('forward'),i=run.steps.findIndex(s=>s.key==='r1-ttl');const before=journeyFrame(run,i,.999),after=journeyFrame(run,i,1);
 assert.equal(before.state.ttl,64);assert.equal(after.state.ttl,63);assert.equal(after.packet.ttl,63);assert.equal(after.state.level,'ip');assert.notEqual(before.packet.ipChecksum,after.packet.ipChecksum);
 assert.equal(internetChecksum(after.packet.ip),0);
});
test('TTL 1/2 expire at R1/R2 without creating any onward Ethernet frame',()=>{
 for(const [ttl,node]of [[1,2],[2,3]]){const run=journeyRun('forward',{ttl}),last=run.steps.at(-1)!;assert.equal(last.key,'ttl-expired');assert.equal(last.after.node,node);assert.equal(last.after.status,'dropped');assert.equal(last.after.ttl,0);assert.equal(run.steps.some(s=>s.key==='r'+ttl+'-wrap'),false);assert.throws(()=>journeyPacket(ttl,{...JOURNEY_DEFAULT,ttl}));}
});
test('TTL 3 reaches destination at TTL 1 and the server does not decrement it for forwarding',()=>{
 const run=journeyRun('forward',{ttl:3});assert.equal(run.steps.at(-1)!.after.ttl,1);assert.equal(run.steps.at(-1)!.after.node,5);assert.equal(run.steps.some(s=>s.key==='ttl-expired'),false);
 const receive=journeyRun('receive');assert.ok(receive.steps.every(s=>s.after.ttl===62));
});
test('inflight data never appears at the receiver before the motion finishes',()=>{
 const run=journeyRun('forward');for(const [index,s]of run.steps.entries()){if(s.motion==='flight'){assert.equal(journeyFrame(run,index,.999).state.node,s.from);assert.equal(journeyFrame(run,index,1).state.node,s.to);}}
});
test('each small story starts independently; packet format is removed only one layer at a time',()=>{
 assert.equal(journeyRun('send').steps[0].before.level,'app');assert.equal(journeyRun('forward').steps[0].before.level,'signal');assert.equal(journeyRun('receive').steps[0].before.hop,2);
 const run=journeyRun('receive');assert.deepEqual(run.steps.filter(s=>s.motion==='unwrap').map(s=>[s.before.level,s.after.level]),[['frame','ip'],['ip','tcp'],['tcp','app']]);
});
test('receiving checks fail closed at their own layers without reaching the application',()=>{
 for(const [fault,key,level]of [['fcs','fcs-fail','frame'],['tcp','tcp-fail','tcp']] as const){const run=journeyRun('receive',{fault});assert.equal(run.steps.at(-1)!.key,key);assert.equal(run.steps.at(-1)!.after.level,level);assert.equal(run.steps.at(-1)!.after.status,'dropped');assert.ok(run.steps.every(s=>s.after.read===0));assert.ok(!run.steps.some(s=>s.key==='display'));}
});
test('two reads consume five then seven bytes, separately from TCP receipt and display',()=>{
 const run=journeyRun('receive'),buffer=run.steps.find(s=>s.key==='buffer')!;assert.equal(buffer.after.tcpOK,true);assert.equal(buffer.after.read,0);
 assert.deepEqual(run.steps.filter(s=>s.motion==='read').map(s=>s.after.read),[5,12]);assert.ok(run.steps.filter(s=>s.motion==='read').every(s=>s.after.status==='working'));assert.equal(run.steps.find(s=>s.key==='display')!.after.status,'delivered');
 const single=journeyRun('receive',{splitRead:false});assert.deepEqual(single.steps.filter(s=>s.motion==='read').map(s=>s.after.read),[12]);assert.equal(single.steps.some(s=>s.key==='read-first'),false);
});
test('all three stories have unique scenes, matching scripts and eight valid questions',()=>{
 for(const part of JOURNEY_PARTS){const run=journeyRun(part);assert.ok(run.steps.length>=15);assert.equal(new Set(run.steps.map(s=>s.key)).size,run.steps.length);assert.equal(journeyStories['journey/'+part].scenes.length,run.steps.length);assert.equal(journeyQuestionSets[part].length,8);for(const q of journeyQuestionSets[part])assert.ok(q.correct>=0&&q.correct<q.answers.length&&q.why.length>5);}
});
test('packet model rejects impossible TTL and source ports',()=>{
 for(const ttl of [0,256,1.2,NaN])assert.throws(()=>journeyPacket(0,{...JOURNEY_DEFAULT,ttl}));for(const sourcePort of [0,65536,5000,NaN])assert.throws(()=>journeyPacket(0,{...JOURNEY_DEFAULT,sourcePort}));assert.throws(()=>journeyPacket(-1));assert.throws(()=>journeyPacket(3));
});
