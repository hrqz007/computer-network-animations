import test from 'node:test';
import assert from 'node:assert/strict';
import {PORTS_DEFAULT,PORTS_PHASES,portsRun,portsFrame,portService,portRecipient,reversePortPacket,connectionKey,portsCaption} from '../src/portsModel.ts';
import type {PortsPreset} from '../src/portsModel.ts';
import {portsRouterConfig,portsPcChecks} from '../src/portsCommands.ts';
import {catalogLessons,searchCatalog,validCatalogSelection} from '../src/catalogModel.ts';
import {lessonStories} from '../src/lessonStories.ts';
import {quizBank} from '../src/quizBank.ts';
test('ports: three independent TCP flows share one service without identity collisions',()=>{
 const r=portsRun(PORTS_DEFAULT);assert.equal(r.flows.length,3);assert.deepEqual(r.listeners,[{protocol:'TCP',ip:'192.168.20.20',port:80,name:'网页服务'}]);
 assert.equal(new Set(r.flows.map(f=>connectionKey(f.packet))).size,3);assert.equal(r.flows[0].packet.sourcePort,r.flows[2].packet.sourcePort);assert.notEqual(r.flows[0].packet.sourceIp,r.flows[2].packet.sourceIp);
 for(const f of r.flows)assert.equal(portService(r,f.packet),'网页服务');
});
test('ports: same TCP endpoints cannot masquerade as two connections',()=>{
 for(const preset of ['normal','reverse'] as const)assert.throws(()=>portsRun({...PORTS_DEFAULT,preset,secondPort:51001}),RangeError);
 assert.doesNotThrow(()=>portsRun({...PORTS_DEFAULT,preset:'single',secondPort:51001}));
});
test('ports: TCP and UDP can share numeric endpoints but remain separate',()=>{
 const r=portsRun({...PORTS_DEFAULT,preset:'protocol'});assert.equal(r.listeners.length,2);assert.equal(r.flows[0].packet.sourcePort,r.flows[1].packet.sourcePort);assert.equal(r.flows[0].packet.destinationPort,r.flows[1].packet.destinationPort);
 assert.notEqual(connectionKey(r.flows[0].packet),connectionKey(r.flows[1].packet));
 for(const f of r.flows){assert.equal(portService(r,f.packet),f.service);assert.equal(portRecipient(r,reversePortPacket(f.packet)),f.id);}
});
test('ports: response swaps both endpoints and is an involution without mutation',()=>{
 const p=portsRun(PORTS_DEFAULT).flows[0].packet,s=JSON.stringify(p),reply=reversePortPacket(p);
 assert.deepEqual(reply,{protocol:'TCP',sourceIp:'192.168.20.20',sourcePort:80,destinationIp:'192.168.10.10',destinationPort:51001});assert.deepEqual(reversePortPacket(reply),p);assert.equal(JSON.stringify(p),s);
});
test('ports: demultiplexing checks all endpoint and protocol fields',()=>{
 const r=portsRun(PORTS_DEFAULT),reply=reversePortPacket(r.flows[0].packet);
 for(const delta of [{sourceIp:'192.168.20.21'},{sourcePort:81},{destinationIp:'192.168.10.99'},{destinationPort:60000},{protocol:'UDP' as const}])assert.equal(portRecipient(r,{...reply,...delta}),null);
 assert.equal(portRecipient(r,reply),'A1');assert.equal(portRecipient(r,{...reply,destinationPort:51002}),'A2');assert.equal(portRecipient(r,{...reply,destinationIp:'192.168.10.11'}),'B1');
});
test('ports: service lookup does not accept wrong host, protocol or listening port',()=>{
 const r=portsRun(PORTS_DEFAULT),p=r.flows[0].packet;for(const delta of [{destinationIp:'192.168.10.1'},{destinationPort:8080},{protocol:'UDP' as const}])assert.equal(portService(r,{...p,...delta}),null);
});
test('ports: transport arrival does not imply server application delivery',()=>{
 const r=portsRun(PORTS_DEFAULT);assert.deepEqual(portsFrame(r,10,1).serverReceived,[]);
 for(const [p,n] of [[0,0],[.32,0],[.34,1],[.67,2],[.999,2],[1,3]]){const f=portsFrame(r,11,p);assert.equal(f.serverReceived.length,n);assert.equal(f.accepted.length,0);assert.equal(f.replies.length,0);}
 assert.equal(portsFrame(r,14,1).accepted.length,0);assert.deepEqual(portsFrame(r,15,.34).accepted,['A1']);assert.deepEqual(portsFrame(r,15,1).accepted,['A1','A2','B1']);
});
test('ports: responses cannot exist before the service processes received requests',()=>{
 const r=portsRun(PORTS_DEFAULT);assert.equal(portsFrame(r,16,.999).replies.length,0);assert.deepEqual(portsFrame(r,16,1).replies,['A1','A2','B1']);assert.equal(portsFrame(r,18,1).clientReceived.length,0);
});
test('ports: client host receipt and per-socket delivery occur in separate steps',()=>{
 const r=portsRun(PORTS_DEFAULT);assert.equal(portsFrame(r,19,.34).clientReceived.length,1);assert.deepEqual(portsFrame(r,19,1).delivered,[]);
 assert.deepEqual(portsFrame(r,20,.34).delivered,['A1']);assert.deepEqual(portsFrame(r,20,.67).delivered,['A1','A2']);assert.deepEqual(portsFrame(r,20,1).delivered,['A1','A2','B1']);
});
test('ports: cross-connection response reordering changes timing but not recipients',()=>{
 const r=portsRun({...PORTS_DEFAULT,preset:'reverse'});assert.deepEqual(r.replyOrder,['B1','A2','A1']);assert.deepEqual(portsFrame(r,19,.34).clientReceived,['B1']);assert.deepEqual(portsFrame(r,20,.34).delivered,['B1']);assert.deepEqual(portsFrame(r,21,1).delivered,['B1','A2','A1']);
});
test('ports: closed TCP destination may reach the host but cannot produce application success',()=>{
 const r=portsRun({...PORTS_DEFAULT,preset:'closed'});assert.equal(r.listeners.length,0);assert.equal(portsFrame(r,11,1).serverReceived.length,1);assert.equal(portsFrame(r,13,.999).rejected.length,0);assert.deepEqual(portsFrame(r,13,1).rejected,['A1']);
 for(let phase=0;phase<22;phase++)for(const p of [0,.5,1]){const f=portsFrame(r,phase,p);assert.deepEqual(f.accepted,[]);assert.deepEqual(f.replies,[]);assert.deepEqual(f.delivered,[]);}
 assert.doesNotMatch(portsCaption(r,14),/UDP/);
});
test('ports: all presets preserve causal subsets and deterministic reset',()=>{
 for(const preset of ['normal','single','reverse','protocol','dns','closed'] as PortsPreset[])for(const firstPort of [49152,51001,65535]){
  const r=portsRun({...PORTS_DEFAULT,preset,firstPort}),saved=JSON.stringify(r);
  for(let phase=0;phase<22;phase++)for(const p of [0,.34,.67,.999,1]){const f=portsFrame(r,phase,p);assert.ok(f.accepted.every(id=>f.serverReceived.includes(id)));assert.ok(f.replies.every(id=>f.accepted.includes(id)));assert.ok(f.clientReceived.every(id=>f.replies.includes(id)));assert.ok(f.delivered.every(id=>f.clientReceived.includes(id)));}
  const reset=portsFrame(r,0,0);for(const key of ['serverReceived','accepted','rejected','replies','clientReceived','delivered'] as const)assert.deepEqual(reset[key],[]);assert.equal(JSON.stringify(r),saved);
 }
});
test('ports: DNS example remains UDP 53 with its own client endpoint',()=>{
 const r=portsRun({...PORTS_DEFAULT,preset:'dns',firstPort:60000});assert.equal(r.flows.length,1);assert.equal(r.flows[0].packet.protocol,'UDP');assert.equal(r.flows[0].packet.destinationPort,53);assert.equal(reversePortPacket(r.flows[0].packet).destinationPort,60000);assert.equal(portRecipient(r,reversePortPacket(r.flows[0].packet)),'A1');
});
test('ports: invalid numbers and phases fail before corrupting simulation state',()=>{
 for(const value of [0,80,49151,65536,NaN,51001.5])assert.throws(()=>portsRun({...PORTS_DEFAULT,firstPort:value}),RangeError);
 const r=portsRun(PORTS_DEFAULT);for(const [phase,p] of [[-1,0],[22,0],[.5,0],[0,NaN]])assert.throws(()=>portsFrame(r,phase,p),RangeError);
 assert.equal(portsFrame(r,11,-1).q,0);assert.equal(portsFrame(r,11,2).q,1);
});
test('ports: transport entry, 22 scenes, eight questions and consistent router setup',()=>{
 assert.equal(PORTS_PHASES.length,22);assert.equal(lessonStories['endpoints/ports'].scenes.length,22);assert.equal(quizBank['endpoints/ports'].length,8);
 assert.ok(catalogLessons.some(x=>x.key==='endpoints/ports'&&x.layer===3&&x.href==='#/transport/endpoints/ports'));assert.equal(validCatalogSelection({layer:3,topic:''}).topic,'endpoints');assert.ok(searchCatalog('socket').some(x=>x.key==='endpoints/ports'));
 assert.match(portsRouterConfig,/interface gigabitEthernet 0\/0\n ip address 192\.168\.10\.1/);assert.match(portsRouterConfig,/interface gigabitEthernet 0\/1\n ip address 192\.168\.20\.1/);assert.doesNotMatch(portsRouterConfig,/switchport|ip http server|^ip route /m);assert.match(portsPcChecks,/ping 192\.168\.20\.20/);
});
