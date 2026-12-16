import './portable.test';
import './teachingTimeline.test';
import './http.test';
import './ftp.test';
import './email.test';
import './journey.test';
import './intervlan.test';
import './dhcpRelay.test';
import './acl.test';
import './ipv6.test';
import './aggregation.test';
import './hsrp.test';
import './vpn.test';
import './transportCompare.test';
import './wifi.test';
import './dhcp.test';
import './dns.test';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULTS,DELAY,INITIAL_BITS,decisions,received,wireVoltages,receivedCount,validateBits,reflectionCoefficient} from '../src/model.ts';
import {orders,pinMapping,testMapping,media,physicalTopics,ethernetSuite,switchingSuite,vlanSuite,stpSuite,channelSuite,ipv4Suite,arpSuite,routingSuite,icmpSuite,natSuite,datagramSuite,endpointsSuite,tcpSuite,dnsSuite,dhcpSuite,httpSuite,ftpSuite,emailSuite,journeySuite,interVlanSuite,aclSuite,ipv6Suite,hsrpSuite,vpnSuite,comparisonSuite,wifiSuite,totalLessonCount} from '../src/course.ts';
import {criticalAngle,refraction,reflectedRay,pathLength,pointAt} from '../src/advancedModel.ts';
import cableData from '../src/data/cables.json';
import {LINE_CODES,encodeLine,decodeLine,transitions,modulatedValue,pamSymbols,pamLevels,nearestPam,rates,validSequence} from '../src/encodingModel.ts';
import {quizBank} from '../src/quizBank.ts';
import {USERS,USER_CODES,frequencyBands,overlapWidth,tdmSlots,tdmMetrics,receivedSlots,selectWavelength,dot,cdmChannels,cdmSum,cdmDecision} from '../src/multiplexModel.ts';
import {linkTimes,completeBits,signalSegment,directionSchedule,serialization,captureWord,laneValue,PARALLEL_WORDS} from '../src/flowModel.ts';
import {ethernetLengths,ethernetSample,crc32,ipv4Sample,internetChecksum,binaryDivision,crcCodeword,xorBits,undetectedMask} from '../src/linkModel.ts';
import {crcTeachingScenes,crcWindow} from '../src/crcTeachingModel.ts';
import {SWITCH_HOSTS,SWITCH_MAC,BROADCAST_MAC,ageMacTable,seedMacTable,processLearningFrame,switchPorts,switchPort} from '../src/switchModel.ts';
import {SWITCH_STORY,STORY_TRANSACTIONS,STORY_MOTION_MS,STORY_READ_MS,STORY_START,storyState,advanceStory} from '../src/switchStoryModel.ts';
import {lessonStories,advanceLesson,lessonClockStart,LESSON_MOTION_MS,LESSON_READ_MS} from '../src/lessonStories.ts';
import {catalogLessons,searchCatalog,validCatalogSelection} from '../src/catalogModel.ts';
import {VLAN_DEFAULT,VLAN_HOSTS,hostVlan,vlanBroadcast,vlanStoryState} from '../src/vlanModel.ts';
import {STP_PRIORITIES,STP_SWITCHES,STP_LINKS,stpTree,stpPath,stpPriorities,stpRecovery,stpFloodRounds} from '../src/stpModel.ts';
import {channelAgreement,channelHash,channelModel,channelPreset,channelStoryConfig} from '../src/channelModel.ts';
import type {ChannelConfig} from '../src/channelModel.ts';
import {parseIPv4,formatIPv4,ipBits,prefixMask,subnetInfo,nextHop,ipPreset,split24} from '../src/ipModel.ts';
import {ipLessons,ipStories,ipQuestionSets} from '../src/ipLesson.ts';
import {OCTET_WEIGHTS,octetBits,andColumns,compareNetworks,addressRole} from '../src/ipTeachingModel.ts';
import {ARP_DEFAULT,ARP_HOSTS,ARP_BROADCAST,REMOTE_IP,arpExchange,arpSnapshot} from '../src/arpModel.ts';
import {ATTACKER,ATTACK_DEFAULT,arpAttack,attackSnapshot,inspectArpClaim} from '../src/arpAttackModel.ts';
import {ROUTING_DEFAULT,ROUTING_ENTRIES,longestPrefixLookup,routingLesson,routingPreset} from '../src/routingModel.ts';
import {STATIC_A,STATIC_B,STATIC_DEFAULT,STATIC_ROUTES,staticPreset,staticTables,staticExchange,staticFrame} from '../src/staticRouteModel.ts';
import {TRACE_DEFAULT,TRACE_IP,tracePreset,traceProbe,traceRun,traceFrame} from '../src/icmpModel.ts';
import {NAT_DEFAULT,NAT_PUBLIC,NAT_SERVER,NAT_CLIENT_IP,natPreset,natExchange,natFrame,allocatePat,reversePat,validNatPort} from '../src/natModel.ts';
import {STATIC_NAT_DEFAULT,STATIC_NAT_IP,STATIC_NAT_PHASES,staticNatInbound,staticNatOutbound,staticNatExchange,staticNatFrame,staticNatPreset} from '../src/staticNatModel.ts';
import {DYNAMIC_NAT_DEFAULT,DYNAMIC_NAT_PHASES,POOL_CLIENT_IP,POOL_ADDRESSES,allocateBasicNat,releaseBasicNat,translateBasicNat,dynamicNatRun,dynamicNatFrame,dynamicNatPreset} from '../src/dynamicNatModel.ts';
import {RIP_DEFAULT,RIP_NETWORKS,RIP_ROUTERS,RIP_PHASES,initialRipTables,ripMessage,ripLearningRound,ripRun,ripFrame,ripPreset,ripTrace} from '../src/ripModel.ts';

import {OSPF_DEFAULT,OSPF_ROUTERS,OSPF_LINKS,OSPF_LANS,OSPF_TARGET,OSPF_PHASES,ospfStart,ospfLsa,ospfInstallLsa,ospfFloodRound,ospfFlood,ospfSpf,ospfInstall,ospfLinkChange,ospfRun,ospfPreset,ospfFrame,ospfCost,ospfRouterId,ospfNeighbors} from '../src/ospfModel.ts';
import type {OspfDb,OspfRouter,OspfLink} from '../src/ospfModel.ts';
import {ospfSetup,ospfFaultCommands} from '../src/ospfCommands.ts';

test('OSPF begins with local Router-LSAs only after the simplified adjacency synchronization gate',()=>{
 const before=ospfStart(OSPF_DEFAULT,false),start=ospfStart(OSPF_DEFAULT);assert.ok(OSPF_ROUTERS.every(id=>Object.keys(before.dbs[id]).length===0));
 for(const id of OSPF_ROUTERS){assert.deepEqual(Object.keys(start.dbs[id]),[id]);assert.equal(start.dbs[id][id]?.version,1);assert.ok(start.ribs[id].every(route=>route.kind==='C'));}
 assert.equal(ospfFrame(ospfRun(OSPF_DEFAULT),4,1).state.dbs.R1.R1,undefined);
});
test('OSPF first wave receives only neighbor descriptions, preserving original authors and versions',()=>{
 const start=ospfStart(OSPF_DEFAULT),next=ospfFloodRound(start),db=next.state.dbs.R1;assert.deepEqual(Object.keys(db).sort(),['R1','R2','R3']);assert.equal(db.R4,undefined);assert.equal(db.R5,undefined);
 assert.deepEqual(db.R3,start.dbs.R3.R3);assert.notEqual(db.R3,start.dbs.R3.R3);assert.equal(ospfSpf(db,'R1').routes.some(row=>row.network===OSPF_TARGET),false);
 assert.ok(next.deliveries.every(message=>message.origins.length===1));
});
test('OSPF connected single area eventually has identical LSA content but different root routes',()=>{
 const run=ospfRun(OSPF_DEFAULT),canonical=(db:OspfDb)=>OSPF_ROUTERS.map(id=>db[id]);for(const id of OSPF_ROUTERS)assert.deepEqual(canonical(run.normal.dbs[id]),canonical(run.normal.dbs.R1));
 assert.equal(Object.keys(run.startup.states[2].dbs.R1).length,6);assert.notDeepEqual(run.normal.ribs.R1,run.normal.ribs.R5);
 assert.equal(run.normal.ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,7);assert.equal(run.normal.ribs.R5.find(row=>row.network===OSPF_TARGET)?.kind,'C');
});
test('OSPF Dijkstra snapshots settle R1 then R3 then R4 and compute LAN cost separately',()=>{
 const run=ospfRun(OSPF_DEFAULT),spf=ospfSpf(run.normal.dbs.R1,'R1');assert.deepEqual(spf.steps.map(step=>step.picked),[null,'R1','R3','R4','R5','R8','R2','R7','R6']);
 assert.deepEqual(spf.steps[1].distance,{R1:0,R2:10,R3:2,R4:null,R5:null,R6:null,R7:null,R8:null});assert.equal(spf.steps[2].distance.R4,4);assert.equal(spf.steps[3].distance.R5,6);
 assert.equal(spf.routes.find(row=>row.network===OSPF_TARGET)?.cost,7);assert.deepEqual(spf.routes.find(row=>row.network===OSPF_TARGET)?.next,['R3']);
});
test('OSPF SPF optimizes root-to-node paths rather than the edge sum of a minimum spanning tree',()=>{
 const db:OspfDb={R1:{origin:'R1',version:1,links:[{to:'R2',cost:2},{to:'R3',cost:2}],stubs:[]},R2:{origin:'R2',version:1,links:[{to:'R1',cost:2},{to:'R3',cost:1}],stubs:[]},R3:{origin:'R3',version:1,links:[{to:'R1',cost:2},{to:'R2',cost:1}],stubs:[]}};
 const spf=ospfSpf(db,'R1');assert.equal(spf.tree.R2,'R1');assert.equal(spf.tree.R3,'R1');assert.equal(spf.distance.R3,2);
});
test('OSPF floods can update every LSDB without prematurely installing new forwarding routes',()=>{
 const run=ospfRun(OSPF_DEFAULT);assert.equal(run.fault.final.dbs.R1.R3?.version,2);assert.equal(run.fault.final.dbs.R1.R4?.version,2);
 assert.equal(run.fault.final.ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,7);assert.equal(ospfInstall(run.fault.final).ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,21);
});
test('OSPF failure first changes the two endpoint descriptions and selected local next hops',()=>{
 const run=ospfRun(OSPF_DEFAULT);assert.equal(run.detected.dbs.R3.R3?.version,2);assert.equal(run.detected.dbs.R4.R4?.version,2);assert.equal(run.detected.dbs.R1.R3?.version,1);
 assert.equal(run.detected.ribs.R3.some(row=>row.network===OSPF_TARGET),false);assert.equal(run.detected.ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,7);
 assert.deepEqual(run.probe.nodes,['A','R1','R3']);assert.equal(run.probe.delivered,false);assert.equal(run.probe.stop,'R3');
});
test('OSPF accepts only newer teaching LSA versions, never overwriting them with old or duplicate copies',()=>{
 const original=ospfLsa(OSPF_DEFAULT,'R3',[],1),fresh=ospfLsa(OSPF_DEFAULT,'R3',['34'],2),db=ospfInstallLsa({R3:original},fresh);
 assert.deepEqual(ospfInstallLsa(db,original),db);assert.deepEqual(ospfInstallLsa(db,fresh),db);assert.equal(db.R3?.links.some(link=>link.to==='R4'),false);
 assert.equal(original.version,1);assert.equal(original.links.some(link=>link.to==='R4'),true);
});
test('OSPF ignores a one-sided stale link description when constructing the SPF graph',()=>{
 const run=ospfRun(OSPF_DEFAULT),db=ospfInstallLsa(run.normal.dbs.R1,ospfLsa(OSPF_DEFAULT,'R3',['34'],2));
 assert.equal(db.R4?.links.some(link=>link.to==='R3'),true);assert.equal(db.R3?.links.some(link=>link.to==='R4'),false);assert.equal(ospfSpf(db,'R1').routes.find(row=>row.network===OSPF_TARGET)?.cost,21);
});
test('OSPF unequal and equal cost controls select correct next hops without duplicating user packets',()=>{
 const weighted=ospfRun(OSPF_DEFAULT),upper=ospfRun(ospfPreset('upper')),equal=ospfRun(ospfPreset('equal'));
 assert.deepEqual(weighted.before.request.nodes,['A','R1','R3','R4','R5','B']);assert.equal(upper.normal.ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,3);
 assert.deepEqual(upper.before.request.nodes,['A','R1','R2','R5','B']);assert.deepEqual(equal.normal.ribs.R1.find(row=>row.network===OSPF_TARGET)?.next,['R2','R3']);
 assert.equal(equal.before.request.nodes.filter(id=>id==='B').length,1);assert.equal(equal.before.reply?.delivered,true);
});
test('OSPF server isolation keeps local C but no end-to-end request or fabricated corresponding reply',()=>{
 const run=ospfRun(ospfPreset('isolated'));assert.equal(run.changed.ribs.R1.some(row=>row.network===OSPF_TARGET),false);assert.equal(run.changed.ribs.R5.find(row=>row.network===OSPF_TARGET)?.kind,'C');assert.equal(run.after.reply,null);
 assert.equal(run.changed.dbs.R1.R5?.version,1);assert.equal(run.changed.dbs.R5.R5?.version,2);assert.deepEqual(ospfFrame(run,22,1).packet,[]);assert.equal(ospfFrame(run,22,1).afterDone,false);
});
test('OSPF recovery creates fresh local descriptions before remote shortest-route installation',()=>{
 const run=ospfRun(OSPF_DEFAULT);assert.equal(run.restored.dbs.R3.R3?.version,3);assert.equal(run.restored.dbs.R1.R3?.version,2);assert.equal(run.restored.ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,21);
 assert.equal(run.repaired.ribs.R1.find(row=>row.network===OSPF_TARGET)?.cost,7);assert.deepEqual(run.recovery.request.nodes,run.before.request.nodes);assert.equal(run.recovery.reply?.delivered,true);
});
test('OSPF all 512 partitions under four cost settings match independent Floyd-Warshall distances and equal first hops',()=>{
 // Independent graph oracle for tests only. Production SPF uses a selected local LSDB after neighbor flooding.
 for(const costs of [[10,2,4],[1,2,1],[3,2,4],[50,1,2]])for(let mask=0;mask<812;mask++){
  const config={upper:costs[0],lower:costs[1],bridge:costs[2],cuts:OSPF_LINKS.filter((_,i)=>mask&(1<<i)).map(link=>link.id)},run=ospfRun(config),d=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>i===j?0:Infinity));
  for(const link of OSPF_LINKS)if(!config.cuts.includes(link.id)){const a=OSPF_ROUTERS.indexOf(link.a),b=OSPF_ROUTERS.indexOf(link.b);d[a][b]=d[b][a]=ospfCost(config,link.id);}
  for(let k=0;k<8;k++)for(let i=0;i<8;i++)for(let j=0;j<8;j++)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
  for(const id of OSPF_ROUTERS){const i=OSPF_ROUTERS.indexOf(id);for(const lan of OSPF_LANS){const j=OSPF_ROUTERS.indexOf(lan.owner),row=run.changed.ribs[id].find(route=>route.network===lan.network);
   if(id===lan.owner){assert.equal(row?.kind,'C');continue;}if(!Number.isFinite(d[i][j])){assert.equal(row,undefined);continue;}
   assert.equal(row?.cost,d[i][j]+1,JSON.stringify(config)+' '+id+' '+lan.network);
   const expected=ospfNeighbors(config.cuts,id).filter(n=>ospfCost(config,n.link)+d[OSPF_ROUTERS.indexOf(n.id)][j]===d[i][j]).map(n=>n.id).sort();assert.deepEqual(row?.next,expected);
  }}
  assert.equal(run.after.request.delivered,Number.isFinite(d[0][4]));assert.equal(!!run.after.reply?.delivered,run.after.request.delivered);assert.equal(run.recovery.reply?.delivered,true);
 }
});
test('OSPF operations preserve old snapshots and empty-fault controls do not invent version changes',()=>{
 const start=ospfStart(OSPF_DEFAULT),before=JSON.stringify(start);ospfFlood(start);ospfInstall(start);assert.equal(JSON.stringify(start),before);
 const run=ospfRun({...OSPF_DEFAULT,cuts:[]});for(const id of OSPF_ROUTERS)assert.equal(run.detected.dbs[id][id]?.version,1);assert.deepEqual(run.after.request,run.before.request);
 const initial=JSON.stringify(run.normal);const changed=ospfLinkChange(run.normal,OSPF_DEFAULT,['34']);changed.dbs.R3.R3!.version=99;assert.equal(JSON.stringify(run.normal),initial);
});
test('OSPF receipts follow completed packets, rewinding restores early state, and inputs are validated',()=>{
 const run=ospfRun(OSPF_DEFAULT);for(const [phase,key] of [[14,'beforeDone'],[21,'afterRequest'],[22,'afterDone'],[27,'repairDone']] as const){assert.equal(ospfFrame(run,phase,.99)[key],false);assert.equal(ospfFrame(run,phase,1)[key],true);}
 assert.equal(ospfFrame(run,0,1).repairDone,false);assert.equal(Object.keys(ospfFrame(run,0,1).state.dbs.R1).length,0);
 for(const upper of [0,51,1.5,NaN])assert.throws(()=>ospfRun({...OSPF_DEFAULT,upper}),RangeError);assert.throws(()=>ospfRun({...OSPF_DEFAULT,cuts:['34','34']}),RangeError);assert.throws(()=>ospfRun({...OSPF_DEFAULT,cuts:['99' as OspfLink]}),RangeError);
 for(const stage of [-1,28,.5])assert.throws(()=>ospfFrame(run,stage,1),RangeError);assert.throws(()=>ospfFrame(run,1,Infinity),RangeError);
});
test('OSPF classroom entry contains 28 scenes, ten questions and a distinct searchable route',()=>{
 assert.equal(OSPF_PHASES.length,28);assert.equal(lessonStories['routing/ospf'].scenes.length,28);assert.equal(quizBank['routing/ospf'].length,10);assert.equal(routingSuite.lessons.length,6);
 assert.ok(searchCatalog('Dijkstra').some(row=>row.key==='routing/ospf'));assert.ok(catalogLessons.some(row=>row.key==='routing/ospf'&&row.href==='#/network/routing/ospf'&&row.layer===2));assert.equal(lessonStories['routing/rip-campus'].scenes.length,24);
});
test('OSPF PT configuration uses local wildcard interfaces, unique IDs, explicit symmetric cost and passive LANs',()=>{
 assert.equal(new Set(OSPF_ROUTERS.map(ospfRouterId)).size,8);
 for(const id of OSPF_ROUTERS){const code=ospfSetup(id,OSPF_DEFAULT),links=OSPF_LINKS.filter(link=>link.a===id||link.b===id);assert.ok(code.includes('ip routing'));assert.ok(code.includes('router ospf 1\n router-id '+ospfRouterId(id)));assert.equal(code.includes('router rip'),false);assert.equal(code.split('ip ospf network point-to-point').length-1,links.length);
  for(const link of links){assert.ok(code.includes('network '+link.network.split('/')[0]+' 0.0.0.3 area 0'));assert.ok(code.includes('ip ospf cost '+ospfCost(OSPF_DEFAULT,link.id)+'\n'));}
  for(const lan of OSPF_LANS)assert.equal(code.includes('network '+lan.network.split('/')[0]+' 0.0.0.255 area 0'),lan.owner===id);
  assert.equal(code.includes('passive-interface gigabitEthernet 0/2'),OSPF_LANS.some(lan=>lan.owner===id));
 }
});
test('OSPF PT faults are confined to selected incident interconnects and recovery reverses those ports',()=>{
 assert.equal(ospfFaultCommands('R1',OSPF_DEFAULT),null);assert.equal(ospfFaultCommands('R3',OSPF_DEFAULT),'configure terminal\ninterface gigabitEthernet 0/1\n shutdown\nexit\nend');
 assert.equal(ospfFaultCommands('R4',OSPF_DEFAULT,true),'configure terminal\ninterface gigabitEthernet 0/0\n no shutdown\nexit\nend');assert.equal(ospfFaultCommands('R3',{...OSPF_DEFAULT,cuts:[]}),null);
});


