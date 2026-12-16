export type PortProtocol='TCP'|'UDP';
export type PortsPreset='normal'|'single'|'reverse'|'protocol'|'dns'|'closed';
export type PortsConfig={preset:PortsPreset;firstPort:number;secondPort:number};
export const PORTS_DEFAULT:PortsConfig={preset:'normal',firstPort:51001,secondPort:51002};
export type PortPacket={protocol:PortProtocol;sourceIp:string;sourcePort:number;destinationIp:string;destinationPort:number};
export type PortFlow={id:string;name:string;host:'A'|'B';service:string;color:string;packet:PortPacket};
export const PORT_SERVER='192.168.20.20';
export function connectionKey(p:PortPacket){return [p.protocol,p.sourceIp,p.sourcePort,p.destinationIp,p.destinationPort].join('|');}
export function reversePortPacket(p:PortPacket):PortPacket{return {protocol:p.protocol,sourceIp:p.destinationIp,sourcePort:p.destinationPort,destinationIp:p.sourceIp,destinationPort:p.sourcePort};}
export function portsRun(config:PortsConfig){
 if(!['normal','single','reverse','protocol','dns','closed'].includes(config.preset)||![config.firstPort,config.secondPort].every(n=>Number.isInteger(n)&&n>=49152&&n<=65535))throw new RangeError('本实验临时端口须为 49152—65535 的整数');
 const basic=(id:string,name:string,host:'A'|'B',sourcePort:number,color:string,protocol:PortProtocol='TCP',destinationPort=80,service='网页服务'):PortFlow=>({id,name,host,service,color,packet:{protocol,sourceIp:host==='A'?'192.168.10.10':'192.168.10.11',sourcePort,destinationIp:PORT_SERVER,destinationPort}});
 let flows=[basic('A1','A 的网页任务①','A',config.firstPort,'#378b83'),basic('A2','A 的网页任务②','A',config.secondPort,'#bc8844'),basic('B1','B 的网页任务','B',config.firstPort,'#8b78b0')];
 if(config.preset==='single')flows=flows.slice(0,1);
 if(config.preset==='closed')flows=[basic('A1','A 的连接尝试','A',config.firstPort,'#af7055','TCP',8080,'无人监听的端口')];
 if(config.preset==='dns')flows=[basic('A1','A 的 DNS 查询任务','A',config.firstPort,'#378b83','UDP',53,'DNS 服务')];
 if(config.preset==='protocol')flows=[basic('A1','A 的 TCP 测试程序','A',config.firstPort,'#378b83','TCP',5300,'TCP 测试服务'),basic('A2','A 的 UDP 测试程序','A',config.firstPort,'#bc8844','UDP',5300,'UDP 测试服务')];
 if(new Set(flows.map(f=>connectionKey(f.packet))).size!==flows.length)throw new RangeError('同一 TCP 协议、两端 IP 与两端口完全相同，不能作为本例中的两条独立连接；请为 A 的两个任务选择不同端口');
 const listeners=config.preset==='closed'?[]:flows.filter((f,i,all)=>all.findIndex(x=>x.packet.protocol===f.packet.protocol&&x.packet.destinationPort===f.packet.destinationPort)===i).map(f=>({protocol:f.packet.protocol,ip:PORT_SERVER,port:f.packet.destinationPort,name:f.service}));
 const arrivalOrder=flows.map(f=>f.id),replyOrder=config.preset==='reverse'?[...arrivalOrder].reverse():arrivalOrder;
 return {config:{...config},flows,listeners,arrivalOrder,replyOrder};
}
export type PortsRun=ReturnType<typeof portsRun>;
export function portService(run:PortsRun,packet:PortPacket){return run.listeners.find(s=>s.protocol===packet.protocol&&s.ip===packet.destinationIp&&s.port===packet.destinationPort)?.name??null;}
// This lesson models established TCP sockets and connected UDP sockets, not every OS reuse/bind rule.
export function portRecipient(run:PortsRun,packet:PortPacket){return run.flows.find(f=>connectionKey(reversePortPacket(f.packet))===connectionKey(packet))?.id??null;}
export const PORTS_PHASES=['IP 把信送到哪台主机','电脑里不止一个通信任务','给第一个任务一张回邮名片','同一电脑的第二个任务','另一台电脑可以用同一个号码','服务器先开好服务窗口','信封外面写两端 IP','信封里面写源端口和目的端口','TCP 与 UDP 分别编号','多个任务汇入同一 IP 通道','路由器把数据送到目的网络','先到主机，还没交给程序','先看协议，走对 TCP / UDP 柜台','再看目的端口，找到服务窗口','同一个服务端口，分清不同来客','把请求交给对应服务','服务处理后才准备响应','回信交换两端 IP 和端口','响应沿网络返回','到达原来的客户主机','匹配通信端点，交还原任务','复用出去，分用回来'] as const;
export function portsFrame(run:PortsRun,phase:number,p:number){
 if(!Number.isInteger(phase)||phase<0||phase>=PORTS_PHASES.length||!Number.isFinite(p))throw new RangeError('阶段 0—21，进度必须为有限数');
 const q=Math.max(0,Math.min(1,p)),done=(at:number)=>phase>at||phase===at&&q===1;
 const count=(at:number,total:number)=>phase>at?total:phase===at?Math.floor(q*total):0;
 const serverReceived=run.arrivalOrder.slice(0,count(11,run.flows.length));
 const accepted=run.arrivalOrder.slice(0,count(15,run.flows.length)).filter(id=>serverReceived.includes(id)&&portService(run,run.flows.find(f=>f.id===id)!.packet));
 const rejected=done(13)?run.flows.filter(f=>serverReceived.includes(f.id)&&!portService(run,f.packet)).map(f=>f.id):[];
 const replies=done(16)?run.replyOrder.filter(id=>accepted.includes(id)):[];
 const clientReceived=replies.slice(0,count(19,replies.length));
 const delivered=clientReceived.slice(0,count(20,clientReceived.length)).map(id=>portRecipient(run,reversePortPacket(run.flows.find(f=>f.id===id)!.packet))).filter((id):id is string=>id!==null);
 return {q,serverReceived,accepted,rejected,replies,clientReceived,delivered};
}
export function portsCaption(run:PortsRun,phase:number){
 const first=run.flows[0],p=first.packet,dual=run.config.preset==='protocol',closed=run.config.preset==='closed',dns=run.config.preset==='dns';
 const captions=[
  '先看两台客户主机 A、B 和一台服务器。IP 地址帮助把数据送到目标主机；到主机以后，还要找到里面的通信端点。',
  '一台电脑可以同时浏览网页、查域名、运行其他程序。今天把每个任务画成一个独立窗口，避免把“到了电脑”误认成“到了正确程序”。',
  first.name+' 使用本地 '+p.protocol+' 端口 '+p.sourcePort+'。它像回邮房间号；本节由你指定示例值，实际系统的分配范围和方法可能不同。',
  dual?'A 的另一个任务使用 UDP，也可用 '+p.sourcePort+'；TCP 与 UDP 属于不同的端口命名空间。':run.flows.some(f=>f.id==='A2')?'A 的第二个独立 TCP 连接使用 '+run.config.secondPort+'，与第一个区分开；本例固定同一服务器地址与端口。':'本对照只发送一个任务；先把一封信的去程和回程看明白。',
  run.flows.some(f=>f.host==='B')?'B 也用 '+p.sourcePort+'，但它的 IP 是 192.168.10.11；A 是 192.168.10.10。端口号不需要在整个网络里唯一。':'当前预设没有 B 的请求；B 的设备仍在图中，但不会虚构它发送或收到的数据。',
  closed?'服务器没有监听 TCP 8080。写了目的端口，也不等于那里真的有服务。':run.listeners.map(s=>s.name+' 使用 '+s.protocol+' '+s.port).join('；')+'。这里的端口是软件编号，不是网线插孔。',
  '外层 IP：源 '+p.sourceIp+'，目的 '+p.destinationIp+'。本例路由已配置，不启用 NAT。',
  '传输层：源端口 '+p.sourcePort+'，目的端口 '+p.destinationPort+'。一个用于识别发送端点，一个用于寻址接收端点；字段不是固定属于客户或服务器。',
  dual?'两个测试服务都用 5300，但分别属于 TCP 和 UDP。端口相同，协议不同，不能混投。':'IP 首部的 Protocol 字段标识 '+p.protocol+'（'+(p.protocol==='TCP'?6:17)+'）。接收端先知道是哪种传输协议，再解释相应端口。',
  '复用：多个通信端点的数据交给 IP 传输。每份仍有自己的首部和身份，并不是把几封信的内容混成一团。',
  '图中的 R1 是三层路由器，本例按目的 IP 选下一跳。它不把应用请求交给自己；不以目的端口代替 IP 路由查表。',
  '报文真正到达服务器后才登记“主机已收”。这时还没有显示应用处理成功：送到楼下和送到房间是两步。',
  '先按 IP Protocol 进入 '+(dual?'TCP 或 UDP':'对应传输协议')+' 的处理路径。协议编号与端口号位于不同层的首部中。',
  closed?'目的 TCP 8080 没有监听者，应用不会收到。本图不模拟完整 RST/ICMP 错误返回；更不能假装得到了网页响应。':'服务器核对目的 IP、协议和本地端口，找到 '+run.listeners.map(s=>s.protocol+' '+s.port).join(' / ')+' 对应的服务端点。',
  closed?'本对照没有建立可用的应用通信；不能显示连接已成功或应用已接收。':p.protocol==='TCP'?'同一 TCP 服务端口可以服务多个连接。区分连接要看两端 IP 与两端口；加上协议可记作五元组。':'UDP 在此采用固定对端的教学 socket；它没有 TCP 的连接建立状态。通用 UDP 接收规则还受绑定方式等影响。',
  closed?'没有服务接收，不能凭空产生应用响应。注意下方“应用接收”与“主机收到”计数不同。':'匹配成功后，服务才得到请求。两端 IP、端口相同的 TCP 流属于同一连接，不会因为窗口画成两个就变成两条。',
  closed?'保持“无应用响应”；这不是演示网络丢包，也不是保证真实设备完全静默。':'服务处理已收到的请求，才生成响应。这里只假定本次应用会响应；UDP 协议本身不要求必须回信。',
  closed?'没有应用回信可改写；可切换正常预设继续比较。':'对这份响应：源 '+p.destinationIp+':'+p.destinationPort+' → 目的 '+p.sourceIp+':'+p.sourcePort+'。两端交换，不把客户端临时端口改成 80。',
  run.config.preset==='reverse'?'故意让不同连接的响应按 B1、A2、A1 返回。跨连接先后改变，不等于一条 TCP 字节流乱序交付。':'响应沿网络返回。它带着自己的目的 IP 与目的端口；不是向所有程序广播答案。',
  '先按目的 IP 到达正确客户主机，再在主机内部进行匹配。主机已收计数只在响应真正到达后增加。',
  '分用：本例按协议、本地端点与对端信息匹配已有 socket，再交给原任务。这里没有“服务器回答完就所有窗口一起成功”。',
  dns?'域名查询示例使用 UDP 53；DNS 也可使用 TCP，不能概括为“查询永远 UDP”。下一节再单独学习 TCP 如何建立连接。':'记住两层地址：IP 寻址主机，端口参与寻址通信端点。端口不是物理插口；一个程序可有多个 socket，一台服务器也可同时服务多个连接。'
 ];return captions[phase];
}
