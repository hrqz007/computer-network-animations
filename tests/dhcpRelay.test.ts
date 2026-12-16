import test from 'node:test';
import assert from 'node:assert/strict';
import {dhcpRelayRun,dhcpRelayFrame,relayConfig,relayGateway,relayPacket,relayPool,RELAY_PRESETS,RELAY_CLIENTS,RELAY_SERVER} from '../src/dhcpRelayModel';
import type {RelayPreset,RelayNode} from '../src/dhcpRelayModel';
import {dhcpRelayStory,dhcpRelayQuestions} from '../src/dhcpRelayLesson';
import {catalogLessons,searchCatalog} from '../src/catalogModel';
import {storyArtSequences} from '../src/storyArtData';
const run=dhcpRelayRun(),get=(key:string,p:RelayPreset='story')=>dhcpRelayRun(p).steps.find(s=>s.key===key)!;
const vlanOf=(n:RelayNode)=>n==='a'||n==='peer10'||n==='v10'?10:n==='server'?30:20;

test('relay lesson is independently reachable in application layer with complete story and quiz',()=>{
 assert.equal(dhcpRelayStory.scenes.length,run.steps.length);assert.ok(run.steps.length>=45);assert.equal(dhcpRelayQuestions.length,16);assert.ok(storyArtSequences['dhcp/relay'].length>=run.steps.length);
 assert.equal(catalogLessons.find(l=>l.key==='dhcp/relay')?.href,'#/application/dhcp/relay');assert.ok(searchCatalog('ip helper-address giaddr').some(l=>l.key==='dhcp/relay'));assert.ok(catalogLessons.some(l=>l.key==='dhcp/lease'));
});
test('relay default demonstrates no-helper failure before configuring both SVI helpers and restarting',()=>{
 const failed=get('trial-stop').after;assert.equal(failed.clients.a.phase,'WAITING');assert.deepEqual(failed.seen,{a:0,b:0});assert.equal(failed.leases.length,0);
 const ready=get('reset').after;assert.deepEqual(ready.config.helpers,{10:RELAY_SERVER,20:RELAY_SERVER});assert.equal(ready.clients.a.phase,'INIT');assert.equal(ready.packet,null);
});
test('helper configuration takes effect only after that action completes',()=>{
 const i=run.steps.findIndex(s=>s.key==='helper20');assert.equal(dhcpRelayFrame(run,i,.99).state.config.helpers[20],null);assert.equal(dhcpRelayFrame(run,i,1).state.config.helpers[20],RELAY_SERVER);
});
test('all initial local requests use zero source and giaddr, port 68 to 67, with broadcast flag',()=>{
 for(const client of ['a','b'] as const)for(const kind of ['DISCOVER','REQUEST'] as const){const p=relayPacket(client,kind,'local-request');assert.equal(p.src,'0.0.0.0');assert.equal(p.dst,'255.255.255.255');assert.equal(p.giaddr,'0.0.0.0');assert.equal(p.ciaddr,'0.0.0.0');assert.equal(p.flags,'0x8000');assert.equal(p.hops,0);assert.deepEqual([p.sport,p.dport],[68,67]);}
});
test('every broadcast is restricted to original VLAN, never to server or other client VLAN',()=>{
 for(const [preset]of RELAY_PRESETS)for(const s of dhcpRelayRun(preset).steps)if(s.motion==='broadcast'){assert.equal(s.packet!.dst,'255.255.255.255');for(const t of s.targets!){assert.equal(vlanOf(t),vlanOf(s.from!));assert.notEqual(t,s.from);assert.notEqual(t,'server');}}
});
test('relay stamps each new request with client-facing giaddr while preserving identity and selection',()=>{
 for(const id of ['a','b'] as const)for(const kind of ['DISCOVER','REQUEST'] as const){const local=relayPacket(id,kind,'local-request'),sent=relayPacket(id,kind,'relay-request');assert.equal(sent.giaddr,relayGateway(RELAY_CLIENTS[id].vlan));assert.equal(sent.src,sent.giaddr);assert.equal(sent.dst,RELAY_SERVER);assert.equal(sent.hops,1);for(const k of ['xid','chaddr','ciaddr','flags','requested','serverId'] as const)assert.equal(sent[k],local[k]);assert.deepEqual([sent.sport,sent.dport],[67,67]);}
});
test('pool selection follows nonzero giaddr, never zero or server subnet',()=>{
 assert.equal(relayPool('0.0.0.0'),null);assert.equal(relayPool(RELAY_SERVER),null);assert.equal(relayPool(relayGateway(10)),10);assert.equal(relayPool(relayGateway(20)),20);
 for(const id of ['a','b'] as const){const s=get(id+'-choose-pool');assert.equal(s.before.pool,null);assert.equal(s.after.pool,RELAY_CLIENTS[id].vlan);}
});
test('server replies first unicast to giaddr:67 and then broadcast locally to client port 68',()=>{
 for(const id of ['a','b'] as const)for(const kind of ['OFFER','ACK'] as const){const back=relayPacket(id,kind,'server-reply'),local=relayPacket(id,kind,'local-reply');assert.equal(back.src,RELAY_SERVER);assert.equal(back.dst,relayGateway(RELAY_CLIENTS[id].vlan));assert.deepEqual([back.sport,back.dport],[67,67]);assert.equal(local.dst,'255.255.255.255');assert.equal(local.src,RELAY_SERVER);assert.deepEqual([local.sport,local.dport],[67,68]);assert.equal(local.yiaddr,RELAY_CLIENTS[id].ip);assert.equal(local.giaddr,back.giaddr);}
});
test('server receives requests only at arrival; offer is not a client lease',()=>{
 const i=run.steps.findIndex(s=>s.key==='a-discover-forward');assert.equal(dhcpRelayFrame(run,i,.999).state.seen.a,0);assert.equal(dhcpRelayFrame(run,i,1).state.seen.a,1);
 const offer=get('a-offer-local');assert.equal(offer.before.clients.a.offer,null);assert.equal(offer.after.clients.a.offer,RELAY_CLIENTS.a.ip);assert.equal(offer.after.clients.a.usable,false);assert.equal(offer.after.clients.a.accepted,false);assert.equal(offer.after.leases.length,0);
});
test('server lease commit, ACK arrival and conflict-free enablement are separate events',()=>{
 const committed=get('a-commit');assert.equal(committed.before.leases.length,0);assert.equal(committed.after.leases.length,1);assert.equal(committed.after.clients.a.accepted,false);
 const i=run.steps.findIndex(s=>s.key==='a-ack-local');assert.equal(dhcpRelayFrame(run,i,.999).state.clients.a.accepted,false);assert.equal(dhcpRelayFrame(run,i,1).state.clients.a.accepted,true);assert.equal(dhcpRelayFrame(run,i,1).state.clients.a.usable,false);
 assert.equal(get('a-check').before.clients.a.usable,false);assert.equal(get('a-check').after.clients.a.usable,true);
});
test('two successful clients receive own-subnet address and gateway from one server',()=>{
 for(const preset of ['story','ready'] as const){const s=dhcpRelayRun(preset).steps.at(-1)!.after;assert.deepEqual(s.seen,{a:2,b:2});assert.equal(s.clients.a.usable,true);assert.equal(s.clients.b.usable,true);assert.equal(s.leases.length,2);for(const l of s.leases){const c=RELAY_CLIENTS[l.client];assert.equal(l.ip,c.ip);assert.equal(l.gateway,relayGateway(c.vlan));assert.equal(l.dns,RELAY_SERVER);assert.equal(l.mask,'255.255.255.0');}}
});
test('missing or wrong helper on VLAN20 affects B while A still succeeds',()=>{
 for(const preset of ['no-helper20','wrong-helper20'] as const){const s=dhcpRelayRun(preset).steps.at(-1)!.after;assert.equal(s.clients.a.usable,true);assert.equal(s.clients.b.usable,false);assert.equal(s.seen.b,0);assert.deepEqual(s.leases.map(l=>l.client),['a']);}
});
test('helper on server SVI alone hears neither client broadcast',()=>{
 const s=dhcpRelayRun('server-only').steps.at(-1)!.after;assert.equal(s.config.serverHelper,true);assert.deepEqual(s.seen,{a:0,b:0});assert.equal(s.leases.length,0);assert.equal(s.clients.a.usable||s.clients.b.usable,false);
});
test('missing and exhausted VLAN20 pools stop after server discovery without wrong-subnet offer',()=>{
 for(const preset of ['no-pool20','full-pool20'] as const){const r=dhcpRelayRun(preset),s=r.steps.at(-1)!.after;assert.equal(s.seen.b,1);assert.equal(s.clients.b.offer,null);assert.equal(s.clients.a.usable,true);assert.ok(!r.steps.some(s=>s.packet?.client==='b'&&s.packet.kind==='OFFER'));assert.deepEqual(s.leases.map(l=>l.client),['a']);}
});
test('missing server return route allows discover to arrive but prevents offer delivery',()=>{
 const r=dhcpRelayRun('no-return'),s=r.steps.at(-1)!.after;assert.deepEqual(s.seen,{a:1,b:1});assert.equal(s.leases.length,0);assert.equal(s.clients.a.offer,null);assert.equal(s.clients.b.offer,null);assert.equal(r.steps.filter(s=>s.key.endsWith('return-failed')).length,2);assert.ok(!r.steps.some(s=>s.motion==='unicast'&&s.from==='server'));
});
test('helper configuration does not enable the model routing prerequisite',()=>{
 const s=dhcpRelayRun('no-routing').steps.at(-1)!.after;assert.equal(s.config.helpers[10],RELAY_SERVER);assert.equal(s.config.routing,false);assert.deepEqual(s.seen,{a:0,b:0});assert.equal(s.leases.length,0);
});
test('preset resets and snapshots do not mutate earlier client state or another run',()=>{
 const a=dhcpRelayRun(),b=dhcpRelayRun();a.steps.at(-1)!.after.clients.a.usable=false;a.steps.at(-1)!.after.config.helpers[10]=null;assert.equal(b.steps.at(-1)!.after.clients.a.usable,true);assert.equal(a.steps[0].before.config.helpers[10],null);assert.equal(a.steps[0].before.clients.a.usable,false);assert.equal(a.steps.find(s=>s.key==='a-bound')!.after.clients.a.usable,true);
});
test('every scenario has unique readable scenes and valid identities; invalid preset rejected',()=>{
 assert.throws(()=>relayConfig('invalid' as RelayPreset));
 for(const [preset]of RELAY_PRESETS){const r=dhcpRelayRun(preset);assert.equal(new Set(r.steps.map(s=>s.key)).size,r.steps.length);assert.equal(new Set(r.steps.map(s=>s.title)).size,r.steps.length);for(const s of r.steps){assert.ok(s.body.length>=20&&s.cue.length>10,s.key);if(s.packet){assert.equal(s.packet.xid,RELAY_CLIENTS[s.packet.client].xid);assert.equal(s.packet.chaddr,RELAY_CLIENTS[s.packet.client].mac);}}}
});