import {CAMPUS_DEFAULT,CAMPUS_ROUTERS,CAMPUS_LINKS,CAMPUS_LANS,CAMPUS_TARGET,CAMPUS_PHASES,campusInitial,campusRound,campusNeighbors,campusCandidates,campusConverge,campusLinkEvent,campusTrace,campusRun,campusPreset,campusFrame} from '../src/ripCampusModel.ts';
import type {CampusRouter,CampusLinkId,CampusState} from '../src/ripCampusModel.ts';
import {campusSetup,campusFaultCommands} from '../src/ripCampusCommands.ts';

test('campus RIP starts with five local views, three LANs and five separate routed interconnects',()=>{
 const state=campusInitial();assert.equal(CAMPUS_ROUTERS.length,5);assert.equal(CAMPUS_LANS.length,3);assert.equal(CAMPUS_LINKS.length,5);
 assert.ok(Object.values(state.tables).every(rows=>rows.every(row=>row.kind==='C'&&row.hops===0&&row.via===null)));
 assert.equal(state.tables.R1.some(row=>row.network===CAMPUS_TARGET),false);assert.equal(state.tables.R5.find(row=>row.network===CAMPUS_TARGET)?.kind,'C');
 assert.deepEqual(campusTrace(state,'B').nodes,['A','R1']);
});
test('campus first round learns B only at adjacent R2 and R4 without same-round cascading',()=>{
 const state=campusRound(campusInitial());
 assert.equal(state.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.hops,1);assert.equal(state.tables.R4.find(row=>row.network===CAMPUS_TARGET)?.hops,1);
 for(const id of ['R1','R3'] as const)assert.equal(state.tables[id].some(row=>row.network===CAMPUS_TARGET),false);
});
test('campus second round exposes unequal two- and three-hop candidates at R1',()=>{
 const state=campusRound(campusRound(campusInitial())),row=state.tables.R1.find(row=>row.network===CAMPUS_TARGET)!;
 assert.equal(row.hops,2);assert.equal(row.via,'R2');assert.equal(row.nextHop,'10.0.12.2');assert.equal(row.port,'G0/0');
 assert.deepEqual(campusCandidates(state,'R1',CAMPUS_TARGET).map(item=>[item.id,item.candidate]),[['R2',2],['R3',3]]);
});
test('campus stable normal paths use upper direction and separate return-prefix records',()=>{
 const run=campusRun(CAMPUS_DEFAULT);assert.equal(run.learning.stable,true);assert.equal(run.learning.rounds,3);
 assert.ok(Object.values(run.learning.final.tables).every(rows=>rows.length===8));
 assert.deepEqual(run.before.request.nodes,['A','R1','R2','R5','B']);assert.deepEqual(run.before.reply?.nodes,['B','R5','R2','R1','A']);
 assert.equal(run.learning.final.tables.R5.find(row=>row.network==='192.168.10.0/24')?.nextHop,'10.0.25.1');
});
test('campus link failure invalidates endpoint-selected routes while remote R1 retains stale knowledge',()=>{
 const run=campusRun(CAMPUS_DEFAULT);
 assert.equal(run.detected.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.hops,16);
 assert.equal(run.detected.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.hops,2);
 assert.equal(run.detected.tables.R5.find(row=>row.network==='192.168.10.0/24')?.hops,16);
 assert.deepEqual(run.probe.nodes,['A','R1','R2']);assert.equal(run.probe.delivered,false);assert.equal(run.probe.stop,'R2');
 assert.equal(campusNeighbors(run.detected,'R2').some(row=>row.id==='R5'),false);
});
test('campus accepts a larger valid replacement then propagates the newly learned detour',()=>{
 const run=campusRun(CAMPUS_DEFAULT),first=run.changed.states[1],second=run.changed.states[2];
 assert.equal(first.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.hops,3);assert.equal(first.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.via,'R3');
 assert.equal(first.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.hops,16);
 assert.equal(second.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.hops,4);assert.equal(second.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.via,'R1');
 assert.deepEqual(run.after.request.nodes,['A','R1','R3','R4','R5','B']);assert.deepEqual(run.after.reply?.nodes,['B','R5','R4','R3','R1','A']);
});
test('campus poison reverse makes a learned-back route unusable without declaring sender unreachable',()=>{
 const run=campusRun(CAMPUS_DEFAULT),state=run.changed.final,candidate=campusCandidates(state,'R1',CAMPUS_TARGET).find(row=>row.id==='R2')!;
 assert.equal(candidate.known,4);assert.equal(candidate.reverse,true);assert.equal(candidate.advertised,16);assert.equal(candidate.candidate,16);assert.equal(candidate.usable,false);
 assert.equal(state.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.hops,4);
});
test('campus complete server isolation keeps R5 connected B but creates no successful request or reply',()=>{
 const run=campusRun(campusPreset('isolated'));
 assert.equal(run.changed.final.tables.R5.find(row=>row.network===CAMPUS_TARGET)?.kind,'C');
 for(const id of ['R1','R2','R3','R4'] as const)assert.equal(run.changed.final.tables[id].find(row=>row.network===CAMPUS_TARGET)?.hops,16);
 assert.equal(run.after.request.delivered,false);assert.deepEqual(run.after.request.nodes,['A','R1']);assert.equal(run.after.reply,null);
 assert.equal(campusFrame(run,20,1).afterComplete,false);assert.deepEqual(campusFrame(run,20,1).packet,[]);
});
test('campus lower-branch failure and no-failure controls retain the chosen upper route',()=>{
 for(const preset of ['lower','intact'] as const){const run=campusRun(campusPreset(preset));assert.equal(run.probe.delivered,true);assert.equal(run.after.request.delivered,true);assert.equal(run.changed.final.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.hops,2);assert.deepEqual(run.after.request.nodes,run.before.request.nodes);}
});
test('campus repair restores local connectivity before remote R1 learns the shorter route again',()=>{
 const run=campusRun(CAMPUS_DEFAULT);assert.equal(run.restored.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.hops,3);
 assert.equal(run.restored.tables.R2.find(row=>row.network==='10.0.25.0/30')?.kind,'C');
 assert.equal(run.recovery.final.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.hops,2);assert.deepEqual(run.repaired.request.nodes,run.before.request.nodes);
});
test('campus rounds, events and convergence preserve prior snapshots and connected priority',()=>{
 const start=campusInitial(),before=JSON.stringify(start);campusRound(start);const stable=campusConverge(start);campusLinkEvent(stable.final,['25']);assert.equal(JSON.stringify(start),before);
 const stableBefore=JSON.stringify(stable.final),next=campusRound(stable.final);next.tables.R1[0].hops=15;assert.equal(JSON.stringify(stable.final),stableBefore);
 for(const id of CAMPUS_ROUTERS)for(const local of start.tables[id])assert.deepEqual(stable.final.tables[id].find(row=>row.network===local.network),local);
});
test('campus all 32 failure subsets converge to independently verified graph distances for every prefix',()=>{
 // BFS is a test oracle only. Production learning uses previous neighbor snapshots, not this graph search.
 const distance=(state:CampusState,start:CampusRouter,goals:CampusRouter[])=>{const queue:[CampusRouter,number][]=[[start,0]],seen=new Set<CampusRouter>();while(queue.length){const [id,n]=queue.shift()!;if(seen.has(id))continue;seen.add(id);if(goals.includes(id))return n;for(const neighbor of campusNeighbors(state,id))queue.push([neighbor.id,n+1]);}return 16;};
 for(let mask=0;mask<32;mask++){
  const cuts=CAMPUS_LINKS.filter((_,i)=>mask&(1<<i)).map(link=>link.id),run=campusRun({cuts}),state=run.changed.final;
  assert.equal(run.changed.stable,true);assert.deepEqual(campusRound(state),state);
  for(const id of CAMPUS_ROUTERS){
   for(const lan of CAMPUS_LANS)assert.equal(state.tables[id].find(row=>row.network===lan.network)?.hops??16,distance(state,id,[lan.owner]),mask+' '+id+' '+lan.network);
   for(const link of CAMPUS_LINKS)assert.equal(state.tables[id].find(row=>row.network===link.network)?.hops??16,distance(state,id,cuts.includes(link.id)?[]:[link.a,link.b]),mask+' '+id+' '+link.network);
  }
  assert.equal(run.after.request.delivered,distance(state,'R1',['R5'])<16);assert.equal(!!run.after.reply?.delivered,run.after.request.delivered);
  assert.equal(run.recovery.final.tables.R1.find(row=>row.network===CAMPUS_TARGET)?.hops,2);assert.equal(run.repaired.reply?.delivered,true);
 }
});
test('campus successful traces traverse only live physical neighbors and never forward using distance 16',()=>{
 for(let mask=0;mask<32;mask++){const run=campusRun({cuts:CAMPUS_LINKS.filter((_,i)=>mask&(1<<i)).map(link=>link.id)});
  for(const target of ['A','B'] as const){const trace=campusTrace(run.changed.final,target),switches=trace.nodes.filter(node=>CAMPUS_ROUTERS.includes(node as CampusRouter)) as CampusRouter[];
   for(let i=0;i<switches.length-1;i++)assert.ok(campusNeighbors(run.changed.final,switches[i]).some(neighbor=>neighbor.id===switches[i+1]));
   if(trace.delivered)for(const id of switches)assert.ok(run.changed.final.tables[id].find(row=>row.network===('B'===target?CAMPUS_TARGET:'192.168.10.0/24'))!.hops<16);
  }
 }
});
test('campus phase snapshots and receipt flags follow packet completion and reset on rewind',()=>{
 const run=campusRun(CAMPUS_DEFAULT);assert.equal(CAMPUS_PHASES.length,24);
 assert.equal(campusFrame(run,4,.5).state.tables.R2.some(row=>row.network===CAMPUS_TARGET),false);assert.equal(campusFrame(run,4,.6).state.tables.R2.find(row=>row.network===CAMPUS_TARGET)?.hops,1);
 assert.equal(campusFrame(run,12,.5).state.down.length,0);assert.deepEqual(campusFrame(run,12,.6).state.down,['25']);
 assert.equal(campusFrame(run,13,.9).stop,null);assert.equal(campusFrame(run,13,1).stop,'R2');
 for(const [phase,key] of [[11,'beforeComplete'],[19,'afterRequest'],[20,'afterComplete'],[23,'repairedComplete']] as const){assert.equal(campusFrame(run,phase,.99)[key],false);assert.equal(campusFrame(run,phase,1)[key],true);}
 const rewind=campusFrame(run,0,1);assert.equal(rewind.beforeComplete,false);assert.equal(rewind.afterRequest,false);assert.equal(rewind.repairedComplete,false);assert.equal(rewind.state.tables.R1.some(row=>row.network===CAMPUS_TARGET),false);
});
test('campus rejects invalid link sets and stages rather than inventing a valid scenario',()=>{
 assert.throws(()=>campusLinkEvent(campusInitial(),['25','25']),RangeError);assert.throws(()=>campusLinkEvent(campusInitial(),['99' as CampusLinkId]),RangeError);
 const run=campusRun(CAMPUS_DEFAULT);for(const stage of [-1,24,.5])assert.throws(()=>campusFrame(run,stage,1),RangeError);assert.throws(()=>campusFrame(run,0,NaN),RangeError);
 assert.equal(campusFrame(run,0,-1).progress,0);assert.equal(campusFrame(run,0,2).progress,1);
});
test('campus course entry has its own 24-scene story, ten questions and searchable five-layer route',()=>{
 const story=lessonStories['routing/rip-campus'];assert.equal(story.scenes.length,24);assert.equal(quizBank['routing/rip-campus'].length,10);
 assert.equal(routingSuite.lessons.length,6);assert.ok(catalogLessons.some(lesson=>lesson.key==='routing/rip-campus'&&lesson.href==='#/network/routing/rip-campus'&&lesson.layer===2));
 assert.ok(searchCatalog('多路由器').some(lesson=>lesson.key==='routing/rip-campus'));assert.equal(lessonStories['routing/rip'].scenes.length,18);
});
test('campus PT setup contains all and only device-local addresses with routed ports and RIPv2',()=>{
 for(const id of CAMPUS_ROUTERS){const commands=campusSetup(id);assert.ok(commands.includes('ip routing\n'));assert.ok(commands.includes('router rip\n version 2\n no auto-summary\n network 10.0.0.0'));
  const locals=CAMPUS_LINKS.filter(link=>link.a===id||link.b===id);for(const link of locals){const ip=link.a===id?link.aIp:link.bIp;assert.ok(commands.includes('ip address '+ip+' 255.255.255.252'));}
  assert.equal(commands.includes('no switchport'),false);
  for(const lan of CAMPUS_LANS)assert.equal(commands.includes(' network '+lan.network.split('/')[0]+'\n'),lan.owner===id);
 }
});
test('campus PT failure and recovery commands are bounded to selected incident interfaces',()=>{
 assert.equal(campusFaultCommands('R1',['25']),null);assert.equal(campusFaultCommands('R2',[]),null);
 assert.equal(campusFaultCommands('R2',['25']),'configure terminal\ninterface gigabitEthernet 0/1\n shutdown\nexit\nend');
 assert.equal(campusFaultCommands('R5',['25','45'],true),'configure terminal\ninterface gigabitEthernet 0/0\n no shutdown\nexit\ninterface gigabitEthernet 0/1\n no shutdown\nexit\nend');
});


test('RIP starts with only local connected routes, not prefilled remote LAN records',()=>{
 const initial=initialRipTables();assert.ok(Object.values(initial).every(rows=>rows.length===2&&rows.every(row=>row.kind==='C'&&row.via===null)));
 assert.equal(initial.R1.some(row=>row.network===RIP_NETWORKS.B),false);assert.equal(initial.R3.some(row=>row.network===RIP_NETWORKS.A),false);
 assert.equal(ripTrace(initial,'B').delivered,false);assert.deepEqual(ripTrace(initial,'B').nodes,['A','R1']);
});
test('the first synchronous RIP round learns only what neighbors knew before this round',()=>{
 const run=ripRun(RIP_DEFAULT),r2B=run.first.R2.find(row=>row.network===RIP_NETWORKS.B)!;
 assert.equal(r2B.distance,1);assert.equal(r2B.via,'10.0.23.2');assert.equal(r2B.from,'R3');assert.equal(r2B.port,'G0/1');
 assert.equal(run.first.R1.some(row=>row.network===RIP_NETWORKS.B),false);assert.equal(run.first.R3.some(row=>row.network===RIP_NETWORKS.A),false);
 assert.equal(run.first.R2.find(row=>row.network===RIP_NETWORKS.A)?.distance,1);
});
test('the second RIP round learns two-hop LAN paths and a third round is stable in the fixed chain',()=>{
 const run=ripRun(RIP_DEFAULT),r1B=run.second.R1.find(row=>row.network===RIP_NETWORKS.B)!,r3A=run.second.R3.find(row=>row.network===RIP_NETWORKS.A)!;
 assert.equal(r1B.distance,2);assert.equal(r1B.via,'10.0.12.2');assert.equal(r1B.port,'G0/1');
 assert.equal(r3A.distance,2);assert.equal(r3A.via,'10.0.23.1');assert.equal(r3A.port,'G0/0');
 assert.ok(Object.values(run.second).every(rows=>rows.length===4));assert.deepEqual(ripLearningRound(run.second,RIP_DEFAULT),run.second);
});
test('RIP propagation generates a different neighbor message with a new sender and adjacent next hop',()=>{
 const run=ripRun(RIP_DEFAULT);
 assert.equal(run.firstMessage.sender,'R3');assert.equal(run.firstMessage.receiver,'R2');assert.equal(run.firstMessage.candidate,1);
 assert.equal(run.nextMessage.sender,'R2');assert.equal(run.nextMessage.receiver,'R1');assert.equal(run.nextMessage.candidate,2);
 assert.equal(run.nextMessage.via,'10.0.12.2');assert.notEqual(run.nextMessage.via,run.firstMessage.via);
 assert.throws(()=>ripMessage(run.initial,'R3','R1',RIP_NETWORKS.B,RIP_DEFAULT),RangeError);
});
test('not enabling R2 RIP from startup preserves connected forwarding state but prevents remote exchange',()=>{
 const run=ripRun(ripPreset('middle-off'));
 assert.deepEqual(run.final,run.initial);assert.equal(run.firstMessage.sent,true);assert.equal(run.firstMessage.listened,false);
 assert.equal(run.nextMessage.sent,false);assert.equal(run.outbound.delivered,false);assert.equal(run.inbound,null);
 assert.equal(ripFrame(run,17,1).requestAtB,false);assert.equal(ripFrame(run,17,1).replyAtA,false);assert.deepEqual(ripFrame(run,17,1).packet,[]);
});
test('omitting B advertisement keeps R3 connected B while allowing the opposite A direction to be learned',()=>{
 const run=ripRun(ripPreset('omitted'));
 assert.equal(run.final.R3.find(row=>row.network===RIP_NETWORKS.B)?.kind,'C');
 assert.equal(run.final.R1.some(row=>row.network===RIP_NETWORKS.B),false);assert.equal(run.final.R2.some(row=>row.network===RIP_NETWORKS.B),false);
 assert.equal(run.final.R3.find(row=>row.network===RIP_NETWORKS.A)?.distance,2);assert.equal(run.firstMessage.advertised,false);
 assert.equal(run.outbound.delivered,false);assert.equal(run.inbound,null);
});
test('freezing at the first wave does not install future second-wave entries or invent a successful ping',()=>{
 const run=ripRun(ripPreset('first-wave'));
 assert.deepEqual(run.final,run.first);assert.equal(run.second.R1.some(row=>row.network===RIP_NETWORKS.B),true);
 const end=ripFrame(run,17,1);assert.equal(end.r1KnowsB,false);assert.equal(end.r3KnowsA,false);assert.equal(end.requestAtB,false);assert.equal(end.replyAtA,false);
 assert.equal(ripFrame(run,6,1).control,null);assert.equal(end.stoppedAt,'R1');
});
test('RIP learning copies snapshots, preserves connected priority and does not advertise a learned route back to its source',()=>{
 const initial=initialRipTables(),before=JSON.stringify(initial),first=ripLearningRound(initial,RIP_DEFAULT),run=ripRun(RIP_DEFAULT);
 assert.equal(JSON.stringify(initial),before);assert.equal(first.R2.find(row=>row.network===RIP_NETWORKS.right)?.kind,'C');
 const reflected=ripMessage(first,'R2','R3',RIP_NETWORKS.B,RIP_DEFAULT);assert.equal(reflected.advertised,false);
 const snapshots=JSON.stringify(run.initial);ripFrame(run,10,1).tables.R1[0].distance=15;assert.equal(JSON.stringify(run.initial),snapshots);
});
test('RIP distance sixteen is unreachable and is not installed as a new usable route',()=>{
 const tables=initialRipTables();tables.R2.push({network:RIP_NETWORKS.B,kind:'R',distance:15,via:'10.0.23.2',from:'R3',port:'G0/1'});
 const message=ripMessage(tables,'R2','R1',RIP_NETWORKS.B,RIP_DEFAULT);assert.equal(message.candidate,16);assert.equal(message.accepted,false);
 assert.equal(ripLearningRound(tables,RIP_DEFAULT).R1.some(row=>row.network===RIP_NETWORKS.B),false);
});
test('RIP table entries appear only after receipt processing and rewinding restores earlier knowledge',()=>{
 const run=ripRun(RIP_DEFAULT),hasB=(phase:number,p:number)=>ripFrame(run,phase,p).tables.R2.some(row=>row.network===RIP_NETWORKS.B);
 assert.equal(hasB(3,1),false);assert.equal(hasB(4,.59),false);assert.equal(hasB(4,.6),true);
 assert.equal(ripFrame(run,7,.59).r1KnowsB,false);assert.equal(ripFrame(run,7,.6).r1KnowsB,true);
 assert.equal(ripFrame(run,9,.59).r3KnowsA,false);assert.equal(ripFrame(run,9,.6).r3KnowsA,true);
 assert.equal(ripFrame(run,0,1).r1KnowsB,false);assert.equal(ripFrame(run,0,1).tables.R1.length,2);
});
test('RIP learned routes drive a complete new request and reply with receipts only at delivery stages',()=>{
 const run=ripRun(RIP_DEFAULT);
 assert.deepEqual(run.outbound.nodes,['A','R1','R2','R3','B']);assert.deepEqual(run.inbound?.nodes,['B','R3','R2','R1','A']);
 assert.equal(ripFrame(run,10,1).requestAtB,false);assert.equal(ripFrame(run,14,.99).requestAtB,false);assert.equal(ripFrame(run,14,1).requestAtB,true);
 assert.equal(ripFrame(run,16,1).replyAtA,false);assert.equal(ripFrame(run,17,.99).replyAtA,false);assert.equal(ripFrame(run,17,1).replyAtA,true);
 assert.deepEqual(ripFrame(run,12,1).packet,['R1','R2']);assert.deepEqual(ripFrame(run,13,1).packet,['R2','R3']);
});
test('all eight RIP startup and observation conditions preserve learning causality and data delivery',()=>{
 for(const r2Enabled of [false,true])for(const advertiseB of [false,true])for(const waves of [1,2] as const){
  const config={r2Enabled,advertiseB,waves},before=JSON.stringify(config),run=ripRun(config),success=r2Enabled&&advertiseB&&waves===2;
  assert.equal(run.outbound.delivered,success);assert.equal(!!run.inbound?.delivered,success);assert.equal(JSON.stringify(config),before);
  for(let phase=0;phase<18;phase++)for(const p of [0,.59,.6,.99,1]){
   const frame=ripFrame(run,phase,p);
   assert.equal(frame.requestAtB,success&&(phase>14||phase===14&&p===1));assert.equal(frame.replyAtA,success&&phase===17&&p===1);
   if(frame.r1KnowsB)assert.ok(success&&(phase>7||phase===7&&p>=.6));
   if(frame.r3KnowsA)assert.ok(r2Enabled&&waves===2&&(phase>9||phase===9&&p>=.6));
   for(const router of RIP_ROUTERS)assert.equal(new Set(frame.tables[router].map(row=>row.network)).size,frame.tables[router].length);
   if(!success&&phase>=15)assert.deepEqual(frame.packet,[]);
  }
 }
});
test('RIP has a separate searchable eighteen-scene entry with eight questions and validates its observation inputs',()=>{
 assert.equal(searchCatalog('RIPv2')[0]?.href,'#/network/routing/rip');assert.equal(lessonStories['routing/rip'].scenes.length,18);
 assert.equal(RIP_PHASES.length,18);assert.equal(quizBank['routing/rip'].length,8);
 assert.throws(()=>ripRun({...RIP_DEFAULT,waves:3 as 1}),RangeError);
 for(const phase of [-1,18,1.5,NaN])assert.throws(()=>ripFrame(ripRun(RIP_DEFAULT),phase,1),RangeError);
 assert.throws(()=>ripFrame(ripRun(RIP_DEFAULT),0,Infinity),RangeError);
});

