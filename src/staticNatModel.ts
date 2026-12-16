import type {NatPacket} from './natModel';
export const STATIC_NAT_IP={server:'192.168.10.100',public:'192.0.2.100',client:'203.0.113.10',inside:'192.168.10.1',wan:'198.51.100.2',isp:'198.51.100.1'} as const;
export type StaticNatConfig={mapping:boolean;ispRoute:boolean;returnRoute:boolean};
export const STATIC_NAT_DEFAULT:StaticNatConfig={mapping:true,ispRoute:true,returnRoute:true};
export type StaticNatPreset='normal'|'no-isp-route'|'no-mapping'|'no-return-route';
export function staticNatPreset(id:StaticNatPreset):StaticNatConfig{
 return {...STATIC_NAT_DEFAULT,...(id==='no-isp-route'?{ispRoute:false}:id==='no-mapping'?{mapping:false}:id==='no-return-route'?{returnRoute:false}:{})};
}
export type StaticNatNode='Server'|'S1'|'R1'|'ISP'|'Client';
export const STATIC_NAT_PHASES=[
 '认识服务器的两个地址','先配置一对一映射','外网电脑写下访问目标','请求交给外网网关','ISP 查去公开地址的路由','请求到达 R1 外侧','R1 查静态地址对应表','只改请求的目的 IP','按内网路由送到服务器','服务器准备回复','回复先交给内网网关','R1 查回外网的路由','只改回复的源 IP','回复经 ISP 回到外网电脑'
] as const;
// This lesson models address-only static NAT. A match never depends on a TCP port.
export function staticNatInbound(packet:NatPacket,enabled=true):NatPacket|null{
 return enabled&&packet.destination.ip===STATIC_NAT_IP.public?{...packet,source:{...packet.source},destination:{...packet.destination,ip:STATIC_NAT_IP.server}}:null;
}
export function staticNatOutbound(packet:NatPacket,enabled=true):NatPacket|null{
 return enabled&&packet.source.ip===STATIC_NAT_IP.server?{...packet,source:{...packet.source,ip:STATIC_NAT_IP.public},destination:{...packet.destination}}:null;
}
export function staticNatExchange(config:StaticNatConfig){
 const request:NatPacket={protocol:'tcp',source:{ip:STATIC_NAT_IP.client,port:52000},destination:{ip:STATIC_NAT_IP.public,port:80}};
 const translated=config.ispRoute?staticNatInbound(request,config.mapping):null;
 const response:NatPacket|null=translated?{protocol:'tcp',source:{...translated.destination},destination:{...translated.source}}:null;
 const externalResponse=response&&config.returnRoute?staticNatOutbound(response,config.mapping):null;
 const outcome=!config.ispRoute?'no-isp-route':!config.mapping?'untranslated':!config.returnRoute?'no-return-route':'delivered';
 const stopPhase=outcome==='no-isp-route'?4:outcome==='untranslated'?6:outcome==='no-return-route'?11:null;
 const stopNode:StaticNatNode|null=outcome==='no-isp-route'?'ISP':stopPhase===null?null:'R1';
 const reason=outcome==='no-isp-route'?'ISP 没有去 192.0.2.100 的路由，也没有默认路由；本轮请求无法到 R1。映射仍在，但还没有机会使用。':outcome==='untranslated'?'请求到了 R1，但没有匹配的静态映射，目的仍是 192.0.2.100，不能转换并送到本例服务器。这里暂停追踪；真实设备还会按后续路由处理，本拓扑可能往返循环直到 TTL 耗尽，不等于无映射就立刻丢包。':outcome==='no-return-route'?'请求已到服务器，回复也已交给 R1；R1 缺少去 203.0.113.10 的路由，且没有其他匹配路由。本轮不能从外侧送出，不能画成外网电脑已收到。':'请求在 R1 改目的 IP，回复在 R1 改源 IP；一对一映射和两向路由都成立，外网电脑收到来自公开地址的回复。';
 return {config:{...config},request,translated,response,externalResponse,outcome,stopPhase,stopNode,reason};
}
export type StaticNatRun=ReturnType<typeof staticNatExchange>;
export function staticNatFrame(run:StaticNatRun,phase:number,p:number){
 if(!Number.isInteger(phase)||phase<0||phase>=14||!Number.isFinite(p))throw new RangeError('静态 NAT 阶段应为 0—13，进度须为有限数');
 const progress=Math.max(0,Math.min(1,p)),done=progress===1;
 const halted=run.stopPhase!==null&&(phase>run.stopPhase||phase===run.stopPhase&&progress>=.6);
 const effective=halted?run.stopPhase!:phase;
 const mappingVisible=run.config.mapping&&(phase>1||phase===1&&done);
 const destinationChanged=!!run.translated&&(effective>7||effective===7&&progress>=.55);
 const sourceChanged=!!run.externalResponse&&(effective>12||effective===12&&progress>=.55);
 let path:StaticNatNode[]=[],header:NatPacket|null=null;
 if(effective===2){path=['Client'];header=run.request;}
 if(effective===3){path=['Client','ISP'];header=run.request;}
 if(effective===4){path=['ISP'];header=run.request;}
 if(effective===5){path=['ISP','R1'];header=run.request;}
 if(effective===6||effective===7){path=['R1'];header=destinationChanged?run.translated:run.request;}
 if(effective===8){path=['R1','S1','Server'];header=run.translated;}
 if(effective===9){path=['Server'];header=run.response;}
 if(effective===10){path=['Server','S1','R1'];header=run.response;}
 if(effective===11||effective===12){path=['R1'];header=sourceChanged?run.externalResponse:run.response;}
 if(effective===13){path=['R1','ISP','Client'];header=run.externalResponse;}
 return {progress,mappingVisible,header,path,halted,direction:effective>=9?'reply' as const:'request' as const,destinationChanged,sourceChanged,
  requestAtR1:run.config.ispRoute&&(phase>5||phase===5&&done),
  serverReceived:!!run.translated&&(phase>8||phase===8&&done),
  replyAtR1:!!run.response&&(phase>10||phase===10&&done),
  delivered:run.outcome==='delivered'&&phase===13&&done};
}
export function staticNatCaption(run:StaticNatRun,phase:number,p=1){
 if(staticNatFrame(run,phase,p).halted)return run.reason;
 return [
  '同一台服务器：网卡使用私有地址 192.168.10.100，向外公布 192.0.2.100。不是两台服务器，也不用给服务器网卡加上公开地址。',
  run.config.mapping?'先在 R1 配置 192.168.10.100 ↔ 192.0.2.100。一对一静态记录在访问之前就存在，不必等内网服务器先向外发起连接。':'本轮没有配置静态映射；先保留路由条件，继续看请求会在哪里无法完成地址转换。',
  '外网电脑访问 http://192.0.2.100。示例源为 203.0.113.10:52000，目的为 192.0.2.100:80；它并不知道服务器的私有地址。',
  '公开服务地址不在电脑的 /24 网段中，请求先交给网关 ISP。链路下一跳变了，IP 目的仍是公开服务地址，没有改写成网关地址。',
  'ISP 用 192.0.2.100/32 的静态主机路由，把请求交给下一跳 198.51.100.2。这条路由负责送到边界，不负责把目的翻译成私有地址。',
  '请求抵达 R1 的 outside 接口。此刻 IP 目的还是 192.0.2.100，并非 R1 外网接口本身的 198.51.100.2；公开服务地址由上游路由送到这里。',
  'R1 按公开目的 IP 查表，找到它对应的私有地址 192.168.10.100。本条规则按 IP 一对一匹配，没有用 80 端口来选择另一台主机。',
  '把请求的目的 IP 从 192.0.2.100 改为 192.168.10.100。客户源 IP 203.0.113.10、源端口 52000、目的端口 80 都保留。',
  '转换后的目的属于 R1 直连的 192.168.10.0/24。R1 经交换机把请求送到服务器；交换机在这里不负责改 IP，也不执行 NAT。',
  '服务器回给它看到的客户地址：源为 192.168.10.100:80，目的为 203.0.113.10:52000。此时回复还在内网，源仍是服务器私有地址。',
  '客户不在服务器本地网段，回复经 S1 交给默认网关 192.168.10.1。服务器不直接寻找远端客户的 MAC 地址，IP 目的仍保留客户地址。',
  'R1 先确认有去外网客户的路由；本例使用默认路由经 198.51.100.1 出口。地址映射再正确，也不能代替这条返回路径。',
  '回复从 inside 发往 outside，R1 用同一静态规则把源 IP 从 192.168.10.100 改成 192.0.2.100。回复目的与两个 TCP 端口都不变。',
  '回复经 ISP 返回客户。客户访问的是 192.0.2.100:80，看到的回复源也为 192.0.2.100:80；本轮去回地址对应完整。'
 ][phase];
}
