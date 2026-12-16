import test from 'node:test';
import assert from 'node:assert/strict';
import {ACL_RULES,ACL_ALLOW_ALL,ACL_TRAFFIC,ACL_PRESETS,ACL_ANY,aclAddressMatches,aclEvaluate,aclRuleChecks,aclRuleText,aclRun,aclFrame,aclPreset} from '../src/aclModel';
import type {AclInterface,AclDirection} from '../src/aclModel';
import {aclStory,aclQuestions,aclChapterStarts} from '../src/aclLesson';
import {catalogLessons,searchCatalog} from '../src/catalogModel';
import {storyArtSequences} from '../src/storyArtData';
const final=(p:Parameters<typeof aclRun>[0])=>aclRun(p).steps.at(-1)!.after;
test('ACL story, assets, quiz, chapter navigation and five-layer route agree',()=>{
 assert.equal(aclStory.scenes.length,75);assert.equal(storyArtSequences['acl/filter'].length,75);assert.equal(aclQuestions.length,18);assert.equal(aclChapterStarts.length,9);
 assert.equal(catalogLessons.find(l=>l.key==='acl/filter')?.href,'#/network/acl/filter');assert.ok(searchCatalog('ACL 隐含拒绝').some(l=>l.key==='acl/filter'));
});
test('wildcard bits implement compare-zero ignore-one including non-contiguous masks',()=>{
 for(const ip of ['0.0.0.0','255.255.255.255','192.168.10.10'])assert.equal(aclAddressMatches(ip,ACL_ANY),true);
 assert.equal(aclAddressMatches('192.168.10.10',{address:'192.168.10.10',wildcard:'0.0.0.0'}),true);assert.equal(aclAddressMatches('192.168.10.11',{address:'192.168.10.10',wildcard:'0.0.0.0'}),false);
 for(let n=0;n<256;n++)assert.equal(aclAddressMatches('192.168.10.'+n,{address:'192.168.10.0',wildcard:'0.0.0.255'}),true);
 assert.equal(aclAddressMatches('192.168.11.10',{address:'192.168.10.0',wildcard:'0.0.0.255'}),false);
 assert.equal(aclAddressMatches('192.7.1.99',{address:'192.0.1.0',wildcard:'0.255.0.255'}),true);assert.equal(aclAddressMatches('192.7.2.99',{address:'192.0.1.0',wildcard:'0.255.0.255'}),false);
 for(const ip of ['256.0.0.0','1.2.3','1.2.3.-1'])assert.throws(()=>aclAddressMatches(ip,ACL_ANY));
});
test('one ACE requires every specified field, including destination rather than source port',()=>{
 const r=ACL_RULES[0],p=ACL_TRAFFIC['a-web'];assert.ok(aclRuleChecks(r,p).every(c=>c.pass));
 for(const packet of [{...p,source:'192.168.10.11'},{...p,destination:'192.168.30.3'},{...p,protocol:'udp' as const},{...p,destinationPort:443},{...p,sourcePort:80,destinationPort:49152}])assert.ok(aclRuleChecks(r,packet).some(c=>!c.pass));
 assert.ok(aclRuleChecks(r,{...p,sourcePort:55000}).every(c=>c.pass));
});
test('first permit stops before overlapping later deny',()=>{
 const e=aclEvaluate(ACL_RULES,ACL_TRAFFIC['a-web']);assert.equal(e.action,'permit');assert.equal(e.matched,'allow-a');assert.deepEqual(e.visited,['allow-a']);
 const s=final('a-web');assert.equal(s.delivered,true);assert.equal(s.matched,'allow-a');assert.equal(s.hits['block-web'],undefined);
});
test('nonmatching deny is not a permit, and DNS walks through both previous ACEs',()=>{
 const e=aclEvaluate(ACL_RULES,ACL_TRAFFIC['b-dns']);assert.equal(e.action,'permit');assert.deepEqual(e.visited,['allow-a','block-web','allow-dns']);
 const s=final('dns');assert.equal(s.matched,'allow-dns');assert.equal(s.delivered,true);
});
test('first matching deny stops without testing later permit',()=>{
 const s=final('deny-first');assert.equal(s.decision,'deny');assert.equal(s.matched,'block-web');assert.deepEqual(s.visited,['block-web']);assert.equal(s.hits['allow-a'],undefined);assert.equal(s.delivered,false);
});
test('broad allow first shadows all later limits',()=>{
 assert.equal(aclEvaluate([ACL_ALLOW_ALL,...ACL_RULES],ACL_TRAFFIC['b-web']).matched,'allow-all');const s=final('permit-first');assert.equal(s.delivered,true);assert.deepEqual(s.visited,['allow-all']);
});
test('implicit deny applies after all explicit rules miss',()=>{
 const s=final('implicit');assert.equal(s.matched,'implicit');assert.equal(s.decision,'deny');assert.deepEqual(s.visited,['allow-a','block-web','allow-dns','implicit']);assert.equal(s.delivered,false);
 assert.equal(aclEvaluate(ACL_RULES,ACL_TRAFFIC['b-ping']).action,'deny');
});
test('defined but unapplied ACL neither matches rules nor implicitly drops traffic',()=>{
 const s=final('unbound');assert.equal(s.delivered,true);assert.equal(s.decision,'bypass');assert.equal(s.matched,null);assert.deepEqual(s.visited,[]);assert.deepEqual(s.hits,{});
});
test('inbound deny prevents route lookup and egress motion',()=>{
 const r=aclRun('b-web'),s=r.steps.at(-1)!.after;assert.equal(s.routed,false);assert.equal(s.dropped,true);assert.ok(!r.steps.some(s=>s.key==='test-route'||s.key==='test-exit-gate'||s.key==='test-arrive'));
});
test('outbound ACL is evaluated after route lookup and covers other ingress sources',()=>{
 const r=aclRun('server-out'),s=r.steps.at(-1)!.after;assert.equal(s.packet!.ingress,'G0/1');assert.equal(s.routed,true);assert.equal(s.decision,'deny');assert.equal(s.matched,'implicit');assert.ok(r.steps.findIndex(s=>s.key==='test-route')<r.steps.findIndex(s=>s.key==='test-out-gate'));
 const selection=aclPreset('server-out');selection.config.binding={iface:'G0/0',direction:'in'};const other=aclRun('server-out',selection).steps.at(-1)!.after;assert.equal(other.delivered,true);assert.equal(other.decision,'bypass');
});
test('wrong G0/0 out direction misses forward request but catches reversed server packet',()=>{
 const forward=final('wrong-direction');assert.equal(forward.delivered,true);assert.equal(forward.decision,'bypass');
 const r=aclRun('return'),request=r.steps.find(s=>s.key==='test-arrive')!.after,reply=r.steps.at(-1)!.after;assert.equal(request.delivered,true);assert.equal(reply.delivered,false);assert.equal(reply.matched,'implicit');assert.equal(reply.packet!.source,'192.168.30.2');assert.equal(reply.packet!.sourcePort,80);assert.equal(reply.packet!.destinationPort,49152);assert.equal(reply.packet!.egress,'G0/0');
});
test('all interface and direction combinations filter only traversed hooks',()=>{
 for(const iface of ['G0/0','G0/1','G0/2'] as AclInterface[])for(const direction of ['in','out'] as AclDirection[])for(const traffic of Object.keys(ACL_TRAFFIC) as (keyof typeof ACL_TRAFFIC)[]){
  const selection=aclPreset('a-web');selection.traffic=traffic;selection.config.binding={iface,direction};const s=aclRun('a-web',selection).steps.at(-1)!.after,p=ACL_TRAFFIC[traffic],applies=iface===(direction==='in'?p.ingress:p.egress),expected=aclEvaluate(ACL_RULES,p);
  assert.equal(s.decision,applies?expected.action:'bypass',`${traffic} ${iface} ${direction}`);assert.equal(s.delivered,!applies||expected.action==='permit');assert.deepEqual(s.visited,applies?expected.visited:[]);
 }
});
test('ACL permit does not create a route or imply delivery',()=>{
 const s=final('no-route');assert.equal(s.decision,'permit');assert.equal(s.matched,'allow-a');assert.equal(s.routed,false);assert.equal(s.delivered,false);assert.equal(s.dropped,true);assert.match(s.status,/没有目标路由/);
});
test('check, decision, hit count and host arrival are separate completion events',()=>{
 const r=aclRun('a-web'),i=r.steps.findIndex(s=>s.key==='test-in-permit');assert.equal(aclFrame(r,i,.99).state.decision,'pending');assert.equal(aclFrame(r,i,.99).state.hits['allow-a'],undefined);assert.equal(aclFrame(r,i,1).state.hits['allow-a'],1);assert.equal(aclFrame(r,i,1).state.delivered,false);
 const j=r.steps.findIndex(s=>s.key==='test-arrive');assert.equal(aclFrame(r,j,.99).state.delivered,false);assert.equal(aclFrame(r,j,1).state.delivered,true);
});
test('in/out placement changes do not swap packet fields or reinterpret destination port',()=>{
 for(const p of ['a-web','wrong-direction'] as const){const r=aclRun(p);for(const s of r.steps)if(s.after.packet){assert.equal(s.after.packet.source,'192.168.10.10');assert.equal(s.after.packet.destination,'192.168.30.2');assert.equal(s.after.packet.destinationPort,80);}}
 assert.match(aclRuleText(ACL_RULES[0]),/permit tcp host 192\.168\.10\.10 host 192\.168\.30\.2 eq 80/);
});
test('reordering configuration is isolated and resets do not mutate old snapshots',()=>{
 const a=aclRun(),b=aclRun();a.steps.at(-1)!.after.config.rules.reverse();assert.deepEqual(b.steps[0].after.config.rules.map(r=>r.id),['allow-a','block-web','allow-dns']);assert.deepEqual(a.steps[0].after.config.rules.map(r=>r.id),['allow-a','block-web','allow-dns']);assert.equal(a.steps[0].after.config.binding,null);assert.equal(a.steps.find(s=>s.key==='apply')!.after.config.binding!.direction,'in');
});
test('all scenarios have unique readable scenes, bounded animation state and no premature hits',()=>{
 for(const [preset]of ACL_PRESETS){const r=aclRun(preset);assert.equal(new Set(r.steps.map(s=>s.key)).size,r.steps.length);assert.equal(new Set(r.steps.map(s=>s.title)).size,r.steps.length);for(const s of r.steps){assert.ok(s.body.length>=20&&s.cue.length>=10,s.key);if(s.motion==='inspect')assert.deepEqual(s.before.hits,s.after.hits);}assert.equal(aclFrame(r,-10,0).step,r.steps[0]);assert.equal(aclFrame(r,10000,1).step,r.steps.at(-1));}
});