test('a configured dynamic pool starts free and creates mappings only at each allocation stage',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT);
 for(const phase of [0,1,2]){assert.equal(dynamicNatFrame(run,phase,1).table.length,0);assert.equal(dynamicNatFrame(run,phase,1).free.length,2);}
 assert.equal(dynamicNatFrame(run,3,.54).table.length,0);assert.equal(dynamicNatFrame(run,3,.55).table.length,1);
 assert.equal(dynamicNatFrame(run,6,.54).table.length,1);assert.equal(dynamicNatFrame(run,6,.55).table.length,2);
 assert.equal(dynamicNatFrame(run,3,1).header?.source.ip,POOL_CLIENT_IP.A);
 assert.equal(dynamicNatFrame(run,4,0).header?.source.ip,POOL_ADDRESSES[0]);
});
test('dynamic one-to-one NAT assigns different complete IPs and preserves identical client TCP ports',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT);
 assert.equal(run.a.binding?.outside,POOL_ADDRESSES[0]);assert.equal(run.b.binding?.outside,POOL_ADDRESSES[1]);
 assert.notEqual(run.aOut?.source.ip,run.bOut?.source.ip);assert.equal(run.aOut?.source.port,52000);assert.equal(run.bOut?.source.port,52000);
 assert.deepEqual(run.aOut?.destination,run.aRequest.destination);assert.deepEqual(run.bOut?.destination,run.bRequest.destination);
});
test('dynamic basic binding reuse depends on internal IP and does not allocate another IP for a different TCP port',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT),before=JSON.stringify(run.a.table),reused=allocateBasicNat(run.a.table,'A',run.pool);
 assert.equal(reused.reason,'reused');assert.equal(reused.table.length,1);assert.equal(reused.binding?.outside,run.a.binding?.outside);
 for(const port of [1,53000,65535]){
  const original={...run.aRequest,source:{...run.aRequest.source,port}},out=translateBasicNat(original,run.a.table,'outbound')!;
  assert.equal(out.source.ip,POOL_ADDRESSES[0]);assert.equal(out.source.port,port);assert.deepEqual(out.destination,original.destination);
 }
 assert.equal(JSON.stringify(run.a.table),before);
});
test('pool exhaustion blocks a new C allocation without stealing A or B mappings or fabricating C traffic',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT),frame=dynamicNatFrame(run,9,1);
 assert.equal(run.firstC.reason,'exhausted');assert.equal(run.firstC.binding,null);assert.equal(run.firstCOut,null);
 assert.deepEqual(run.firstC.table,run.b.table);assert.equal(frame.free.length,0);assert.equal(frame.blocked,'C');
 assert.deepEqual(frame.path,['R1']);assert.equal(frame.firstCAtServer,false);
 assert.equal(dynamicNatFrame(run,10,1).client,'A');assert.equal(dynamicNatFrame(run,11,1).aReceived,true);
});
test('A inbound restoration changes only its destination IP before release and does not use B mapping',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT);
 assert.equal(run.aReply?.destination.ip,POOL_ADDRESSES[0]);assert.equal(run.aRestored?.destination.ip,POOL_CLIENT_IP.A);
 assert.equal(run.aRestored?.destination.port,52000);assert.deepEqual(run.aRestored?.source,run.aReply?.source);
 assert.equal(dynamicNatFrame(run,11,.54).header?.destination.ip,POOL_ADDRESSES[0]);
 assert.equal(dynamicNatFrame(run,11,.55).header?.destination.ip,POOL_CLIENT_IP.A);
 assert.equal(dynamicNatFrame(run,11,.99).aReceived,false);assert.equal(dynamicNatFrame(run,11,1).aReceived,true);
});
test('A is released only at the explicit expiry event and C gets a new mapping after its new request',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT);
 assert.equal(dynamicNatFrame(run,12,.99).table.some(row=>row.client==='A'),true);
 assert.equal(dynamicNatFrame(run,12,1).table.some(row=>row.client==='A'),false);
 assert.deepEqual(dynamicNatFrame(run,12,1).free,[POOL_ADDRESSES[0]]);
 assert.equal(dynamicNatFrame(run,13,1).table.some(row=>row.client==='C'),false);
 assert.equal(dynamicNatFrame(run,14,.54).table.some(row=>row.client==='C'),false);
 assert.equal(dynamicNatFrame(run,14,.55).table.find(row=>row.client==='C')?.outside,POOL_ADDRESSES[0]);
 assert.equal(run.retryC.reason,'allocated');assert.equal(run.retryC.table.find(row=>row.client==='B')?.outside,POOL_ADDRESSES[1]);
 assert.equal(run.firstCOut,null);assert.ok(run.retryCOut);assert.equal(dynamicNatFrame(run,11,1).table.some(row=>row.client==='A'),true);
});
test('keeping A active prevents both first and repeated C allocation and cannot produce its return packet',()=>{
 const run=dynamicNatRun(dynamicNatPreset('held')),frame=dynamicNatFrame(run,17,1);
 assert.equal(run.retryC.reason,'exhausted');assert.equal(run.retryCOut,null);assert.equal(run.cReply,null);assert.equal(run.cRestored,null);
 assert.equal(frame.table.length,2);assert.equal(frame.released,false);assert.equal(frame.cReceived,false);assert.equal(frame.retryCAtServer,false);
 assert.deepEqual(frame.path,[]);assert.equal(frame.header,null);assert.equal(frame.blocked,'C');assert.equal(frame.aReceived,true);
});
test('expanding to three addresses allows first C access and retry reuses its mapping instead of consuming another',()=>{
 const run=dynamicNatRun(dynamicNatPreset('expanded'));
 assert.equal(run.firstC.reason,'allocated');assert.equal(run.firstC.binding?.outside,POOL_ADDRESSES[2]);
 assert.equal(dynamicNatFrame(run,9,.99).firstCAtServer,false);assert.equal(dynamicNatFrame(run,9,1).firstCAtServer,true);
 assert.equal(run.retryC.reason,'reused');assert.equal(run.retryC.table.length,3);assert.equal(dynamicNatFrame(run,17,1).cReceived,true);
 const released=dynamicNatRun({...dynamicNatPreset('expanded'),releaseA:true});
 assert.equal(released.retryC.reason,'reused');assert.equal(released.retryC.binding?.outside,POOL_ADDRESSES[2]);
 assert.equal(dynamicNatFrame(released,17,1).free.includes(POOL_ADDRESSES[0]),true);
});
test('one pool address first serves only A and can serve C after A expires while B remains unallocated',()=>{
 const run=dynamicNatRun(dynamicNatPreset('one'));
 assert.equal(run.b.reason,'exhausted');assert.equal(run.bOut,null);assert.equal(dynamicNatFrame(run,7,1).bAtServer,false);
 assert.equal(run.firstC.reason,'exhausted');assert.equal(run.retryC.binding?.outside,POOL_ADDRESSES[0]);
 assert.equal(dynamicNatFrame(run,17,1).cReceived,true);assert.equal(dynamicNatFrame(run,17,1).table.length,1);
});
test('release and bidirectional basic translation preserve caller state and require a matching address',()=>{
 const run=dynamicNatRun(DYNAMIC_NAT_DEFAULT),before=JSON.stringify(run.b.table);
 assert.deepEqual(releaseBasicNat(run.b.table,'A',false),run.b.table);
 assert.deepEqual(releaseBasicNat(run.b.table,'A',true).map(row=>row.client),['B']);assert.equal(JSON.stringify(run.b.table),before);
 assert.equal(translateBasicNat({...run.aRequest,source:{ip:'192.168.10.99',port:52000}},run.b.table,'outbound'),null);
 assert.equal(translateBasicNat({...run.aReply!,destination:{ip:'192.0.2.199',port:52000}},run.b.table,'inbound'),null);
});
test('all six pool and expiry combinations preserve capacity, ownership, ports and causal receipts in eighteen stages',()=>{
 for(const poolSize of [1,2,3] as const)for(const releaseA of [false,true]){
  const config={poolSize,releaseA},before=JSON.stringify(config),run=dynamicNatRun(config);
  for(let phase=0;phase<18;phase++)for(const p of [0,.54,.55,.99,1]){
   const frame=dynamicNatFrame(run,phase,p);
   assert.ok(frame.table.length<=poolSize);assert.equal(frame.free.length+frame.table.length,poolSize);
   assert.equal(new Set(frame.table.map(row=>row.outside)).size,frame.table.length);assert.equal(new Set(frame.table.map(row=>row.inside)).size,frame.table.length);
   assert.equal(frame.cReceived,!!run.cRestored&&phase===17&&p===1);
   if(frame.header){assert.equal(frame.header.source.port,frame.direction==='outbound'?52000:80);assert.equal(frame.header.destination.port,frame.direction==='outbound'?80:52000);}
   if(frame.retryCAtServer)assert.ok(run.retryCOut&&(phase>15||phase===15&&p===1));
  }
  assert.equal(JSON.stringify(config),before);assert.equal(dynamicNatFrame(run,0,0).table.length,0);
 }
});
test('dynamic NAT validates teaching input and is a separate searchable eighteen-scene lesson with eight questions',()=>{
 assert.equal(searchCatalog('动态NAT')[0]?.href,'#/network/nat/dynamic');assert.equal(DYNAMIC_NAT_PHASES.length,18);
 assert.equal(lessonStories['nat/dynamic'].scenes.length,18);assert.equal(quizBank['nat/dynamic'].length,8);
 for(const poolSize of [0,4,1.5,NaN])assert.throws(()=>dynamicNatRun({...DYNAMIC_NAT_DEFAULT,poolSize:poolSize as 1}),RangeError);
 assert.throws(()=>allocateBasicNat([],'A',[]),RangeError);assert.throws(()=>allocateBasicNat([],'A',[POOL_ADDRESSES[0],POOL_ADDRESSES[0]]),RangeError);
 assert.throws(()=>allocateBasicNat([],'A',['192.0.2.200']),RangeError);
 for(const phase of [-1,18,1.5,NaN])assert.throws(()=>dynamicNatFrame(dynamicNatRun(DYNAMIC_NAT_DEFAULT),phase,1),RangeError);
 assert.throws(()=>dynamicNatFrame(dynamicNatRun(DYNAMIC_NAT_DEFAULT),0,NaN),RangeError);
});

test('static NAT changes only the addressed server side and does not mutate the original request',()=>{
 const run=staticNatExchange(STATIC_NAT_DEFAULT),before=JSON.stringify(run.request),packet=staticNatInbound(run.request)!;
 assert.equal(packet.destination.ip,STATIC_NAT_IP.server);assert.deepEqual(packet.source,run.request.source);
 assert.equal(packet.destination.port,80);assert.equal(JSON.stringify(run.request),before);
 assert.equal(staticNatInbound({...run.request,destination:{...run.request.destination,ip:'192.0.2.101'}}),null);
 assert.equal(staticNatInbound(run.request,false),null);
 assert.equal(staticNatOutbound({...run.response!,source:{ip:'192.168.10.101',port:80}}),null);
 assert.equal(staticNatOutbound(run.response!,false),null);
});
test('address-only static NAT preserves both TCP ports across both directions, independently of service port',()=>{
 const base=staticNatExchange(STATIC_NAT_DEFAULT);
 for(const clientPort of [1,52000,65535])for(const servicePort of [22,80,443,8080,65535]){
  const request={...base.request,source:{...base.request.source,port:clientPort},destination:{...base.request.destination,port:servicePort}};
  const inside=staticNatInbound(request)!;
  assert.equal(inside.destination.port,servicePort);assert.equal(inside.source.port,clientPort);
  const response={...inside,source:{...inside.destination},destination:{...inside.source}},before=JSON.stringify(response),outside=staticNatOutbound(response)!;
  assert.deepEqual(outside.source,{ip:STATIC_NAT_IP.public,port:servicePort});assert.deepEqual(outside.destination,request.source);
  assert.equal(JSON.stringify(response),before);assert.deepEqual(outside.destination,request.source);
 }
});
test('the configured static mapping appears before traffic and rewinding restores the preconfiguration scene',()=>{
 const run=staticNatExchange(STATIC_NAT_DEFAULT);
 assert.equal(staticNatFrame(run,0,1).mappingVisible,false);assert.equal(staticNatFrame(run,1,.99).mappingVisible,false);
 assert.equal(staticNatFrame(run,1,1).mappingVisible,true);assert.equal(staticNatFrame(run,1,1).header,null);
 assert.equal(staticNatFrame(run,1,1).requestAtR1,false);assert.equal(staticNatFrame(run,13,1).mappingVisible,true);
 assert.equal(staticNatFrame(run,0,0).mappingVisible,false);
});
test('the fourteen-stage request keeps its public destination through routing and lookup, changing it only at rewrite',()=>{
 const run=staticNatExchange(STATIC_NAT_DEFAULT);
 for(const phase of [2,3,4,5,6])assert.equal(staticNatFrame(run,phase,1).header?.destination.ip,STATIC_NAT_IP.public);
 assert.equal(staticNatFrame(run,7,.54).header?.destination.ip,STATIC_NAT_IP.public);
 assert.equal(staticNatFrame(run,7,.55).header?.destination.ip,STATIC_NAT_IP.server);
 assert.equal(staticNatFrame(run,8,.99).serverReceived,false);assert.equal(staticNatFrame(run,8,1).serverReceived,true);
 assert.equal(staticNatFrame(run,5,.99).requestAtR1,false);assert.equal(staticNatFrame(run,5,1).requestAtR1,true);
 assert.deepEqual(staticNatFrame(run,8,1).path,['R1','S1','Server']);
});
test('the reply retains a private source until the separate outbound rewrite and is received only after final delivery',()=>{
 const run=staticNatExchange(STATIC_NAT_DEFAULT);
 for(const phase of [9,10,11])assert.equal(staticNatFrame(run,phase,1).header?.source.ip,STATIC_NAT_IP.server);
 assert.equal(staticNatFrame(run,12,.54).header?.source.ip,STATIC_NAT_IP.server);
 assert.equal(staticNatFrame(run,12,.55).header?.source.ip,STATIC_NAT_IP.public);
 assert.equal(staticNatFrame(run,10,.99).replyAtR1,false);assert.equal(staticNatFrame(run,10,1).replyAtR1,true);
 assert.equal(staticNatFrame(run,13,.99).delivered,false);assert.equal(staticNatFrame(run,13,1).delivered,true);
 assert.deepEqual(staticNatFrame(run,13,1).path,['R1','ISP','Client']);
 assert.equal(staticNatFrame(run,8,1).replyAtR1,false);assert.equal(staticNatFrame(run,2,1).delivered,false);
});
test('without an ISP route the mapping can exist but neither request nor reply reaches R1 or the server',()=>{
 const run=staticNatExchange(staticNatPreset('no-isp-route')),frame=staticNatFrame(run,13,1);
 assert.equal(run.outcome,'no-isp-route');assert.equal(frame.mappingVisible,true);assert.equal(frame.halted,true);
 assert.deepEqual(frame.path,['ISP']);assert.equal(frame.requestAtR1,false);assert.equal(frame.serverReceived,false);
 assert.equal(frame.replyAtR1,false);assert.equal(frame.delivered,false);assert.equal(run.response,null);
 assert.equal(frame.header?.destination.ip,STATIC_NAT_IP.public);
});
test('missing static mapping pauses untranslated at R1 without inventing a server delivery or an unconditional drop',()=>{
 const run=staticNatExchange(staticNatPreset('no-mapping')),frame=staticNatFrame(run,13,1);
 assert.equal(run.outcome,'untranslated');assert.equal(frame.requestAtR1,true);assert.deepEqual(frame.path,['R1']);
 assert.equal(frame.mappingVisible,false);assert.equal(frame.destinationChanged,false);assert.equal(frame.serverReceived,false);
 assert.equal(frame.replyAtR1,false);assert.equal(frame.delivered,false);assert.equal(run.response,null);
 assert.equal(frame.header?.destination.ip,STATIC_NAT_IP.public);assert.match(run.reason,/暂停追踪/);assert.match(run.reason,/可能.*循环/);
});
test('missing return routing still delivers the request and brings the private-source reply back to R1',()=>{
 const run=staticNatExchange(staticNatPreset('no-return-route')),frame=staticNatFrame(run,13,1);
 assert.equal(run.outcome,'no-return-route');assert.equal(frame.serverReceived,true);assert.equal(frame.replyAtR1,true);
 assert.equal(frame.delivered,false);assert.deepEqual(frame.path,['R1']);assert.equal(frame.header?.source.ip,STATIC_NAT_IP.server);
 assert.equal(frame.sourceChanged,false);assert.equal(run.externalResponse,null);
 assert.equal(staticNatFrame(run,10,1).halted,false);assert.equal(staticNatFrame(run,11,.6).halted,true);
});
test('all eight static NAT condition combinations preserve causality across fourteen phases and intermediate progress',()=>{
 for(const mapping of [false,true])for(const ispRoute of [false,true])for(const returnRoute of [false,true]){
  const config={mapping,ispRoute,returnRoute},before=JSON.stringify(config),run=staticNatExchange(config);
  assert.equal(JSON.stringify(config),before);
  for(let phase=0;phase<14;phase++)for(const p of [0,.54,.55,.59,.6,.99,1]){
   const frame=staticNatFrame(run,phase,p);
   if(frame.serverReceived)assert.ok(mapping&&ispRoute&&(phase>8||phase===8&&p===1));
   if(frame.replyAtR1)assert.ok(frame.serverReceived&&(phase>10||phase===10&&p===1));
   if(frame.sourceChanged)assert.ok(mapping&&ispRoute&&returnRoute);
   assert.equal(frame.delivered,mapping&&ispRoute&&returnRoute&&phase===13&&p===1);
   if(frame.header){assert.equal(frame.header.source.port,frame.direction==='request'?52000:80);assert.equal(frame.header.destination.port,frame.direction==='request'?80:52000);}
  }
 }
});
test('static NAT clamps finite animation progress and rejects invalid stage or nonfinite progress',()=>{
 const run=staticNatExchange(STATIC_NAT_DEFAULT);
 assert.equal(staticNatFrame(run,13,2).delivered,true);assert.equal(staticNatFrame(run,13,-1).progress,0);
 for(const phase of [-1,14,1.5,NaN])assert.throws(()=>staticNatFrame(run,phase,1),RangeError);
 for(const p of [NaN,Infinity,-Infinity])assert.throws(()=>staticNatFrame(run,0,p),RangeError);
});
test('static NAT is a separate searchable network-layer lesson with fourteen illustrations and eight questions',()=>{
 assert.equal(searchCatalog('静态NAT')[0]?.href,'#/network/nat/static');
 assert.equal(STATIC_NAT_PHASES.length,14);assert.equal(lessonStories['nat/static'].scenes.length,14);
 assert.equal(quizBank['nat/static'].length,8);
});

