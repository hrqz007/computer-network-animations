import {parseIPv4,formatIPv4,prefixMask} from './ipModel';
export type RouteId='default'|'summary'|'specific';
export type RouteEntry={id:string;network:string;prefix:number;via:string;port:string;enabled:boolean};
export type RoutingConfig={destination:string;enabled:Record<RouteId,boolean>};
export const ROUTING_DEFAULT:RoutingConfig={destination:'192.168.10.42',enabled:{default:true,summary:true,specific:true}};
export const ROUTING_ENTRIES:readonly RouteEntry[]=[
 {id:'default',network:'0.0.0.0',prefix:0,via:'10.0.13.2',port:'G0/2',enabled:true},
 {id:'summary',network:'192.168.0.0',prefix:16,via:'10.0.13.2',port:'G0/2',enabled:true},
 {id:'specific',network:'192.168.10.0',prefix:24,via:'10.0.12.2',port:'G0/1',enabled:true}
];
export function longestPrefixLookup(destination:string,entries:readonly RouteEntry[]){
 const value=parseIPv4(destination);
 const rows=entries.map(entry=>{
  const network=parseIPv4(entry.network),mask=prefixMask(entry.prefix);
  if(network===null||((network&mask)>>>0)!==network)throw new RangeError('路由网络地址必须与前缀对齐');
  const masked=value===null?null:(value&mask)>>>0;
  return {...entry,masked:masked===null?null:formatIPv4(masked),matches:entry.enabled&&masked!==null&&masked===network};
 });
 const matches=rows.filter(row=>row.matches),longest=matches.length?Math.max(...matches.map(row=>row.prefix)):-1;
 const winners=matches.filter(row=>row.prefix===longest),selected=winners.length===1?winners[0]:null;
 return {destination:value,rows,matches,winners,selected,status:value===null?'invalid':!matches.length?'none':winners.length>1?'ties':'matched'} as const;
}
export function routingLesson(config:RoutingConfig){
 const result=longestPrefixLookup(config.destination,ROUTING_ENTRIES.map(row=>({...row,enabled:config.enabled[row.id as RouteId]})));
 const value=result.destination;
 const local=value!==null&&[['172.16.1.0',24],['10.0.12.0',30],['10.0.13.0',30]].some(([network,prefix])=>((value&prefixMask(prefix as number))>>>0)===parseIPv4(network as string));
 const special=value!==null&&(value>>>24===0||value>>>24===127||value>>>24>=224||value>>>16===0xa9fe);
 const status=result.status==='invalid'?'invalid':local||special?'outside':result.status;
 return {...result,status,destinationText:config.destination,selected:status==='outside'?null:result.selected,
  reason:status==='invalid'?'请输入完整的四段 IPv4 地址，每段 0—255，不使用前导零。':status==='outside'?'这是本机、直连网段或特殊地址。本页只展开远端普通单播查表，请选择一个远端例子。':status==='none'?'没有可用匹配，也没有可用默认路由；本例不画成已经发出。':status==='ties'?'存在同样长的多个匹配，本节不擅自选择第一个；等价路由与来源优选另行学习。':result.selected?.prefix===0?'没有更具体匹配，本例选择 /0 默认路由。':'选择所有匹配中前缀最长的一条，不按列表先后顺序停止。'};
}
export type RoutingResult=ReturnType<typeof routingLesson>;
export const ROUTING_PHASES=['R1 收到一份数据','先读最终目的 IP','/0：范围最大也能匹配','/16：匹配到这一片区域','/24：又找到更具体的一条','比较前缀，选最具体','按下一跳交给邻居','默认路由与无路可走'] as const;
export type RoutingPreset='specific'|'summary'|'default'|'fallback'|'none';
export function routingPreset(id:RoutingPreset):RoutingConfig{
 const base={destination:ROUTING_DEFAULT.destination,enabled:{...ROUTING_DEFAULT.enabled}};
 if(id==='summary')return {...base,destination:'192.168.20.42'};
 if(id==='default')return {...base,destination:'198.51.100.8'};
 if(id==='fallback')return {...base,enabled:{...base.enabled,specific:false}};
 if(id==='none')return {destination:'198.51.100.8',enabled:{...base.enabled,default:false}};
 return base;
}
export function routePhaseCaption(result:RoutingResult,phase:number){
 if(result.status!=='matched')return result.reason;
 const row=result.selected!;
 const scanned=result.rows[Math.max(0,Math.min(2,phase-2))];
 return [
  '本节从 R1 收到数据报开始。先查已有可用记录，再决定交给哪一位邻居；图中后续网络不展开。',
  '查找依据是数据报的最终目的 IP '+result.destinationText+'。下一跳是当前链路先交给谁，不是改写最终目的。',
  scanned.enabled?(scanned.matches?'目的 IP 按 /'+scanned.prefix+' 求得 '+scanned.masked+'，与该条目网络相同，因此匹配。':'目的 IP 按 /'+scanned.prefix+' 求得 '+scanned.masked+'，与该条目网络不同，因此不匹配。'):'这条记录已从本轮可用表中移除，不参与匹配。',
  scanned.enabled?(scanned.matches?'这一条也匹配。先收集匹配项，不要一看到匹配就停止。':'这一条不匹配，不能只凭部分十进制数字相似就选择。'):'这条记录当前不可用，跳过。',
  scanned.enabled?(scanned.matches?'这一条匹配得更具体。下一步比较所有匹配项的前缀长度。':'这条记录不匹配；最长前缀也必须先满足匹配条件。'):'更具体记录被移除时，可以比较仍然存在的较宽匹配。',
  '本轮匹配 '+result.matches.length+' 条，最大前缀为 /'+row.prefix+'。选中 '+row.network+'/'+row.prefix+'；表格第一行不一定胜出。',
  'R1 从 '+row.port+' 交给下一跳 '+row.via+'。最终目的 IP 保留原值；到达邻居不代表最终服务器已经可达。',
  row.prefix===0?'默认路由 /0 是最宽的匹配。它给出下一跳，不承诺后续网络或回程一定畅通。':'更具体匹配优先。换成默认路由例子，再移除 /0，可观察从“有下一跳”变为“本例无匹配”。'
 ][Math.max(0,Math.min(7,phase))];
}
