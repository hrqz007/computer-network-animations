import test from 'node:test';
import assert from 'node:assert/strict';
import {WIFI_DEFAULT,WIFI_PRESETS,wifiRun,wifiPreset,wifiFrame,wifiStoryRun} from '../src/wifiModel';
import type {WifiConfig} from '../src/wifiModel';
import {wifiChapters,wifiQuestions} from '../src/wifiLesson';
import {catalogLessons,searchCatalog} from '../src/catalogModel';
const run=(id='normal')=>wifiRun(wifiPreset(id));
const at=(key:string,id='normal')=>{const s=run(id).find(s=>s.key===key);assert.ok(s,key);return s;};
test('Wi-Fi scan reveals a network only after information arrives, without inventing IP',()=>{
 const s=at('scan');assert.equal(wifiFrame(s,.99).found,false);assert.equal(wifiFrame(s,1).found,true);assert.equal(s.after.ip,'');assert.equal(s.after.secure,false);
});
test('active and passive scanning are distinct exchanges with equivalent discovery outcome',()=>{
 const active=run('active');assert.ok(active.findIndex(s=>s.key==='probe')<active.findIndex(s=>s.key==='scan'));assert.equal(at('probe','active').motion?.reverse,undefined);assert.equal(at('scan','active').motion?.reverse,true);assert.ok(!run().some(s=>s.key==='probe'));assert.equal(at('scan','active').after.found,true);
});
test('unavailable hotspot halts before association and before any higher-layer request',()=>{
 const r=run('unavailable'),f=r.at(-1)!.after;assert.equal(f.status,'no-hotspot');assert.equal(f.associated,false);assert.equal(f.secure,false);assert.equal(f.ip,'');assert.ok(!r.some(s=>s.key==='auth-request'||s.key==='discover'));
});
test('WPA2 open authentication and association do not authorize protected data',()=>{
 const auth=at('auth-response').after,assoc=at('assoc-response').after;assert.equal(auth.authenticated,true);assert.equal(auth.associated,false);assert.equal(auth.secure,false);assert.equal(assoc.associated,true);assert.equal(assoc.secure,false);assert.equal(assoc.ip,'');
});
test('WPA2 key messages alternate AP-client directions and authorize only on completion',()=>{
 for(let i=1;i<=4;i++){const s=at('key-'+i);assert.equal(s.motion?.reverse,i%2===1);assert.equal(s.before.keyStage,i-1);assert.equal(s.after.keyStage,i);assert.equal(s.before.secure,false);assert.equal(s.after.secure,i===4);}assert.equal(at('discover').before.secure,true);
});
test('wrong password blocks data even though a transient association record exists',()=>{
 const r=run('password'),f=r.at(-1)!.after;assert.equal(f.status,'bad-password');assert.equal(f.associated,true);assert.equal(f.secure,false);assert.equal(f.keyStage,2);assert.equal(f.ip,'');assert.ok(!r.some(s=>s.key==='key-3'||s.key==='discover'));
});
test('DHCP offer, lease confirmation and local address activation are distinct',()=>{
 const offer=at('offer').after,request=at('request').after,ack=at('dhcp-ack'),configure=at('configure');assert.equal(offer.offer,true);assert.equal(offer.lease,false);assert.equal(offer.ip,'');assert.equal(request.lease,false);assert.equal(wifiFrame(ack,.99).lease,false);assert.equal(ack.after.lease,true);assert.equal(ack.after.ip,'');assert.equal(configure.before.ip,'');assert.equal(configure.after.ip,'192.168.10.100');assert.equal(configure.after.gateway,'192.168.10.1');assert.equal(configure.after.dns,'203.0.113.53');assert.equal(configure.after.page,false);
});
test('DHCP messages use the established wireless protection, not a pre-IP handshake bypass',()=>{
 for(const key of ['discover','offer','request','dhcp-ack']){const s=at(key);assert.equal(s.before.secure,true);assert.equal(s.motion?.protected,true);}assert.deepEqual(['discover','offer','request','dhcp-ack'].map(k=>at(k).motion?.reverse),[false,true,false,true]);
});
test('DHCP failure preserves Wi-Fi but never manufactures a fallback IPv4 address',()=>{
 const r=run('dhcp'),f=r.at(-1)!.after;assert.equal(f.status,'no-address');assert.equal(f.secure,true);assert.equal(f.lease,false);assert.equal(f.ip,'');assert.ok(!r.some(s=>s.key==='offer'||s.key==='dns-air'));
});
test('gateway MAC is learned on ARP response and precedes off-subnet DNS delivery',()=>{
 const s=at('arp-reply');assert.equal(s.before.gatewayMac,false);assert.equal(s.after.gatewayMac,true);assert.equal(at('dns-air').before.gatewayMac,true);assert.match(at('arp-request').body,/192\.168\.10\.1/);assert.match(at('arp-request').body,/不是.*远端/);
});
test('WAN failure preserves local connection and address while blocking DNS and page',()=>{
 const r=run('wan'),f=r.at(-1)!.after;assert.equal(f.status,'no-wan');assert.equal(f.secure,true);assert.equal(f.ip,'192.168.10.100');assert.equal(f.gatewayMac,true);assert.equal(f.resolved,'');assert.equal(f.page,false);assert.equal(at('dns-wan','wan').motion?.drop,true);assert.ok(!r.some(s=>s.key==='dns-answer'||s.key==='tcp'));
});
test('DNS service failure is distinct from radio, DHCP and WAN failure',()=>{
 const r=run('dns'),f=r.at(-1)!.after;assert.equal(f.status,'no-dns');assert.equal(f.secure,true);assert.equal(f.lease,true);assert.equal(f.gatewayMac,true);assert.equal(f.resolved,'');assert.equal(at('dns-wan','dns').motion?.drop,false);assert.ok(!r.some(s=>s.key==='tcp'||s.key==='render'));
});
test('DNS answer at gateway does not prematurely update phone resolution',()=>{
 assert.equal(at('dns-answer').after.resolved,'');const s=at('dns-receive');assert.equal(wifiFrame(s,.9).resolved,'');assert.equal(s.after.resolved,'198.51.100.20');assert.equal(s.motion?.reverse,true);
});
test('website needs separate TCP and TLS before HTTP, then response before rendering',()=>{
 assert.equal(at('tcp').before.tcp,false);assert.equal(at('tcp').after.tcp,true);assert.equal(at('tcp').after.tls,false);assert.equal(at('tls').after.tls,true);assert.equal(at('http').before.tcp,true);assert.equal(at('http').before.tls,true);assert.equal(at('http').after.response,false);assert.equal(at('reply').after.response,true);assert.equal(at('reply').after.page,false);assert.equal(at('render').before.page,false);assert.equal(at('render').after.page,true);assert.equal(run().at(-1)!.after.status,'success');
});
test('all combinations stop at the earliest actual prerequisite failure',()=>{
 for(const scan of ['passive','active'] as const)for(let bits=0;bits<32;bits++){
  const [available,password,dhcp,wan,dns]=[0,1,2,3,4].map(i=>!!(bits&(1<<i))),r=wifiRun({scan,available,password,dhcp,wan,dns}),f=r.at(-1)!.after;
  assert.equal(f.status,!available?'no-hotspot':!password?'bad-password':!dhcp?'no-address':!wan?'no-wan':!dns?'no-dns':'success');
  for(const s of r){assert.ok(!s.after.secure||s.after.associated);assert.ok(!s.after.ip||s.after.lease&&s.after.secure);assert.ok(!s.after.resolved||s.after.gatewayMac&&s.after.ip);assert.ok(!s.after.tls||s.after.tcp);assert.ok(!s.after.page||s.after.response&&s.after.tls);}
 }
});
test('repairing only the first fault reveals the next, then a complete repair succeeds',()=>{
 const c={...WIFI_DEFAULT,password:false,wan:false};assert.equal(wifiRun(c).at(-1)!.after.status,'bad-password');assert.equal(wifiRun({...c,password:true}).at(-1)!.after.status,'no-wan');assert.equal(wifiRun({...c,password:true,wan:true}).at(-1)!.after.status,'success');
});
test('inputs are checked and snapshots/configuration do not mutate earlier progress',()=>{
 assert.throws(()=>wifiPreset('missing'));assert.throws(()=>wifiRun({...WIFI_DEFAULT,scan:'invalid'} as unknown as WifiConfig));assert.throws(()=>wifiRun({...WIFI_DEFAULT,dhcp:undefined} as unknown as WifiConfig));const c={...WIFI_DEFAULT},r=wifiRun(c);c.wan=false;assert.equal(r[0].config.wan,true);r.at(-1)!.after.ip='changed';assert.equal(r[0].after.ip,'');assert.equal(at('configure').after.ip,'192.168.10.100');
});
test('Wi-Fi is a linked data-link lesson with unique scenes, chapters and question feedback',()=>{
 const r=wifiStoryRun();assert.equal(r.length,41);assert.equal(wifiChapters.length,12);assert.equal(new Set(r.map(s=>s.key)).size,41);assert.equal(new Set(r.map(s=>s.title)).size,41);assert.equal(wifiQuestions.length,18);assert.equal(WIFI_PRESETS.length,7);assert.equal(catalogLessons.find(v=>v.key==='wifi/connect')?.layer,1);assert.ok(searchCatalog('SSID').some(v=>v.key==='wifi/connect'));for(const q of wifiQuestions)assert.ok(q.answers[q.correct]&&q.why.length>10);
});