test('two clients with the same TCP source port share one public IP without colliding outside',()=>{
 const run=natExchange(NAT_DEFAULT),[a,b]=run.flows;
 assert.equal(a.original.source.port,b.original.source.port);
 assert.equal(a.binding?.outside.ip,NAT_PUBLIC);assert.equal(b.binding?.outside.ip,NAT_PUBLIC);
 assert.equal(a.binding?.outside.port,51000);assert.equal(b.binding?.outside.port,51001);
 assert.equal(a.original.source.ip,NAT_CLIENT_IP.A);assert.equal(b.original.source.ip,NAT_CLIENT_IP.B);
 assert.deepEqual(a.outgoing?.destination,NAT_SERVER);assert.deepEqual(b.outgoing?.destination,NAT_SERVER);
 assert.equal(searchCatalog('PAT 端口')[0]?.href,'#/network/nat/pat');
});
test('PAT can preserve an available source port rather than always choosing a different one',()=>{
 const run=natExchange(natPreset('distinct'));
 assert.equal(run.flows[0].binding?.outside.port,51000);assert.equal(run.flows[1].binding?.outside.port,51010);
 for(const port of [1,80,1024,65535]){
  const single=allocatePat([],'A',{ip:NAT_CLIENT_IP.A,port},NAT_SERVER,1);
  assert.equal(single.binding?.outside.port,port);
 }
});
test('reply translation restores the selected private endpoint and keeps server source unchanged',()=>{
 for(const replyTo of ['A','B'] as const){
  const run=natExchange({...NAT_DEFAULT,replyTo});
  assert.equal(run.outcome,'translated');assert.equal(run.restored?.packet.destination.ip,NAT_CLIENT_IP[replyTo]);
  assert.equal(run.restored?.packet.destination.port,51000);assert.deepEqual(run.restored?.packet.source,NAT_SERVER);
  assert.equal(run.restored?.binding.client,replyTo);assert.equal(run.response?.destination.ip,NAT_PUBLIC);
 }
});
test('this fixed-peer PAT model rejects mismatched public destinations and remote source endpoints',()=>{
 const run=natExchange(NAT_DEFAULT),response=run.response!;
 assert.equal(reversePat({...response,destination:{...response.destination,port:52000}},run.active),null);
 assert.equal(reversePat({...response,destination:{...response.destination,ip:'198.51.100.99'}},run.active),null);
 assert.equal(reversePat({...response,source:{...response.source,port:81}},run.active),null);
 assert.equal(reversePat({...response,source:{...response.source,ip:'203.0.113.81'}},run.active),null);
 assert.ok(reversePat(response,run.active));
});
test('one teaching mapping slot blocks only B and cannot fabricate its outgoing packet or reply',()=>{
 const run=natExchange(natPreset('limited'));
 assert.equal(run.table.length,1);assert.equal(run.flows[0].outgoing?.source.ip,NAT_PUBLIC);
 assert.equal(run.flows[1].outgoing,null);assert.equal(run.response,null);assert.equal(run.outcome,'no-request');
 assert.equal(natFrame(run,4,1).bAtServer,false);assert.deepEqual(natFrame(run,5,1).packet,[]);
 assert.equal(natExchange({...natPreset('limited'),replyTo:'A'}).outcome,'translated');
});
test('disabling PAT preserves private-source forwarding but the configured ISP cannot route the reply back',()=>{
 const run=natExchange(natPreset('disabled'));
 assert.equal(run.table.length,0);assert.deepEqual(run.flows[1].outgoing,run.flows[1].original);
 assert.equal(run.response?.destination.ip,NAT_CLIENT_IP.B);assert.deepEqual(run.replyPath,['Server','ISP']);
 assert.equal(run.outcome,'no-return-route');assert.equal(natFrame(run,4,1).bAtServer,true);
 assert.equal(natFrame(run,5,1).stop,'ISP');assert.equal(natFrame(run,7,1).delivered,false);
});
test('removing B after the requests does not reassign its mapping to A and rewinding restores earlier records',()=>{
 const run=natExchange(natPreset('removed'));
 assert.equal(run.table.length,2);assert.equal(run.active.length,1);assert.equal(run.active[0].client,'A');
 assert.equal(run.outcome,'no-binding');assert.equal(natFrame(run,4,1).bAtServer,true);
 assert.equal(natFrame(run,4,1).bindings.length,2);assert.equal(natFrame(run,5,0).bindings.length,1);
 assert.equal(natFrame(run,6,1).replyAtRouter,true);assert.equal(natFrame(run,7,1).delivered,false);
 assert.equal(natFrame(run,3,1).bindings.length,2);
 assert.equal(natExchange({...natPreset('removed'),replyTo:'A'}).outcome,'translated');
});
test('PAT records, server receipts, reverse rewrite and final receipt follow animation stages',()=>{
 const run=natExchange(NAT_DEFAULT);
 assert.equal(natFrame(run,0,1).bindings.length,0);assert.equal(natFrame(run,1,.99).bindings.length,0);
 assert.equal(natFrame(run,1,1).bindings.length,1);assert.equal(natFrame(run,2,.99).aAtServer,false);
 assert.equal(natFrame(run,2,1).aAtServer,true);assert.equal(natFrame(run,3,1).bindings.length,2);
 assert.equal(natFrame(run,5,.99).replyAtRouter,false);assert.equal(natFrame(run,5,1).replyAtRouter,true);
 assert.equal(natFrame(run,6,.5).header?.destination.ip,NAT_PUBLIC);
 assert.equal(natFrame(run,6,.6).header?.destination.ip,NAT_CLIENT_IP.B);
 assert.equal(natFrame(run,7,.99).delivered,false);assert.equal(natFrame(run,7,1).delivered,true);
 const rewind=natFrame(run,0,0);assert.equal(rewind.aAtServer,false);assert.equal(rewind.bAtServer,false);assert.equal(rewind.delivered,false);
});
test('PAT allocator reuses an identical flow without mutation and separately maps a changed peer',()=>{
 const inside={ip:NAT_CLIENT_IP.A,port:51000},remote={...NAT_SERVER},first=allocatePat([],'A',inside,remote,2),before=JSON.stringify(first.table);
 const sameFlow=allocatePat(first.table,'A',inside,remote,2);assert.equal(sameFlow.reason,'reused');assert.equal(sameFlow.table.length,1);
 const changed=allocatePat(first.table,'A',inside,{...remote,port:81},2);
 assert.equal(changed.reason,'created');assert.equal(changed.table.length,2);assert.equal(changed.binding?.outside.port,51001);
 assert.equal(JSON.stringify(first.table),before);assert.deepEqual(inside,{ip:NAT_CLIENT_IP.A,port:51000});assert.deepEqual(remote,NAT_SERVER);
 assert.equal(allocatePat([],'A',inside,remote,0).reason,'capacity');
 for(const port of [0,65536,1.5,NaN]){assert.equal(validNatPort(port),false);assert.throws(()=>natExchange({...NAT_DEFAULT,portA:port}),RangeError);}
});
test('576 port and scenario combinations preserve unique external endpoints and correct selected return outcomes',()=>{
 const ports=[1,80,1024,51000,51001,65535];
 for(const portA of ports)for(const portB of ports)for(const enabled of [false,true])for(const capacity of [1,2] as const)for(const removeB of [false,true])for(const replyTo of ['A','B'] as const){
  const config={portA,portB,enabled,capacity,removeB,replyTo},copy=JSON.stringify(config),run=natExchange(config);
  const expected=!enabled?'no-return-route':replyTo==='B'&&capacity===1?'no-request':replyTo==='B'&&removeB?'no-binding':'translated';
  assert.equal(run.outcome,expected);assert.equal(JSON.stringify(config),copy);
  assert.equal(new Set(run.table.map(row=>row.outside.ip+':'+row.outside.port)).size,run.table.length);
  assert.equal(run.table.length,enabled?capacity:0);assert.ok(run.table.every(row=>validNatPort(row.outside.port)));
  if(expected==='translated')assert.equal(run.restored?.packet.destination.ip,NAT_CLIENT_IP[replyTo]);
 }
});

test('TTL one through three expire at the corresponding forwarding router without reaching B',()=>{
 for(const [ttl,node] of [[1,'R1'],[2,'R2'],[3,'R3']] as const){
  const probe=traceProbe(ttl,TRACE_DEFAULT);
  assert.equal(probe.responder,node);assert.equal(probe.expired,true);assert.equal(probe.reachedB,false);
  assert.equal(probe.forward.at(-1),node);assert.equal(probe.forward.includes('B'),false);
  assert.equal(probe.changes.at(-1)?.after,0);assert.ok(probe.changes.every(c=>c.before-c.after===1));
  assert.deepEqual([probe.message.type,probe.message.code],[11,0]);assert.equal(probe.received,true);
  assert.equal(probe.probeDestination,TRACE_IP.B);assert.equal(probe.replyDestination,TRACE_IP.A);
 }
});
test('destination-local delivery does not decrement a fourth routing hop',()=>{
 for(const ttl of [4,5,6,64,255]){
  const probe=traceProbe(ttl,TRACE_DEFAULT);
  assert.equal(probe.expired,false);assert.equal(probe.responder,'B');assert.equal(probe.remainingAtB,ttl-3);
  assert.equal(probe.changes.length,3);assert.deepEqual(probe.forward,['A','R1','R2','R3','B']);
  assert.ok(probe.changes.every(c=>!c.discarded));assert.equal(probe.observedDestination,true);
 }
});
test('trace sends new increasing-TTL probes and stops only on an observed destination or the limit',()=>{
 const normal=traceRun(TRACE_DEFAULT),limited=traceRun(tracePreset('limited'));
 assert.deepEqual(normal.probes.map(p=>p.ttl),[1,2,3,4]);assert.equal(normal.completed,true);
 assert.ok(normal.probes.every(p=>p.forward[0]==='A'&&p.probeSource===TRACE_IP.A&&p.probeDestination===TRACE_IP.B));
 assert.deepEqual(limited.probes.map(p=>p.ttl),[1,2]);assert.equal(limited.completed,false);
 assert.ok(normal.probes[0]!==normal.probes[1]);
 assert.equal(searchCatalog('TTL traceroute')[0]?.href,'#/network/icmp/trace');
});
test('ICMP Echo and UDP probes share intermediate errors but have different destination replies',()=>{
 for(let ttl=1;ttl<=3;ttl++){
  const echo=traceProbe(ttl,TRACE_DEFAULT),udp=traceProbe(ttl,tracePreset('udp'));
  assert.deepEqual(echo.message,udp.message);assert.deepEqual(echo.forward,udp.forward);
 }
 assert.deepEqual([traceProbe(4,TRACE_DEFAULT).message.type,traceProbe(4,TRACE_DEFAULT).message.code],[0,0]);
 const udp=traceProbe(4,tracePreset('udp'));assert.deepEqual([udp.message.type,udp.message.code],[3,3]);
 assert.equal(udp.observedDestination,true);
});
test('a router can suppress its TTL error while forwarding subsequent probes normally',()=>{
 const run=traceRun(tracePreset('silent-router'));
 assert.equal(run.probes[1].generated,false);assert.equal(run.probes[1].received,false);
 assert.deepEqual(run.probes[1].reply,[]);assert.equal(run.probes[1].expired,true);
 assert.equal(run.probes[2].received,true);assert.equal(run.probes[3].observedDestination,true);
 assert.equal(run.completed,true);assert.deepEqual(run.probes[2].forward,['A','R1','R2','R3']);
});
test('a missing R2 return route blocks R2 and downstream responses rather than only one row',()=>{
 const run=traceRun(tracePreset('missing-return'));
 assert.equal(run.probes[0].received,true);assert.equal(run.completed,false);assert.equal(run.probes.length,6);
 for(const probe of run.probes.slice(1)){
  assert.equal(probe.generated,true);assert.equal(probe.received,false);assert.equal(probe.reply.at(-1),'R2');
  assert.equal(probe.reply.includes('A'),false);assert.equal(probe.loss,'return-route');
 }
 assert.equal(run.probes[3].reachedB,true);assert.deepEqual(run.probes[3].reply,['B','R3','R2']);
});
test('silent destination leaves unobserved arrivals and does not cause premature trace termination',()=>{
 const run=traceRun(tracePreset('silent-destination'));
 assert.equal(run.completed,false);assert.equal(run.probes.length,6);
 for(const probe of run.probes.slice(3)){assert.equal(probe.reachedB,true);assert.equal(probe.generated,false);assert.equal(probe.observedDestination,false);}
 assert.ok(run.probes.slice(0,3).every(p=>p.received));
});
test('probe TTL, discard and new response receipt are revealed at their actual animation stages',()=>{
 const probe=traceProbe(2,TRACE_DEFAULT);
 assert.equal(traceFrame(probe,0,1).remaining,2);
 assert.equal(traceFrame(probe,1,.5).remaining,1);assert.equal(traceFrame(probe,1,.99).discarded,false);
 const expired=traceFrame(probe,1,1);assert.equal(expired.remaining,0);assert.equal(expired.discarded,true);assert.equal(expired.replyGenerated,false);
 assert.equal(traceFrame(probe,2,0).replyGenerated,true);assert.equal(traceFrame(probe,2,.99).replyReceived,false);
 assert.equal(traceFrame(probe,2,1).replyReceived,true);assert.equal(traceFrame(probe,2,1).rowRevealed,false);
 assert.equal(traceFrame(probe,3,0).rowRevealed,true);
 const rewind=traceFrame(probe,0,0);assert.equal(rewind.discarded,false);assert.equal(rewind.replyGenerated,false);assert.equal(rewind.replyReceived,false);
 assert.equal(traceFrame(traceProbe(4,TRACE_DEFAULT),1,1).remaining,1);
});
test('all ninety-six protocol, TTL-limit and diagnostic-condition combinations preserve observed termination rules',()=>{
 for(const protocol of ['icmp','udp'] as const)for(let maxTtl=1;maxTtl<=6;maxTtl++)for(let flags=0;flags<8;flags++){
  const config={protocol,maxTtl,silentR2:!!(flags&1),missingReturn:!!(flags&2),silentDestination:!!(flags&4)},before=JSON.stringify(config);
  const run=traceRun(config),complete=maxTtl>=4&&!config.missingReturn&&!config.silentDestination;
  assert.equal(run.completed,complete);assert.equal(run.probes.length,complete?4:maxTtl);
  assert.equal(JSON.stringify(config),before);assert.ok(run.probes.every(p=>!p.received||p.generated&&p.reply.at(-1)==='A'));
 }
 for(const ttl of [0,-1,256,1.5,NaN])assert.throws(()=>traceProbe(ttl,TRACE_DEFAULT),RangeError);
 for(const maxTtl of [0,7,1.2])assert.throws(()=>traceRun({...TRACE_DEFAULT,maxTtl}),RangeError);
});

test('all sixteen static-route configurations require both outbound and both return records for one round trip',()=>{
 for(let bits=0;bits<16;bits++){
  const config={...STATIC_DEFAULT};STATIC_ROUTES.forEach((row,i)=>{config[row.id as keyof typeof config]=!!(bits&(1<<i));});
  const run=staticExchange(config),request=config['r1-out']&&config['r2-out'],reply=request&&config['r3-back']&&config['r2-back'];
  assert.equal(run.outbound.delivered,request);assert.equal(run.inbound?.delivered??false,reply);
  assert.equal(run.outcome,reply?'success':request?'reply-blocked':'request-blocked');
  assert.equal(run.outbound.stoppedAt,request?null:config['r1-out']?'R2':'R1');
  if(request)assert.equal(run.inbound?.stoppedAt,reply?null:config['r3-back']?'R2':'R3');
  else assert.equal(run.inbound,null,'cannot generate a reply to an undelivered request');
 }
});
test('each router retains its own connected networks and only its configured static records can match',()=>{
 const tables=staticTables(staticPreset('direct'));
 for(const rows of Object.values(tables))assert.equal(rows.filter(row=>row.kind==='C'&&row.enabled).length,2);
 assert.equal(longestPrefixLookup(STATIC_A,tables.R1).selected?.port,'G0/0');
 assert.equal(longestPrefixLookup(STATIC_B,tables.R3).selected?.port,'G0/1');
 assert.equal(longestPrefixLookup(STATIC_B,tables.R2).selected,null);
 const onlyR1=staticExchange({...staticPreset('direct'),'r1-out':true});
 assert.deepEqual(onlyR1.outbound.nodes,['A','R1','R2']);assert.equal(onlyR1.outbound.stoppedAt,'R2');
 assert.ok(onlyR1.tables.R2.filter(row=>row.kind==='S').every(row=>!row.enabled));
});
test('complete static forwarding uses adjacent next hops and connected routes only for the final LAN',()=>{
 const run=staticExchange(STATIC_DEFAULT);
 assert.deepEqual(run.outbound.nodes,['A','R1','R2','R3','B']);assert.deepEqual(run.inbound?.nodes,['B','R3','R2','R1','A']);
 assert.deepEqual(run.outbound.hops.slice(1).map(hop=>[hop.route?.kind,hop.route?.via]),[['S','10.0.12.2'],['S','10.0.23.2'],['C','直连']]);
 assert.deepEqual(run.inbound?.hops.slice(1).map(hop=>[hop.route?.kind,hop.route?.via]),[['S','10.0.23.1'],['S','10.0.12.1'],['C','直连']]);
});
test('animation reveals receipts only after their motion and rewinding removes future reply state',()=>{
 const run=staticExchange(STATIC_DEFAULT);
 assert.equal(staticFrame(run,0,1).requestAtB,false);assert.equal(staticFrame(run,2,.99).requestAtB,false);
 assert.equal(staticFrame(run,2,1).requestAtB,true);assert.equal(staticFrame(run,2,1).replyCreated,false);
 assert.equal(staticFrame(run,3,0).replyCreated,true);assert.equal(staticFrame(run,6,.99).replyAtA,false);
 assert.equal(staticFrame(run,6,1).replyAtA,true);assert.equal(staticFrame(run,7,0).replyAtA,true);
 const rewind=staticFrame(run,1,1);assert.equal(rewind.requestAtB,false);assert.equal(rewind.replyCreated,false);assert.equal(rewind.replyAtA,false);
});
test('missing outbound records never animate a reply or claim an endpoint receipt',()=>{
 for(const config of [staticPreset('direct'),{...STATIC_DEFAULT,'r2-out':false}]){
  const run=staticExchange(config);
  for(let phase=0;phase<8;phase++)for(const p of [0,.5,1]){
   const frame=staticFrame(run,phase,p);
   assert.equal(frame.replyCreated,false);assert.equal(frame.requestAtB,false);assert.equal(frame.replyAtA,false);
   assert.equal(frame.direction,'request');if(phase>=3)assert.deepEqual(frame.packet,[]);
  }
 }
});
test('edge and middle return failures stop visibly at the actual missing-hop stage',()=>{
 const edge=staticExchange(staticPreset('edge-return')),middle=staticExchange(staticPreset('middle-return'));
 assert.equal(staticFrame(edge,5,.99).stoppedAt,null);assert.equal(staticFrame(edge,5,1).stoppedAt,'R3');
 assert.deepEqual(staticFrame(edge,6,1).packet,[]);assert.equal(staticFrame(edge,7,1).replyAtA,false);
 assert.deepEqual(staticFrame(middle,5,1).packet,['R3','R2']);assert.equal(staticFrame(middle,5,1).stoppedAt,null);
 assert.equal(staticFrame(middle,6,1).stoppedAt,'R2');assert.deepEqual(staticFrame(middle,6,1).packet,['R2']);
 assert.equal(staticFrame(middle,7,1).replyAtA,false);
});
test('reply swaps the endpoints and uses routes for A rather than automatically reversing a request trace',()=>{
 const config={...STATIC_DEFAULT},copy=JSON.stringify(config),run=staticExchange(config);
 const request=staticFrame(run,2,.5),reply=staticFrame(run,5,.5);
 assert.equal(request.source,STATIC_A);assert.equal(request.destination,STATIC_B);
 assert.equal(reply.source,STATIC_B);assert.equal(reply.destination,STATIC_A);
 assert.ok(run.outbound.hops.slice(1).every(hop=>hop.route?.network==='192.168.30.0'));
 assert.ok(run.inbound?.hops.slice(1).every(hop=>hop.route?.network==='192.168.10.0'));
 assert.equal(JSON.stringify(config),copy);assert.equal(searchCatalog('静态路由 往返')[0]?.href,'#/network/routing/static');
});

test('route forwarding selects the longest available prefix regardless of table order',()=>{
 const [a,b,c]=ROUTING_ENTRIES;
 for(const entries of [[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]]){
  const run=longestPrefixLookup('192.168.10.42',entries);
  assert.equal(run.status,'matched');assert.equal(run.matches.length,3);
  assert.equal(run.selected?.id,'specific');assert.equal(run.selected?.via,'10.0.12.2');
 }
 assert.equal(searchCatalog('最长前缀')[0]?.href,'#/network/routing/lookup');
});
test('route destination controls summary and default selection',()=>{
 const summary=routingLesson(routingPreset('summary')),fallback=routingLesson(routingPreset('default'));
 assert.equal(summary.matches.length,2);assert.equal(summary.selected?.prefix,16);
 assert.equal(summary.selected?.via,'10.0.13.2');assert.equal(fallback.matches.length,1);
 assert.equal(fallback.selected?.prefix,0);assert.equal(fallback.destinationText,'198.51.100.8');
});
test('removing routes falls back only to a remaining matching record',()=>{
 assert.equal(routingLesson(routingPreset('fallback')).selected?.prefix,16);
 const onlyDefault=routingLesson({...ROUTING_DEFAULT,enabled:{default:true,summary:false,specific:false}});
 assert.equal(onlyDefault.selected?.prefix,0);
 const none=routingLesson(routingPreset('none'));
 assert.equal(none.status,'none');assert.equal(none.selected,null);assert.deepEqual(none.matches,[]);
 assert.equal(routingLesson({...ROUTING_DEFAULT,enabled:{default:false,summary:false,specific:false}}).status,'none');
});
test('each route uses its own mask before longest-prefix comparison',()=>{
 const run=routingLesson(ROUTING_DEFAULT);
 assert.deepEqual(run.rows.map(row=>row.masked),['0.0.0.0','192.168.0.0','192.168.10.0']);
 const other=routingLesson(routingPreset('summary'));
 assert.equal(other.rows[2].masked,'192.168.20.0');assert.equal(other.rows[2].matches,false);
 assert.throws(()=>longestPrefixLookup('192.168.10.42',[{...ROUTING_ENTRIES[2],network:'192.168.10.42'}]),RangeError);
});
test('invalid and omitted local or special destinations cannot falsely leave by default',()=>{
 for(const destination of ['', '192.168.10', '256.1.1.1', '192.168.010.42', '192.168.10.42/24']){
  const run=routingLesson({...ROUTING_DEFAULT,destination});
  assert.equal(run.status,'invalid',destination);assert.equal(run.selected,null);assert.deepEqual(run.matches,[]);
 }
 for(const destination of ['172.16.1.10','172.16.1.1','10.0.12.2','10.0.13.1','0.1.2.3','127.0.0.1','169.254.1.8','224.0.0.1','255.255.255.255']){
  const run=routingLesson({...ROUTING_DEFAULT,destination});
  assert.equal(run.status,'outside',destination);assert.equal(run.selected,null);
 }
});
test('generic route lookup handles unsigned IPv4, zero prefix and exact host routes',()=>{
 for(const destination of ['203.0.113.250','10.1.2.3']){
  const network=destination.split('.').slice(0,3).join('.')+'.0';
  const entries=[ROUTING_ENTRIES[0],{...ROUTING_ENTRIES[1],network,prefix:24},{...ROUTING_ENTRIES[2],network:destination,prefix:32}];
  const run=longestPrefixLookup(destination,entries);
  assert.equal(run.selected?.prefix,32);assert.equal(run.selected?.masked,destination);
  assert.equal(run.rows[0].masked,'0.0.0.0');assert.equal(run.rows[1].masked,network);
 }
});
test('equal longest prefixes remain explicit ties rather than selecting the first record',()=>{
 const specific=ROUTING_ENTRIES[2],peer={...specific,id:'peer',via:'10.0.13.2',port:'G0/2'};
 for(const entries of [[...ROUTING_ENTRIES,peer],[peer,...ROUTING_ENTRIES]]){
  const run=longestPrefixLookup('192.168.10.42',entries);
  assert.equal(run.status,'ties');assert.equal(run.selected,null);
  assert.equal(run.winners.length,2);assert.ok(run.winners.every(row=>row.prefix===24));
 }
});

test('normal ARP bindings keep both request and response away from the unrelated M device',()=>{
 const run=arpAttack({...ATTACK_DEFAULT,mode:'normal'});
 assert.deepEqual(run.claims,[]);assert.equal(run.poisonedA,false);assert.equal(run.poisonedG,false);
 assert.deepEqual(run.outbound,['A','S','G']);assert.deepEqual(run.inbound,['G','S','A']);
 assert.equal(run.onPath,false);assert.equal(run.payloadReadable,false);
});
test('one-sided cache poisoning changes the client next hop while dual poisoning changes the reverse path too',()=>{
 const one=arpAttack({...ATTACK_DEFAULT,mode:'oneway'}),both=arpAttack(ATTACK_DEFAULT);
 assert.equal(one.clientMac,ATTACKER.mac);assert.equal(one.gatewayMac,ARP_HOSTS.A.mac);
 assert.deepEqual(one.outbound,['A','S','M','S','G']);assert.deepEqual(one.inbound,['G','S','A']);
 assert.deepEqual(both.inbound,['G','S','M','S','A']);assert.equal(both.gatewayMac,ATTACKER.mac);
 for(const run of [one,both]){assert.equal(run.destinationIp,'192.168.2.8');assert.equal(ARP_HOSTS.G.ip,'192.168.1.254');}
});
test('a poisoned next hop that drops packets never delivers a request or fabricates a server response',()=>{
 const run=arpAttack({...ATTACK_DEFAULT,mode:'drop'});
 assert.deepEqual(run.outbound,['A','S','M']);assert.deepEqual(run.inbound,[]);
 assert.equal(run.poisonedG,false);
 assert.equal(run.delivered,false);assert.equal(run.seesOutbound,true);assert.equal(run.seesInbound,false);
});
test('DAI rejects mismatched claims on an untrusted ingress and a trusted ingress bypasses this check',()=>{
 const guarded=arpAttack({...ATTACK_DEFAULT,mode:'dai'}),misconfigured=arpAttack({...ATTACK_DEFAULT,mode:'dai',attackerTrusted:true});
 assert.equal(guarded.blocked,true);assert.equal(guarded.poisonedA,false);assert.equal(guarded.poisonedG,false);
 assert.deepEqual(guarded.outbound,['A','S','G']);
 assert.equal(misconfigured.blocked,false);assert.equal(misconfigured.poisonedA,true);assert.equal(misconfigured.poisonedG,true);
});
test('valid static bindings pass inspection while unrecognized and mismatched bindings do not',()=>{
 assert.equal(inspectArpClaim({recipient:'A',senderIp:ARP_HOSTS.G.ip,senderMac:ARP_HOSTS.G.mac},true,false).action,'pass');
 assert.equal(inspectArpClaim({recipient:'A',senderIp:ARP_HOSTS.G.ip,senderMac:ATTACKER.mac},true,false).action,'drop');
 assert.equal(inspectArpClaim({recipient:'G',senderIp:'192.168.1.77',senderMac:ATTACKER.mac},true,false).action,'drop');
 assert.equal(inspectArpClaim({recipient:'A',senderIp:ARP_HOSTS.G.ip,senderMac:ATTACKER.mac},false,false).action,'pass');
});
test('TLS hides application plaintext without magically correcting the poisoned route',()=>{
 const tls=arpAttack(ATTACK_DEFAULT),http=arpAttack({...ATTACK_DEFAULT,encrypted:false});
 assert.deepEqual(tls.outbound,http.outbound);assert.deepEqual(tls.inbound,http.inbound);
 assert.equal(tls.poisonedA,true);assert.equal(tls.payloadReadable,false);assert.equal(http.payloadReadable,true);
 assert.match(attackSnapshot(tls,6).content,/密文/);assert.match(attackSnapshot(http,6).content,/hello/);
});
test('cache changes appear in the right story phase and rewinding restores earlier records',()=>{
 const run=arpAttack(ATTACK_DEFAULT);
 assert.equal(attackSnapshot(run,1,1).aChanged,false);
 assert.equal(attackSnapshot(run,2,.64).aChanged,false);assert.equal(attackSnapshot(run,2,.65).aChanged,true);
 assert.equal(attackSnapshot(run,4,1).gChanged,false);assert.equal(attackSnapshot(run,5,.41).gChanged,false);
 assert.equal(attackSnapshot(run,5,.42).gChanged,true);assert.equal(attackSnapshot(run,0,1).aChanged,false);
 assert.equal(attackSnapshot(arpAttack({...ATTACK_DEFAULT,mode:'dai'}),7,1).clientMac,ARP_HOSTS.G.mac);
 assert.ok(searchCatalog('ARP 攻击').some(item=>item.href==='#/network/arp/spoofing'));
});

test('ARP broadcasts on the local link and the ordinary matching target replies by unicast',()=>{
 const run=arpExchange(ARP_DEFAULT);
 assert.equal(run.request!.destinationMac,'FF:FF:FF:FF:FF:FF');
 assert.equal(run.request!.targetIp,'192.168.1.3');
 assert.equal(run.request!.targetHardware,'00:00:00:00:00:00');
 assert.deepEqual(run.request!.recipients,['B','C','G']);
 assert.equal(run.reply!.sourceMac,ARP_HOSTS.B.mac);
 assert.equal(run.reply!.destinationMac,ARP_HOSTS.A.mac);
 assert.deepEqual(run.reply!.recipients,['A']);
});
test('an off-subnet destination resolves the local gateway and preserves the final IP inside the data frame',()=>{
 const run=arpExchange({...ARP_DEFAULT,target:'remote'});
 assert.equal(run.request!.targetIp,'192.168.1.254');
 assert.notEqual(run.request!.targetIp,REMOTE_IP);
 assert.equal(run.reply!.sourceMac,ARP_HOSTS.G.mac);
 assert.equal(run.data!.destinationMac,ARP_HOSTS.G.mac);
 assert.equal(run.data!.targetIp,'192.168.2.8');
 assert.equal(run.data!.sourceMac,ARP_HOSTS.A.mac);
});
test('valid cache skips ARP while an expired record forces a new exchange',()=>{
 for(const target of ['local','remote'] as const){
  const warm=arpExchange({...ARP_DEFAULT,target,cache:'valid'}),expired=arpExchange({...ARP_DEFAULT,target,cache:'expired'});
  assert.equal(warm.request,null);assert.equal(warm.reply,null);
  assert.deepEqual(warm.steps.map(s=>s.phase),['prepare','lookup','data','repeat']);
  assert.ok(expired.request);assert.ok(expired.reply);
  assert.equal(expired.steps.filter(s=>s.phase==='request').length,1);
  assert.equal(warm.data!.destinationMac,expired.data!.destinationMac);
 }
});
test('an unresolved offline next hop cannot create a reply, cache entry or IP delivery',()=>{
 for(const target of ['local','remote'] as const){
  const run=arpExchange({...ARP_DEFAULT,target,responderOnline:false});
  assert.ok(run.request);assert.equal(run.reply,null);assert.equal(run.data,null);
  assert.equal(run.steps.at(-1)!.phase,'timeout');
  for(let i=0;i<run.steps.length;i++){const snapshot=arpSnapshot(run,i,1);assert.equal(snapshot.learned,false);assert.equal(snapshot.delivered,false);}
 }
});
test('a cached MAC enables an attempt but never guarantees delivery to a powered-off peer',()=>{
 const run=arpExchange({...ARP_DEFAULT,cache:'valid',responderOnline:false});
 assert.equal(run.request,null);assert.ok(run.data);
 const snapshot=arpSnapshot(run,run.steps.findIndex(s=>s.phase==='data'),1);
 assert.equal(snapshot.learned,true);assert.equal(snapshot.delivered,false);
});
test('A learns only after receiving and recording a reply, and seeking backward removes future state',()=>{
 const run=arpExchange(ARP_DEFAULT),learnIndex=run.steps.findIndex(s=>s.phase==='learn');
 assert.equal(arpSnapshot(run,learnIndex-1,1).cacheMac,null);
 assert.equal(arpSnapshot(run,learnIndex,.74).cacheMac,null);
 assert.equal(arpSnapshot(run,learnIndex,.75).cacheMac,ARP_HOSTS.B.mac);
 assert.equal(arpSnapshot(run,0,1).cacheMac,null);
 assert.equal(arpSnapshot(run,run.steps.findIndex(s=>s.phase==='data'),.1).delivered,false);
});
test('ARP has its own Ethernet type and the later IPv4 frame is unicast',()=>{
 const run=arpExchange(ARP_DEFAULT);
 assert.equal(run.request!.etherType,'0x0806');assert.equal(run.reply!.etherType,'0x0806');
 assert.equal(run.data!.etherType,'0x0800');assert.notEqual(run.data!.destinationMac,ARP_BROADCAST);
 assert.equal(run.data!.targetIp,ARP_HOSTS.B.ip);
 assert.ok(searchCatalog('ARP 缓存').some(item=>item.href==='#/network/arp/resolution'));
});

test('IPv4 parser is strict and round trips all byte positions without signed integer errors',()=>{
 for(const value of ['0.0.0.0','255.255.255.255','192.168.1.10','151.188.5.42','128.0.0.1'])assert.equal(formatIPv4(parseIPv4(value)!),value);
 for(const value of ['256.1.1.1','192.168.1','192.168.1.01','1e2.0.0.1','-1.0.0.1','1..0.1','1.2.3.4.5','abc',''])assert.equal(parseIPv4(value),null,value);
 assert.equal(parseIPv4('255.255.255.255'),4294967295);
});
test('every CIDR mask has exactly the requested contiguous leading one bits',()=>{
 for(let prefix=0;prefix<=32;prefix++)assert.equal(ipBits(prefixMask(prefix)),'1'.repeat(prefix)+'0'.repeat(32-prefix));
 for(const prefix of [-1,33,1.5])assert.throws(()=>prefixMask(prefix),RangeError);
 assert.equal(formatIPv4(prefixMask(25)),'255.255.255.128');
});
test('course examples match independently known /9 and /27 network boundaries',()=>{
 const example=subnetInfo('151.188.5.42',9)!;assert.equal(formatIPv4(example.network),'151.128.0.0');assert.equal(formatIPv4(example.hostPart),'0.60.5.42');
 const exercise=subnetInfo('192.168.10.108',27)!;assert.equal(formatIPv4(exercise.network),'192.168.10.96');assert.equal(formatIPv4(exercise.last),'192.168.10.127');assert.equal(exercise.usable,30);assert.equal(formatIPv4(exercise.firstHost),'192.168.10.97');
});
test('address membership stays within prefix boundaries and only ordinary subnets subtract two',()=>{
 for(let prefix=0;prefix<=32;prefix++)for(const ip of ['0.0.0.0','192.168.1.127','151.188.5.42','255.255.255.255']){
  const s=subnetInfo(ip,prefix)!;assert.ok(s.network<=s.value&&s.value<=s.last);assert.equal(s.last-s.network+1,2**(32-prefix));assert.equal(s.network%s.size,0);
  assert.equal(s.usable,s.size-(prefix<=30?2:0));
 }
 assert.equal(subnetInfo('192.168.1.127',25)!.value,subnetInfo('192.168.1.127',25)!.broadcast);
 assert.equal(subnetInfo('192.168.1.128',25)!.value,subnetInfo('192.168.1.128',25)!.network);
 assert.equal(subnetInfo('192.168.1.10',31)!.broadcast,null);assert.equal(subnetInfo('192.168.1.10',31)!.usable,2);
 assert.equal(subnetInfo('192.168.1.10',32)!.usable,1);
});
test('same source and destination change next hop when only the sending prefix changes',()=>{
 const same=nextHop(ipPreset('same')),split=nextHop(ipPreset('split'));
 assert.equal(same.status,'direct');assert.equal(same.hop,'192.168.1.200');
 assert.equal(split.status,'gateway');assert.equal(split.hop,'192.168.1.126');assert.equal(formatIPv4(split.destinationNetwork!),'192.168.1.128');
 assert.equal(ipPreset('same').destination,ipPreset('split').destination);
 assert.equal(nextHop(ipPreset('remote')).hop,'192.168.1.254');
});
test('gateway errors do not break on-link delivery and gateway validity is checked against the full mask',()=>{
 assert.equal(nextHop(ipPreset('missing')).status,'missing-gateway');assert.equal(nextHop(ipPreset('bad-gateway')).status,'invalid-gateway');
 assert.equal(nextHop({...ipPreset('same'),gateway:''}).status,'direct');
 assert.equal(nextHop({...ipPreset('same'),gateway:'broken'}).status,'direct');
 for(const gateway of ['192.168.1.0','192.168.1.127','192.168.1.10','192.168.2.1','300.1.1.1'])assert.equal(nextHop({...ipPreset('split'),gateway}).status,'invalid-gateway',gateway);
});
test('invalid, reserved and local destinations do not animate ordinary unicast to a fictitious next hop',()=>{
 for(const source of ['bad','192.168.1.0','192.168.1.255','127.0.0.1','224.0.0.1','169.254.1.1'])assert.equal(nextHop({...ipPreset('same'),source}).status,'invalid',source);
 for(const destination of ['192.168.1.0','192.168.1.255','255.255.255.255'])assert.equal(nextHop({...ipPreset('same'),destination}).status,'invalid',destination);
 assert.equal(nextHop({...ipPreset('same'),destination:'192.168.1.10'}).status,'self');
 assert.equal(nextHop({...ipPreset('same'),prefix:31}).status,'invalid');
});
test('splitting /24 covers every address once with contiguous and aligned child ranges',()=>{
 for(let prefix=24;prefix<=28;prefix++){
  const blocks=split24('192.168.1.99',prefix),parent=subnetInfo('192.168.1.0',24)!;
  assert.equal(blocks.length,2**(prefix-24));assert.equal(blocks[0].network,parent.network);assert.equal(blocks.at(-1)!.last,parent.last);
  assert.equal(blocks.reduce((sum,b)=>sum+b.size,0),256);
  blocks.forEach((b,i)=>{assert.equal(b.network%b.size,0);if(i)assert.equal(blocks[i-1].last+1,b.network);});
 }
 assert.deepEqual(split24('192.168.1.0',26).map(b=>b.network%256),[0,64,128,192]);
 assert.throws(()=>split24('192.168.1.0',23),RangeError);
});
test('IPv4 curriculum exposes seven independently addressable lessons with their own story and questions',()=>{
 assert.equal(ipLessons.length,7);assert.equal(catalogLessons.filter(l=>l.topic==='ipv4').length,7);
 for(const {id} of ipLessons){
  const key=`ipv4/${id}`;assert.equal(catalogLessons.find(l=>l.key===key)?.href,`#/network/${key}`);
  assert.ok(ipStories[key].scenes.length>=6);assert.equal(quizBank[key].length,4);assert.equal(ipQuestionSets[id].length,4);
 }
 assert.equal(Object.values(ipStories).reduce((n,s)=>n+s.scenes.length,0),44);
 assert.ok(!catalogLessons.some(l=>l.key==='ipv4/subnet'));
 assert.equal(searchCatalog('AND')[0]?.href,'#/network/ipv4/and');
 assert.ok(searchCatalog('默认网关').some(l=>l.href==='#/network/ipv4/gateway'));
});
test('each octet bit switch reconstructs the decimal value and toggles exactly its own weight',()=>{
 for(let value=0;value<256;value++){
  const bits=octetBits(value);assert.equal(bits.length,8);
  assert.equal(OCTET_WEIGHTS.reduce((sum,w,i)=>sum+Number(bits[i])*w,0),value);
  OCTET_WEIGHTS.forEach((w,i)=>{const changed=octetBits(value^w);assert.equal(changed.split('').filter((b,j)=>b!==bits[j]).length,1);assert.notEqual(changed[i],bits[i]);});
 }
});
test('progressive AND columns preserve input bits and reproduce both course examples',()=>{
 for(const [address,prefix,group,expected] of [['192.168.10.108',27,3,96],['151.188.5.42',9,1,128]] as const){
  const cols=andColumns(address,prefix,group);assert.equal(cols.length,8);
  assert.equal(cols.reduce((sum,c)=>sum+c.result*c.weight,0),expected);
  cols.forEach(c=>assert.equal(c.result,c.a&&c.mask?1:0));
 }
 assert.deepEqual(andColumns('192.168.10.108',27,3).map(c=>c.result),[0,1,1,0,0,0,0,0]);
 assert.deepEqual(andColumns('invalid',27,3),[]);
});
test('same-network lesson uses the same sending mask for both comparisons without requiring a gateway',()=>{
 assert.deepEqual(compareNetworks('192.168.1.10','192.168.1.200',24),{source:'192.168.1.0',destination:'192.168.1.0',same:true,mask:'255.255.255.0'});
 assert.equal(compareNetworks('192.168.1.10','192.168.1.200',25)?.same,false);
 assert.equal(compareNetworks('192.168.1.10','192.168.1.200',25)?.destination,'192.168.1.128');
 assert.equal(compareNetworks('invalid','192.168.1.200',25),null);
});
test('address roles change with the subnet boundary rather than with an octet suffix rule',()=>{
 assert.equal(addressRole('192.168.1.127',24)?.role,'可用主机地址');
 assert.equal(addressRole('192.168.1.127',25)?.role,'广播地址');
 assert.equal(addressRole('192.168.10.96',27)?.role,'网络地址');
 assert.equal(addressRole('192.168.10.126',27)?.role,'可用主机地址');
 assert.equal(addressRole('192.168.10.127',27)?.role,'广播地址');
 assert.equal(addressRole('192.168.10.128',27)?.role,'网络地址');
 assert.equal(addressRole('192.168.1.10',31)?.role,'点到点端点');
 assert.equal(addressRole('192.168.1.10',32)?.role,'单地址');
});

test('EtherChannel distinguishes static mode from all LACP mode combinations',()=>{
 for(const left of ['on','active','passive'] as const)for(const right of ['on','active','passive'] as const){
  const expected=(left==='on'&&right==='on')||(left!=='on'&&right!=='on'&&(left==='active'||right==='active'));
  assert.equal(channelAgreement(left,right).compatible,expected,`${left}/${right}`);
 }
});
test('aggregated capacity grows while one fixed flow remains limited to one physical member',()=>{
 const single=channelModel(channelPreset('single'));assert.equal(single.capacity,200);assert.equal(single.total,100);assert.deepEqual(single.flows.map(f=>f.member),[1]);
 const multi=channelModel(channelPreset('multi'));assert.equal(multi.capacity,200);assert.equal(multi.total,160);assert.deepEqual(multi.flows.map(f=>f.member),[1,2]);
 const separate=channelModel(channelPreset('separate'));assert.equal(separate.capacity,100);assert.equal(separate.total,100);assert.deepEqual(separate.flows.map(f=>f.member),[1,1]);
});
test('identical destination hash keys collide rather than creating perfect load balance',()=>{
 const collision=channelModel(channelPreset('collision'));assert.equal(collision.capacity,200);assert.equal(collision.total,100);
 assert.deepEqual(collision.lanes.map(l=>l.requested),[240,0]);assert.deepEqual(collision.flows.map(f=>f.member),[1,1,1]);
 assert.equal(channelHash('0200.0000.0010',[1,2]),channelHash('0200.0000.0010',[1,2]));
 assert.equal(channelHash('0200.0000.0010',[]),null);
});
test('member failure remaps only subsequent traffic and never invents capacity or a usable dead member',()=>{
 const before=channelModel(channelStoryConfig(5));assert.deepEqual(before.flows.map(f=>f.member),[null,2]);assert.equal(before.status,'reselecting');
 const after=channelModel(channelStoryConfig(6));assert.deepEqual(after.flows.map(f=>f.member),[2,2]);assert.equal(after.capacity,100);assert.equal(after.total,100);
 const down=channelModel({...channelPreset('multi'),up:[false,false]});assert.equal(down.status,'down');assert.equal(down.total,0);assert.ok(down.flows.every(f=>f.member===null));
 assert.deepEqual(channelModel(channelStoryConfig(5)),before,'rewinding must not retain the remapped path');
});
test('failed negotiation is not misreported as zero total network connectivity',()=>{
 const silent=channelModel(channelPreset('silent'));assert.equal(silent.status,'unformed');assert.equal(silent.capacity,null);assert.equal(silent.total,null);assert.deepEqual(silent.active,[]);
 const mismatch=channelModel({...channelPreset('multi'),right:'active'});assert.equal(mismatch.status,'unformed');assert.equal(mismatch.total,null);
 assert.equal(channelModel(channelPreset('lacp')).status,'formed');
});
test('all classroom allocations obey requested rates and per-member capacity bounds',()=>{
 for(const flowCount of [1,2,3] as const)for(const demand of [50,80,160])for(const rule of ['source','destination'] as const)for(let mask=0;mask<4;mask++){
  const config:ChannelConfig={...channelPreset('multi'),flowCount,demand,rule,up:[!!(mask&1),!!(mask&2)]};
  const state=channelModel(config);assert.ok(state.total!<=state.capacity!);assert.ok(state.total!<=flowCount*demand);
  assert.ok(Math.abs(state.flows.reduce((sum,f)=>sum+f.rate,0)-state.total!)<1e-8);
  for(const flow of state.flows){assert.ok(flow.rate>=0&&flow.rate<=demand);assert.ok(flow.member===null||config.up[flow.member-1]);}
  for(const lane of state.lanes)assert.ok(lane.rate<=100&&lane.rate<=lane.requested);
 }
});
test('EtherChannel story and searchable catalog cover the same nine teaching cases',()=>{
 assert.deepEqual(Array.from({length:9},(_,step)=>channelModel(channelStoryConfig(step)).status),['separate','formed','formed','formed','formed','reselecting','formed','formed','unformed']);
 assert.equal(searchCatalog('LACP 负载分担')[0]?.key,'etherchannel/bundle');
});

test('STP selects minimum bridge ID and blocks only the losing port on the redundant segment',()=>{
 const tree=stpTree();assert.equal(tree.root,'S1');assert.deepEqual(tree.costs,{S1:0,S2:19,S3:19});
 assert.deepEqual(tree.active,['12','13']);assert.deepEqual(stpPath(tree.active),['S2','S1','S3']);
 assert.deepEqual(tree.ports.filter(p=>p.role==='Altn'),[{switch:'S3',port:'Fa0/2',edge:'23',role:'Altn'}]);
 assert.equal(tree.ports.find(p=>p.switch==='S2'&&p.edge==='23')?.role,'Desg');
 assert.equal(stpTree({S1:4096,S2:4096,S3:4096}).root,'S1','equal priorities use MAC ordering');
 assert.equal(stpTree({S1:4096,S2:4096,S3:0}).root,'S3','priority precedes MAC ordering');
});
test('every root and single-link failure leaves a connected acyclic two-edge forwarding tree',()=>{
 for(const root of STP_SWITCHES)for(const down of [null,...STP_LINKS.map(l=>l.id)]){
  const tree=stpTree(stpPriorities(root),down);assert.equal(tree.root,root);assert.equal(tree.active.length,2);
  if(down)assert.ok(!tree.active.includes(down));
  for(const from of STP_SWITCHES)for(const to of STP_SWITCHES)assert.ok(stpPath(tree.active,from,to).length>0);
  for(const sw of STP_SWITCHES)assert.equal(tree.ports.filter(p=>p.switch===sw&&p.role==='Root').length,sw===root?0:1);
 }
});
test('recovering STP port cannot forward in blocking, listening, or learning; completed recovery uses new route',()=>{
 for(const phase of [0,1,2,3] as const){const s=stpRecovery(STP_PRIORITIES,'13',phase);assert.deepEqual(s.path,[]);assert.ok(!s.active.includes('23'));assert.equal(s.states.find(p=>p.switch==='S3'&&p.edge==='23')?.state,['BLK','BLK','LIS','LRN'][phase]);}
 const done=stpRecovery(STP_PRIORITIES,'13',4);assert.deepEqual(done.path,['S2','S3']);assert.equal(done.after.costs.S3,38);
 assert.equal(done.states.find(p=>p.switch==='S3'&&p.edge==='23')?.state,'FWD');
 assert.deepEqual(stpRecovery(STP_PRIORITIES,'13',0).path,[],'rewinding must remove newly enabled data path');
});
test('a failure on the redundant segment does not interrupt a surviving data path',()=>{
 for(const phase of [0,1,2,3,4] as const){const s=stpRecovery(stpPriorities('S2'),'13',phase);assert.deepEqual(s.opening,[]);assert.deepEqual(s.path,['S2','S3']);}
});
test('broadcast traversal dies out in the forwarding tree but persists around the unprotected triangle',()=>{
 const tree=stpFloodRounds(stpTree().active,9),loop=stpFloodRounds(['12','13','23'],9);
 assert.equal(tree[0].length,1);assert.equal(tree[1].length,1);assert.ok(tree.slice(2).every(round=>round.length===0));
 assert.ok(loop.every(round=>round.length===2));assert.ok(loop.flat().filter(h=>h.to==='S3').length>1);
 assert.equal(searchCatalog('STP 根桥')[0]?.key,'stp/tree');
});

test('VLAN division changes the broadcast domain without changing physical single-switch connectivity',()=>{
 assert.deepEqual(vlanBroadcast('A',{...VLAN_DEFAULT,dual:false,divided:false}).recipients,['B','C','D']);
 assert.deepEqual(vlanBroadcast('A',{...VLAN_DEFAULT,dual:false}).recipients,['B']);
 assert.deepEqual(vlanBroadcast('C',{...VLAN_DEFAULT,dual:false}).recipients,['D']);
 assert.deepEqual(vlanBroadcast('A',VLAN_DEFAULT).recipients,['B']);
 assert.deepEqual(vlanBroadcast('C',VLAN_DEFAULT).recipients,['D']);
});
test('both trunk allowed lists and the physical link can independently stop a VLAN',()=>{
 const first=vlanBroadcast('C',{...VLAN_DEFAULT,allowS1:[1,10]});assert.equal(first.stop,'s1-filter');assert.equal(first.leavesS1,false);assert.equal(first.tag,null);assert.deepEqual(first.recipients,[]);
 const second=vlanBroadcast('C',{...VLAN_DEFAULT,allowS2:[1,10]});assert.equal(second.stop,'s2-filter');assert.equal(second.leavesS1,true);assert.equal(second.tag,20);assert.deepEqual(second.recipients,[]);
 assert.deepEqual(vlanBroadcast('A',{...VLAN_DEFAULT,allowS1:[1,10],allowS2:[1,10]}).recipients,['B']);
 assert.equal(vlanBroadcast('A',{...VLAN_DEFAULT,linkUp:false}).stop,'link-down');
 assert.equal(vlanBroadcast('A',{...VLAN_DEFAULT,divided:false}).tag,null);
});
test('access-port reassignment changes membership and never turns a trunk into a router',()=>{
 const reassigned={...VLAN_DEFAULT,bVlan:20 as const};
 assert.deepEqual(vlanBroadcast('A',reassigned).recipients,[]);
 assert.deepEqual(vlanBroadcast('C',reassigned).recipients,['B','D']);
 for(let flags=0;flags<16;flags++)for(const bVlan of [10,20] as const)for(const source of ['A','C'] as const){
  const config={...VLAN_DEFAULT,bVlan,allowS1:([1,...(flags&1?[10]:[]),...(flags&2?[20]:[])] as (1|10|20)[]),allowS2:([1,...(flags&4?[10]:[]),...(flags&8?[20]:[])] as (1|10|20)[])};
  const result=vlanBroadcast(source,config);
  assert.ok(!result.recipients.includes(source));assert.equal(new Set(result.recipients).size,result.recipients.length);
  for(const h of VLAN_HOSTS)assert.equal(result.recipients.includes(h),h!==source&&hostVlan(h,config)===result.vlan&&config.allowS1.includes(result.vlan)&&config.allowS2.includes(result.vlan));
 }
});
test('the eight VLAN story scenes use the same forwarding rules as the interactive lab',()=>{
 const recipients=[['B','C','D'],['B'],['B'],[],['B'],['D'],[],['B']];
 for(let step=0;step<recipients.length;step++){const {source,config}=vlanStoryState(step);assert.deepEqual(vlanBroadcast(source,config).recipients,recipients[step]);}
 assert.equal(searchCatalog('802.1Q Trunk')[0]?.key,'vlan/isolation');
});

test('directory reaches every published lesson once and preserves layer routes',()=>{
 assert.deepEqual(catalogLessons.map(item=>item.key).sort(),Object.keys(quizBank).sort());
 assert.equal(new Set(catalogLessons.map(item=>item.href)).size,totalLessonCount);
 assert.deepEqual([0,1,2,3,4].map(layer=>catalogLessons.filter(item=>item.layer===layer).length),[30,7,25,7,9]);
 for(const item of catalogLessons)assert.equal(item.href,`#/${['physical','datalink','network','transport','application'][item.layer]}/${item.key}`);
});

test('directory search accepts classroom terms, aliases, case and combined terms',()=>{
 assert.deepEqual(searchCatalog('  cRc  ').map(item=>item.key),['ethernet/crc']);
 assert.deepEqual(searchCatalog('星链 飞机').map(item=>item.key),['radio/aviation']);
 assert.ok(searchCatalog('海缆').some(item=>item.key==='fiber/global-map'));
 assert.ok(searchCatalog('t568b').some(item=>item.key==='twisted/wiring'));
 assert.deepEqual(searchCatalog('不存在的课堂演示'),[]);assert.deepEqual(searchCatalog('  '),[]);
});

test('directory restores valid choices and recovers malformed or outdated saved choices',()=>{
 assert.deepEqual(validCatalogSelection({layer:0,topic:'fiber'}),{layer:0,topic:'fiber'});
 assert.deepEqual(validCatalogSelection({layer:1,topic:'twisted'}),{layer:1,topic:'ethernet'});
 assert.deepEqual(validCatalogSelection({layer:4,topic:'fiber'}),{layer:4,topic:'dns'});
 for(const value of [null,undefined,42,'broken',{layer:99},{layer:-1},{layer:0.5},{layer:'1'}])assert.deepEqual(validCatalogSelection(value),{layer:0,topic:'twisted'});
});

test('every published non-switch lesson has its own complete beginner story and question',()=>{
 const expected=Object.keys(quizBank).filter(key=>key!=='switching/learning');
 assert.deepEqual(Object.keys(lessonStories).sort(),expected.sort());
 for(const [key,story] of Object.entries(lessonStories)){
  assert.ok(story.scenes.length>=5,key);assert.equal(new Set(story.scenes.map(s=>s.title)).size,story.scenes.length,key);
  assert.ok(story.terms.length>0&&story.boundary.length>20,key);
  const question=story.question;assert.ok(question.choices.length>=2);assert.ok(question.correct>=0&&question.correct<question.choices.length);assert.ok(question.why.length>10);
  for(const scene of story.scenes)assert.ok(scene.title&&scene.body.length>=20&&scene.cue,key);
 }
});
test('beginner playback waits for reading, supports pause, and stops at the final question',()=>{
 const start={...lessonClockStart,elapsed:0,running:true,auto:true};
 assert.equal(advanceLesson(start,LESSON_MOTION_MS,5).scene,0);
 assert.equal(advanceLesson(start,LESSON_READ_MS-1,5).scene,0);
 assert.deepEqual(advanceLesson(start,LESSON_READ_MS,5),{scene:1,elapsed:0,running:true,auto:true});
 const final={...start,scene:4};assert.deepEqual(advanceLesson(final,LESSON_READ_MS,5),{scene:4,elapsed:LESSON_READ_MS,running:false,auto:false});
 const paused={...start,running:false,elapsed:600};assert.deepEqual(advanceLesson(paused,99999,5),paused);
 assert.equal(advanceLesson(start,-10,5).elapsed,0);
});
test('manual beginner scenes freeze after motion and do not advance without a click',()=>{
 for(const story of Object.values(lessonStories)){
  const state={scene:2,elapsed:0,running:true,auto:false};
  const stopped=advanceLesson(state,LESSON_MOTION_MS,story.scenes.length);
  assert.deepEqual(stopped,{...state,elapsed:LESSON_MOTION_MS,running:false});
  assert.deepEqual(advanceLesson(stopped,100000,story.scenes.length),stopped);
 }
});
test('beginner CRC uses the same polynomial calculation and preserves the leading remainder zeros',()=>{
 const example=crcCodeword('1101','1011');assert.equal(example.padded,'1101000');assert.equal(example.remainder,'001');assert.equal(example.codeword,'1101001');
 assert.deepEqual(example.steps.map(s=>[s.before.slice(s.offset,s.offset+4),s.after.slice(s.offset,s.offset+4)]),[['1101','0110'],['1100','0111'],['1110','0101'],['1010','0001']]);
 assert.equal(binaryDivision(example.codeword,'1011').remainder,'000');assert.equal(binaryDivision(example.padded,'1011').remainder,'001');
});

test('every published lesson has at least three valid, distinct questions with explanations',()=>{
 const suites={...media,...Object.fromEntries(physicalTopics.map(t=>[t.id,t.info])),ethernet:ethernetSuite,switching:switchingSuite,vlan:vlanSuite,stp:stpSuite,etherchannel:channelSuite,ipv4:ipv4Suite,arp:arpSuite,routing:routingSuite,icmp:icmpSuite,nat:natSuite,datagram:datagramSuite,endpoints:endpointsSuite,tcp:tcpSuite,dns:dnsSuite,dhcp:dhcpSuite,http:httpSuite,ftp:ftpSuite,email:emailSuite,journey:journeySuite,intervlan:interVlanSuite,acl:aclSuite,ipv6:ipv6Suite,hsrp:hsrpSuite,vpn:vpnSuite,comparison:comparisonSuite,wifi:wifiSuite};
 const keys=Object.entries(suites).flatMap(([section,suite])=>suite.lessons.map(l=>`${section}/${l.id}`));
 assert.deepEqual(Object.keys(quizBank).sort(),keys.sort());
 assert.equal(keys.length,totalLessonCount);
 for(const key of keys){const questions=quizBank[key];assert.ok(questions.length>=3,key);assert.equal(new Set(questions.map(q=>q.q)).size,questions.length,key);
  for(const q of questions){assert.ok(q.q.length>5&&q.why.length>10);assert.ok(q.answers.length>=2);assert.equal(new Set(q.answers).size,q.answers.length);assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.answers.length);}
 }
});

test('an unknown unicast learns only the source and retains its destination while flooding',()=>{
 const table=Object.freeze([]),frame={source:'A',destination:'B'} as const;
 const result=processLearningFrame(table,frame,'direct',1);
 assert.equal(result.decision,'unknown');assert.deepEqual(result.egress,[2,5]);assert.equal(result.targetMac,SWITCH_MAC.B);
 assert.deepEqual(result.learned,[{mac:SWITCH_MAC.A,port:1,vlan:1,lastSeen:1}]);
 assert.deepEqual(result.accepted,['B']);assert.deepEqual(result.discarded,['C']);assert.deepEqual(result.before,[]);
 assert.deepEqual(processLearningFrame(table,frame,'direct',1),result,'replay and rewind must not accumulate entries');
});
test('a reply teaches B and unicasts to A; only the new source refreshes its timer',()=>{
 const first=processLearningFrame([],{source:'A',destination:'B'},'direct',1);
 const saved=structuredClone(first.learned);
 const reply=processLearningFrame(first.learned,{source:'B',destination:'A'},'direct',2);
 assert.equal(reply.decision,'known');assert.deepEqual(reply.egress,[1]);assert.deepEqual(reply.accepted,['A']);assert.deepEqual(reply.discarded,[]);
 assert.deepEqual(first.learned,saved);assert.equal(reply.learned.length,2);
 const third=processLearningFrame(reply.learned,{source:'A',destination:'B'},'direct',80);
 assert.deepEqual(third.egress,[2]);assert.equal(third.learning,'refresh');
 assert.equal(third.learned.find(e=>e.mac===SWITCH_MAC.A)!.lastSeen,80);
 assert.equal(third.learned.find(e=>e.mac===SWITCH_MAC.B)!.lastSeen,2);
});
test('broadcast floods even with a complete table and is never learned as a source',()=>{
 const result=processLearningFrame(seedMacTable(['A','B','C'],'direct'),{source:'A',destination:'broadcast'},'direct',1);
 assert.equal(result.decision,'broadcast');assert.equal(result.targetMac,BROADCAST_MAC);assert.deepEqual(result.egress,[2,5]);
 assert.deepEqual(result.accepted,['B','C']);assert.deepEqual(result.discarded,[]);assert.equal(result.learned.length,3);
 assert.ok(result.learned.every(e=>e.mac!==BROADCAST_MAC));
});
test('same-port filtering preserves local Hub delivery and one port may reach several MACs',()=>{
 const result=processLearningFrame(seedMacTable(['B'],'shared'),{source:'A',destination:'B'},'shared',1);
 assert.equal(result.decision,'filter');assert.deepEqual(result.egress,[]);assert.deepEqual(result.local,['B']);assert.deepEqual(result.accepted,['B']);
 assert.deepEqual(result.learned.map(e=>e.port),[1,1]);
 const incoming=processLearningFrame(result.learned,{source:'C',destination:'A'},'shared',2);
 assert.deepEqual(incoming.egress,[1]);assert.deepEqual(incoming.viaSwitch,['A','B']);assert.deepEqual(incoming.accepted,['A']);assert.deepEqual(incoming.discarded,['B']);
});
test('aging removes an inactive destination at the threshold and the current source relearns',()=>{
 const table=seedMacTable(['A','B'],'direct',1),saved=structuredClone(table);
 assert.equal(ageMacTable(table,300).length,2);assert.equal(ageMacTable(table,301).length,0);assert.deepEqual(table,saved);
 const result=processLearningFrame(table,{source:'A',destination:'B'},'direct',302);
 assert.equal(result.expired.length,2);assert.deepEqual(result.before,[]);assert.equal(result.learned.length,1);
 assert.equal(result.learning,'new');assert.equal(result.decision,'unknown');assert.deepEqual(result.egress,[2,5]);
});
test('source movement updates one VLAN entry while another VLAN cannot resolve the destination',()=>{
 const table=[{mac:SWITCH_MAC.A,port:5,vlan:1,lastSeen:0},{mac:SWITCH_MAC.A,port:5,vlan:2,lastSeen:0},{mac:SWITCH_MAC.B,port:2,vlan:2,lastSeen:0}];
 const result=processLearningFrame(table,{source:'A',destination:'B'},'direct',1);
 assert.equal(result.learning,'move');assert.equal(result.learned.length,3);assert.equal(result.learned.find(e=>e.mac===SWITCH_MAC.A&&e.vlan===1)!.port,1);
 assert.equal(result.learned.find(e=>e.mac===SWITCH_MAC.A&&e.vlan===2)!.port,5);assert.equal(result.decision,'unknown');assert.equal(result.target,undefined);
});
test('all valid classroom frames exclude ingress and disconnected ports from forwarding',()=>{
 for(const topology of ['direct','shared'] as const)for(const source of SWITCH_HOSTS)for(const destination of [...SWITCH_HOSTS,'broadcast'] as const){
  if(source===destination)continue;
  for(const table of [[],seedMacTable([...SWITCH_HOSTS],topology)]){
   const result=processLearningFrame(table,{source,destination},topology,1);
   assert.ok(result.egress.every(port=>port!==switchPort(source,topology)&&switchPorts(topology).includes(port)));
   assert.equal(new Set(result.reached).size,result.reached.length);assert.ok(!result.reached.includes(source));
   if(destination!=='broadcast')assert.deepEqual(result.accepted,[destination]);
   else assert.deepEqual(result.accepted,SWITCH_HOSTS.filter(host=>host!==source));
  }
 }
 assert.throws(()=>processLearningFrame([],{source:'A',destination:'A'},'direct',1));
});

test('beginner story never learns the recipient merely because its frame was delivered',()=>{
 assert.deepEqual(storyState(0).known,[]);assert.deepEqual(storyState(1).known,[]);
 assert.deepEqual(storyState(2,0).known,[]);assert.deepEqual(storyState(2,.8).known,['A']);
 for(const index of [3,4,5,6])assert.deepEqual(storyState(index).known,['A']);
 assert.deepEqual(storyState(7,0).known,['A']);assert.deepEqual(storyState(7,1).known,['A','B']);
 assert.deepEqual(storyState(10).known,['A','B']);assert.deepEqual(storyState(2,0).known,[],'rewind must restore the story state');
 assert.ok(SWITCH_STORY.every((_,index)=>!storyState(index).known.includes('C')));
});
test('all three story deliveries use real switch decisions and carry unchanged destinations',()=>{
 assert.deepEqual(STORY_TRANSACTIONS.map(r=>r.egress),[[2,5],[1],[2]]);
 assert.deepEqual(STORY_TRANSACTIONS.map(r=>r.targetMac),[SWITCH_MAC.B,SWITCH_MAC.A,SWITCH_MAC.B]);
 assert.deepEqual(STORY_TRANSACTIONS[0].discarded,['C']);assert.deepEqual(STORY_TRANSACTIONS[1].discarded,[]);
 assert.equal(STORY_TRANSACTIONS[2].learned.find(e=>e.mac===SWITCH_MAC.B)!.lastSeen,2);
});
test('story playback holds each manual scene and stops automatically at thought questions',()=>{
 assert.equal(advanceStory(STORY_START,500),STORY_START);
 const manual={index:1,elapsed:0,running:true,auto:false};
 assert.equal(advanceStory(manual,STORY_MOTION_MS-1).running,true);
 assert.deepEqual(advanceStory(manual,STORY_MOTION_MS),{...manual,elapsed:STORY_MOTION_MS,running:false});
 const auto={...manual,auto:true};
 assert.equal(advanceStory(auto,STORY_MOTION_MS+1000).index,1,'leave time to read after motion finishes');
 assert.deepEqual(advanceStory(auto,STORY_READ_MS),{...auto,index:2,elapsed:0});
 for(const index of [5,10])assert.deepEqual(advanceStory({...auto,index},STORY_READ_MS),{index,elapsed:STORY_READ_MS,running:false,auto:false});
});

test('untagged Ethernet length boundaries include FCS and exclude preamble/SFD',()=>{
 assert.deepEqual(ethernetLengths(28),{payload:28,padding:18,body:46,header:14,fcs:4,frame:64,onWire:72});
 for(const size of [0,1,28,45,46])assert.equal(ethernetLengths(size).frame,64);
 assert.equal(ethernetLengths(47).frame,65);assert.equal(ethernetLengths(1500).frame,1518);
 assert.throws(()=>ethernetLengths(1501));assert.throws(()=>ethernetLengths(-1));assert.throws(()=>ethernetLengths(28.5));
});
test('Ethernet CRC-32 uses the standard check vector and includes padding',()=>{
 assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);assert.equal(crc32([]),0);
 const frame=ethernetSample(28),back=ethernetSample(28,true);
 assert.deepEqual(frame.headerBytes,[2,0,0,0,0,11,2,0,0,0,0,10,8,0]);assert.equal(frame.covered.length,60);
 assert.notEqual(frame.fcs,crc32(frame.covered.slice(0,42)));assert.notEqual(frame.fcs,back.fcs);
 assert.equal(frame.source,back.destination);assert.equal(frame.destination,back.source);
 assert.equal(ethernetSample(1500).covered.length,1514);
});
test('frame samples contain internally valid IPv4 and ICMP lengths and checksums',()=>{
 for(const size of [28,46,100,1500])for(const reverse of [false,true]){
  const bytes=ipv4Sample(size,reverse);assert.equal(bytes.length,size);assert.equal((bytes[2]<<8)+bytes[3],size);
  assert.equal(bytes[9],1);assert.equal(bytes[20],reverse?0:8);
  assert.equal(internetChecksum(bytes.slice(0,20)),0);assert.equal(internetChecksum(bytes.slice(20)),0);
 }
});
test('polynomial division matches independent published and classroom examples',()=>{
 const lecture=crcCodeword('11010111','1101');assert.equal(lecture.remainder,'001');assert.equal(lecture.codeword,'11010111001');
 const classroom=crcCodeword('1101011011','10011');assert.equal(classroom.remainder,'1110');assert.equal(classroom.codeword,'11010110111110');
 assert.equal(binaryDivision(classroom.codeword,'10011').remainder,'0000');
 assert.equal(crcCodeword('00000000','10011').remainder,'0000');
 assert.throws(()=>binaryDivision('10x01','1011'));assert.throws(()=>binaryDivision('101010','0011'));
});
test('every 8-bit data word round-trips and every single-bit error is detected for each offered generator',()=>{
 for(const g of ['1011','1101','10011'])for(let n=0;n<256;n++){
  const data=n.toString(2).padStart(8,'0'),encoded=crcCodeword(data,g);
  assert.equal(encoded.codeword.slice(0,8),data);assert.equal(encoded.remainder.length,g.length-1);
  assert.equal(binaryDivision(encoded.codeword,g).remainder,'0'.repeat(g.length-1));
  for(let i=0;i<encoded.codeword.length;i++){
   const error='0'.repeat(i)+'1'+'0'.repeat(encoded.codeword.length-i-1);
   assert.ok(binaryDivision(xorBits(encoded.codeword,error),g).remainder.includes('1'));
  }
 }
});
test('division traces preserve leading zeros and a generator-multiple error demonstrates undetected corruption',()=>{
 for(const g of ['1011','1101','10011']){
  const encoded=crcCodeword('1101011011',g),mask=undetectedMask(encoded.codeword.length,g),received=xorBits(encoded.codeword,mask);
  assert.notEqual(received,encoded.codeword);assert.notEqual(received.slice(0,10),encoded.codeword.slice(0,10));
  assert.equal(binaryDivision(received,g).remainder,'0'.repeat(g.length-1));
  let current=encoded.padded;
  for(const s of encoded.steps){assert.equal(s.before,current);assert.equal(xorBits(s.before,s.operand),s.after);assert.equal(s.after.slice(0,s.offset+1),'0'.repeat(s.offset+1));current=s.after;}
  assert.equal(current.slice(-(g.length-1)),encoded.remainder);
 }
});

test('CRC teaching windows explain the first XOR, zero-leading rounds, and the last remainder without inventing bits',()=>{
 const encoded=crcCodeword('1101011011','10011');
 assert.deepEqual(crcWindow(encoded.steps[0],5),{before:'11010',operand:'10011',after:'01001',tail:'1001',nextBit:'1',next:'10011',nextPosition:6});
 assert.deepEqual(crcWindow(encoded.steps[1],5),{before:'10011',operand:'10011',after:'00000',tail:'0000',nextBit:'1',next:'00001',nextPosition:7});
 assert.deepEqual(crcWindow(encoded.steps[2],5),{before:'00001',operand:'00000',after:'00001',tail:'0001',nextBit:'0',next:'00010',nextPosition:8});
 assert.deepEqual(crcWindow(encoded.steps[9],5),{before:'01110',operand:'00000',after:'01110',tail:'1110',nextBit:null,next:'1110',nextPosition:null});
 assert.equal(crcCodeword('1101','1011').codeword,'1101001');
 for(const g of ['10011','1011','1101'])for(let length=4;length<=12;length++)for(const data of ['0'.repeat(length),'1'.repeat(length),'101100101100'.slice(0,length)]){
  const code=crcCodeword(data,g);
  for(const division of [code,binaryDivision(code.codeword,g)])for(let i=0;i<division.steps.length;i++){
   const w=crcWindow(division.steps[i],g.length);
   assert.equal(w.after[0],'0');assert.equal(xorBits(w.before,w.operand),w.after);
   if(i+1<division.steps.length)assert.equal(w.next,crcWindow(division.steps[i+1],g.length).before);
   else{assert.equal(w.nextBit,null);assert.equal(w.tail,division.remainder);}
  }
 }
});

test('CRC teaching progresses through preparation, align/XOR/bring-down, remainder and codeword, with rewind-safe history',()=>{
 for(let rounds=4;rounds<=12;rounds++)for(const sender of [true,false]){
  const scenes=crcTeachingScenes(rounds,sender),roundScenes=scenes.filter(s=>['align','xor','shift'].includes(s.kind));
  assert.deepEqual(scenes.slice(0,sender?2:1).map(s=>s.kind),sender?['degree','append']:['received']);
  assert.equal(roundScenes.length,rounds*3);
  for(let i=0;i<rounds;i++){
   const group=roundScenes.slice(i*3,i*3+3);
   assert.deepEqual(group.map(s=>s.kind),['align','xor','shift']);
   assert.deepEqual(group.map(s=>s.round),[i,i,i]);
   assert.deepEqual(group.map(s=>s.completedRounds),[i,i,i+1]);
  }
  assert.equal(scenes.at(-1)!.kind,sender?'codeword':'remainder');
  assert.equal(scenes.at(-1)!.completedRounds,rounds);
  assert.ok(sender||!scenes.some(s=>s.kind==='append'||s.kind==='codeword'));
 }
});

test('link delay units and independent parameters give correct first and last arrival times',()=>{
 assert.deepEqual(linkTimes(12000,1e6,1200,200000),{sendMs:12,propMs:6,totalMs:18});
 assert.deepEqual(linkTimes(12000,2e6,1200,200000),{sendMs:6,propMs:6,totalMs:12});
 assert.deepEqual(linkTimes(8,2000,600,200000),{sendMs:4,propMs:3,totalMs:7});
 const fast=linkTimes(6000,4e6,2400,200000);assert.ok(fast.sendMs<fast.propMs);assert.equal(fast.totalMs,13.5);
});
test('receiver reveals only complete bits, with deterministic backward seeking',()=>{
 assert.equal(completeBits(6,12000,1e6,6),0);
 assert.equal(completeBits(6.0009,12000,1e6,6),0);
 assert.equal(completeBits(6.001,12000,1e6,6),1);
 assert.equal(completeBits(17.999,12000,1e6,6),11999);
 assert.equal(completeBits(18,12000,1e6,6),12000);
 assert.equal(completeBits(200,12000,1e6,6),12000);
 assert.equal(completeBits(0,12000,1e6,6),0);
});
test('signal segments preserve front/tail propagation and leave the link at completion',()=>{
 assert.equal(signalSegment(0,0,12,12,6),null);
 assert.deepEqual(signalSegment(3,0,12,12,6),{left:1/3,right:.5});
 assert.equal(signalSegment(7,0,12,12,6),null);
 for(const [send,prop] of [[12,6],[1.5,12],[12,3]])for(let i=0;i<12;i++){
  assert.equal(signalSegment(send+prop,i,12,send,prop),null);
  for(let t=0;t<send+prop;t+=.125){const segment=signalSegment(t,i,12,send,prop);if(segment){assert.ok(segment.left>=0&&segment.right<=1);assert.ok(segment.left<segment.right);}}
 }
});
test('direction schedules enforce simplex, half-duplex exclusion and full-duplex overlap',()=>{
 assert.equal(directionSchedule('simplex',true).b,null);
 const half=directionSchedule('half',true),full=directionSchedule('full',true);
 assert.ok(half.b!.start>=half.a.end);assert.equal(half.b!.end-half.b!.start,4);
 assert.deepEqual(full.a,full.b);
 for(const mode of ['simplex','half','full'] as const)assert.equal(directionSchedule(mode,false).b,null);
});
test('serial/parallel comparison depends on lane rate, counts and complete groups',()=>{
 assert.equal(serialization(12,1,1).durationUs,12);assert.equal(serialization(12,4,1).durationUs,3);
 assert.equal(serialization(12,1,4).durationUs,serialization(12,4,1).durationUs);
 assert.ok(serialization(12,1,8).durationUs<serialization(12,4,1).durationUs);
 assert.equal(serialization(13,4,1).durationUs,4);
});
test('parallel skew can mix old and new data; aligned or sufficiently late samples recover words',()=>{
 const delays=[0,.2,.4,.6];
 assert.equal(captureWord(1,.5,delays),'0100');
 assert.equal(captureWord(0,.25,[0,.8/3,1.6/3,.8]),'1000');
 for(let i=0;i<3;i++){
  assert.equal(captureWord(i,.9,delays),PARALLEL_WORDS[i]);
  assert.equal(captureWord(i,.25,[0,0,0,0]),PARALLEL_WORDS[i]);
 }
 assert.equal(laneValue(0,3,.6),'0');assert.equal(laneValue(1.599,3,.6),'0');assert.equal(laneValue(1.601,3,.6),'1');
});
test('FDM frequency intervals preserve width and expose overlap without fabricated error rates',()=>{
 const bands=frequencyBands(8);assert.equal(bands[2].high-bands[0].low,64);
 for(let gap=-8;gap<=16;gap+=2){const b=frequencyBands(gap);for(const c of b)assert.equal(c.high-c.low,16);assert.equal(overlapWidth(b[0],b[1]),Math.max(0,-gap));}
});
test('TDM and statistical multiplexing preserve payload order, account for idle time and headers',()=>{
 for(const active of [true,false])for(const statistical of [true,false]){
  const slots=tdmSlots(active,statistical),m=tdmMetrics(slots,statistical);
  assert.equal(m.payloads,active?12:8);assert.equal(m.duration,m.payloads+m.idle+m.overhead);
  for(const u of USERS){assert.deepEqual(receivedSlots(slots,0,u),[]);assert.deepEqual(receivedSlots(slots,slots.length,u),u==='B'&&!active?[]:[`${u}1`,`${u}2`,`${u}3`,`${u}4`]);}
 }
 assert.equal(tdmMetrics(tdmSlots(false,false),false).duration,12);
 assert.equal(tdmMetrics(tdmSlots(false,true),true).duration,10);
 assert.equal(tdmMetrics(tdmSlots(true,true),true).duration,15);
 assert.deepEqual(receivedSlots(tdmSlots(false,false),.99,'A'),[]);
 assert.deepEqual(receivedSlots(tdmSlots(false,false),1,'A'),['A1']);
});
test('WDM distinguishes wrong wavelength, an idle laser and a shared-fiber failure',()=>{
 assert.equal(selectWavelength(1550,true,false),'B');assert.equal(selectWavelength(1530,true,false),'A');assert.equal(selectWavelength(1590,true,false),null);
 assert.equal(selectWavelength(1550,false,false),null);assert.equal(selectWavelength(1530,false,false),'A');assert.equal(selectWavelength(1570,false,false),'C');
 for(const lambda of [1530,1550,1570])assert.equal(selectWavelength(lambda,true,true),null);
});
test('synchronous CDM recovers all users for all data combinations and exposes code collision',()=>{
 for(const a of USERS)for(const b of USERS)assert.equal(dot(USER_CODES[a],USER_CODES[b]),a===b?4:0);
 for(let n=0;n<8;n++){
  const bits={A:(n>>2)&1,B:(n>>1)&1,C:n&1},sum=cdmSum(cdmChannels(bits));
  for(const u of USERS)assert.equal(cdmDecision(dot(sum,USER_CODES[u])/4),String(bits[u]));
 }
 const channels=cdmChannels({A:1,B:0,C:1},true),sum=cdmSum(channels);
 assert.equal(dot(sum,USER_CODES.A),0);assert.equal(cdmDecision(0),'?');
 assert.equal(cdmDecision(dot(sum,USER_CODES.C)/4),'1');
 assert.deepEqual(cdmChannels({A:0,B:0,C:0})[0].chips,USER_CODES.A.map(v=>-v));
});

test('all 8-bit sequences round-trip under both Manchester conventions and differential references',()=>{
 for(let n=0;n<256;n++){
  const bits=n.toString(2).padStart(8,'0');
  for(const code of LINE_CODES)for(const rule of ['rising-one','falling-one'] as const)for(const initial of [-1,1] as const){
   const levels=encodeLine(bits,code,rule,initial);
   assert.equal(decodeLine(levels,code,rule,initial),bits);
   const reversed=levels.map(v=>-v);
   assert.equal(decodeLine(reversed,code,rule,-initial),code==='differential'?bits:bits.replace(/[01]/g,b=>b==='0'?'1':'0'));
  }
 }
});
test('line codes implement stated boundary and midpoint rules, not just round-trip symmetry',()=>{
 assert.deepEqual(encodeLine('10','nrz'),[1,1,-1,-1]);
 assert.deepEqual(encodeLine('10','manchester'),[-1,1,1,-1]);
 assert.deepEqual(encodeLine('10','manchester','falling-one'),[1,-1,-1,1]);
 assert.deepEqual(encodeLine('0011','differential'),[-1,1,-1,1,1,-1,-1,1]);
 for(const bit of ['0','1']){
  assert.equal(transitions(encodeLine(bit.repeat(8),'nrz')),0);
  for(const code of ['manchester','differential'] as const){const levels=encodeLine(bit.repeat(8),code);for(let i=0;i<16;i+=2)assert.equal(levels[i],-levels[i+1]);}
 }
 assert.equal(decodeLine([1,1],'manchester'),'?');
 assert.equal(decodeLine([1],'differential'),'?');
});
test('OOK suppresses zero bits; BFSK changes frequency; BPSK changes only phase',()=>{
 for(let i=0;i<20;i++){
  const t=i/20;
  assert.equal(modulatedValue('0',t,'ask'),0);
  assert.ok(Math.abs(modulatedValue('1',t,'ask')-Math.cos(6*Math.PI*t))<1e-12);
  assert.ok(Math.abs(modulatedValue('0',t,'psk')+modulatedValue('1',t,'psk'))<1e-12);
  assert.ok(Math.abs(modulatedValue('0',t,'fsk')-Math.cos(4*Math.PI*t))<1e-12);
  assert.ok(Math.abs(modulatedValue('1',t,'fsk')-Math.cos(10*Math.PI*t))<1e-12);
 }
 for(const bits of ['01','10'])assert.ok(Math.abs(modulatedValue(bits,1-1e-8,'fsk')-modulatedValue(bits,1+1e-8,'fsk'))<1e-10);
});
test('PAM grouping, symbol rate, duration and decision margins agree',()=>{
 const bits='001011011100';
 for(const order of [2,4,8]){
  const r=rates(order,1000,12),symbols=pamSymbols(bits,order);
  assert.equal(symbols.length,12/Math.log2(order));
  assert.equal(symbols.map(s=>s.bits).join(''),bits);
  assert.equal(r.bitRate,1000*Math.log2(order));
  assert.equal(r.durationMs,symbols.length);
  for(const s of symbols)assert.equal(nearestPam(s.level,order),s.index);
  assert.deepEqual([pamLevels(order)[0],pamLevels(order).at(-1)],[-1,1]);
 }
 assert.deepEqual(pamSymbols('00011011',4).map(s=>s.index),[0,1,2,3]);
 assert.ok(pamSymbols(bits,4).every(s=>nearestPam(s.level+.2,4)===s.index));
 assert.ok(pamSymbols(bits,8).some(s=>nearestPam(s.level+.2,8)!==s.index));
 assert.equal(rates(4,2000,12).durationMs,3);
 assert.throws(()=>pamSymbols('101',4));
});
test('encoding inputs reject nonbinary data and incomplete classroom sequences',()=>{
 assert.equal(validSequence('1010'),true);assert.equal(validSequence('101'),false);
 assert.equal(validSequence('10a011'),false);assert.equal(validSequence('1'.repeat(13)),false);
 assert.equal(validSequence('001011011100',12,12),true);assert.equal(validSequence('0010',12,12),false);
});
test('A/B pin assignments and pair mappings are correct',()=>{
 assert.deepEqual(orders.B,['wo','o','wg','b','wb','g','wbr','br']);
 assert.deepEqual(orders.A,['wg','g','wo','b','wb','o','wbr','br']);
 assert.deepEqual(pinMapping('A','A'),[1,2,3,4,5,6,7,8]);
 assert.deepEqual(pinMapping('B','B'),[1,2,3,4,5,6,7,8]);
 assert.deepEqual(pinMapping('A','B'),[3,6,1,4,5,2,7,8]);
});
test('continuity faults preserve the distinction between open, short, swap and split pair',()=>{
 assert.deepEqual(testMapping('B','B','open')[2],[]);
 assert.deepEqual(testMapping('B','B','short')[2],[3,4]);
 assert.deepEqual(testMapping('B','B','short')[3],[3,4]);
 assert.deepEqual(testMapping('B','B','swap').slice(0,2),[[2],[1]]);
 assert.deepEqual(testMapping('B','B','split'),testMapping('B','B','none'));
});
test('default channels recover the entire sequence',()=>{for(const m of ['twisted','coax','fiber','radio'] as const)assert.equal(decisions(m,INITIAL_BITS,DEFAULTS).join(''),INITIAL_BITS,m);});
test('balanced differential detection rejects nearly common noise',()=>{
 const s={...DEFAULTS,noise:1};const [a,b]=wireVoltages(INITIAL_BITS,0.5,s);
 assert.equal(received('twisted',INITIAL_BITS,.5,s),(a-b)/2);
 assert.equal(decisions('twisted',INITIAL_BITS,s).join(''),INITIAL_BITS);
 assert.notEqual(decisions('twisted',INITIAL_BITS,{...s,balanced:false}).join(''),INITIAL_BITS);
});
test('coax load boundary conditions do not invent bit errors for an ideal open load',()=>{
 const m=received('coax',INITIAL_BITS,.5,{...DEFAULTS,noise:0});
 assert.equal(reflectionCoefficient('matched'),0);
 assert.equal(received('coax',INITIAL_BITS,.5,{...DEFAULTS,noise:0,termination:'open'}),2*m);
 assert.equal(received('coax',INITIAL_BITS,.5,{...DEFAULTS,termination:'short'}),0);
 assert.equal(decisions('coax',INITIAL_BITS,{...DEFAULTS,termination:'short'}).join(''),'????????');
});
test('loss and interference create reproducible teaching counterexamples',()=>{
 assert.notEqual(decisions('fiber',INITIAL_BITS,{...DEFAULTS,length:5000,fiberMode:'multi',bend:75}).join(''),INITIAL_BITS);
 assert.notEqual(decisions('radio',INITIAL_BITS,{...DEFAULTS,distance:45,walls:2,interference:.8}).join(''),INITIAL_BITS);
});
test('no receiver sample is exposed before its arrival; rewind is deterministic',()=>{
 assert.equal(receivedCount(DELAY+.49,8),0);assert.equal(receivedCount(DELAY+.5,8),1);
 assert.equal(receivedCount(8+DELAY,8),8);assert.equal(receivedCount(0,8),0);
});
test('user input is constrained to a readable binary sequence',()=>{
 assert.equal(validateBits('1011'),true);assert.equal(validateBits('10x1'),false);assert.equal(validateBits('101'),false);assert.equal(validateBits('1'.repeat(17)),false);
});
test('Snell refraction, critical angle and total reflection obey boundary conditions',()=>{
 const theta=criticalAngle(1.48,1.46)!;
 assert.ok(Math.abs(theta-80.569876)<.001);
 assert.equal(refraction(1.48,1.46,84),null);
 assert.ok(refraction(1.48,1.46,75)!>75);
 assert.ok(Math.abs(refraction(1.48,1.46,theta)!-90)<1e-6);
 assert.equal(criticalAngle(1.46,1.48),null);
 assert.equal(refraction(1.48,1.46,0),0);
});
test('guided rays reflect only on core boundaries and retain reflection angle',()=>{
 const ray=reflectedRay({x:85,y:281},680,242,321,.62);
 assert.ok(ray.length>4);
 for(let i=1;i<ray.length;i++){
  assert.ok(ray[i].x>ray[i-1].x);
  assert.ok(ray[i].y>=242-1e-9&&ray[i].y<=321+1e-9);
  assert.ok(Math.abs(Math.abs((ray[i].y-ray[i-1].y)/(ray[i].x-ray[i-1].x))-.62)<1e-9);
  if(i<ray.length-1)assert.ok(ray[i].y===242||ray[i].y===321);
 }
 assert.equal(ray.at(-1)!.x,680);
 assert.ok(Math.abs(pathLength(ray)-595*Math.sqrt(1+.62**2))<1e-8);
});
test('a pulse travels by path length and never arrives earlier on the longer ray',()=>{
 const lengths=[0,.24,.43,.62].map(s=>pathLength(reflectedRay({x:85,y:281},680,242,321,s)));
 for(let i=1;i<lengths.length;i++)assert.ok(lengths[i]>lengths[i-1]);
 const points=[{x:0,y:0},{x:3,y:0},{x:3,y:4}];
 assert.deepEqual(pointAt(points,0),points[0]);assert.deepEqual(pointAt(points,1),points[2]);
 assert.deepEqual(pointAt(points,.5),{x:3,y:.5});
});
test('teaching map clearly labels synthetic routes and has finite geographic paths',()=>{
 assert.equal(cableData.kind,'synthetic-teaching-routes');
 assert.match(cableData.geometryNote,/不代表实际/);
 assert.equal(cableData.failedMetadata.length,0);
 assert.equal(new Set(cableData.cables.map(c=>c.id)).size,cableData.cables.length);
 for(const c of cableData.cables){assert.equal(typeof c.planned,'boolean');assert.ok(c.paths.length>0);for(const p of c.paths)assert.ok(/^M[-\d.,\sLM]+$/.test(p),c.id);}
 assert.equal(cableData.cables.find(c=>c.id==='teaching-atlantic')!.landings.length,2);
});

test('OSPF uses eight routers, nine distinct links and no reused or nonexistent 2911 interface',()=>{
 assert.equal(OSPF_ROUTERS.length,8);assert.equal(OSPF_LINKS.length,9);
 for(const id of OSPF_ROUTERS){const ports=[...OSPF_LINKS.filter(l=>l.a===id||l.b===id).map(l=>l.a===id?l.aPort:l.bPort),...OSPF_LANS.filter(l=>l.owner===id).map(l=>l.port)];assert.equal(new Set(ports).size,ports.length);assert.ok(ports.every(p=>['G0/0','G0/1','G0/2'].includes(p)));assert.ok(!ospfSetup(id,OSPF_DEFAULT).includes('no switchport'));}
});
test('OSPF added branch changes the actual fault route when its configured cost is lowered',()=>{
 const run=ospfRun(ospfPreset('bridge'));assert.deepEqual(run.after.request.nodes,['A','R1','R2','R6','R7','R8','R4','R5','B']);assert.equal(run.changed.ribs.R1.find(r=>r.network===OSPF_TARGET)?.cost,17);assert.equal(run.after.reply?.delivered,true);assert.equal(run.repaired.ribs.R1.find(r=>r.network===OSPF_TARGET)?.cost,7);
});
test('OSPF added routers originate LSAs and their faults are learned only through neighbor propagation',()=>{
 const run=ospfRun({...OSPF_DEFAULT,cuts:['67']});assert.equal(run.detected.dbs.R6.R6?.version,2);assert.equal(run.detected.dbs.R7.R7?.version,2);assert.equal(run.detected.dbs.R1.R6?.version,1);assert.equal(run.changed.dbs.R1.R6?.version,2);assert.equal(run.normal.dbs.R8.R6?.links.some(l=>l.to==='R7'),true);
});
test('OSPF rejects invalid branch costs and retains no-change and completely isolated behavior',()=>{
 for(const bridge of [0,51,1.5,NaN])assert.throws(()=>ospfRun({...OSPF_DEFAULT,bridge}),RangeError);
 const run=ospfRun({...OSPF_DEFAULT,cuts:OSPF_LINKS.map(l=>l.id)});assert.equal(run.after.reply,null);assert.equal(run.after.request.delivered,false);assert.equal(run.recovery.reply?.delivered,true);
});

import './fragment.test.ts';

import './ports.test.ts';

import './handshake.test.ts';
import './teardown.test.ts';
import './reliable.test.ts';

import './flow.test.ts';

import './congestion.test.ts';
