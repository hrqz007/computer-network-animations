export const HSRP_IP={pc:'192.168.1.10',r1:'192.168.1.1',r2:'192.168.1.2',vip:'192.168.1.254',mac:'0000.0c07.ac01',server:'203.0.113.10'};
export type Router='R1'|'R2';
export type HsrpConfig={event:'none'|'active-down'|'standby-down'|'both-down'|'upstream';gateway:'virtual'|'real';priority:number;preempt1:boolean;preempt2:boolean;track:boolean;decrement:number;restore:boolean};
export const HSRP_DEFAULT:HsrpConfig={event:'active-down',gateway:'virtual',priority:120,preempt1:false,preempt2:false,track:false,decrement:30,restore:false};
export const HSRP_PRESETS:{id:string;name:string;patch:Partial<HsrpConfig>}[]=[
 {id:'normal',name:'正常：主值班，备待命',patch:{event:'none'}},
 {id:'fail',name:'主路由器断电，备用接替',patch:{}},
 {id:'restore',name:'恢复了，但不开抢占',patch:{restore:true}},
 {id:'preempt',name:'恢复后，开启抢占',patch:{restore:true,preempt1:true}},
 {id:'real',name:'反例：电脑填真实网关',patch:{gateway:'real'}},
 {id:'standby',name:'备用设备先故障',patch:{event:'standby-down'}},
 {id:'both',name:'两台设备都故障',patch:{event:'both-down'}},
 {id:'upstream',name:'只断上联，不做跟踪',patch:{event:'upstream'}},
 {id:'track',name:'跟踪降级，备用抢占',patch:{event:'upstream',track:true,preempt2:true}},
 {id:'no-preempt',name:'跟踪了，但备用未抢占',patch:{event:'upstream',track:true}},
 {id:'small',name:'降得太少，仍是高优先级',patch:{event:'upstream',track:true,preempt2:true,decrement:10}}
];
export function hsrpPreset(id:string):HsrpConfig{const p=HSRP_PRESETS.find(v=>v.id===id);if(!p)throw Error('未知场景');return {...HSRP_DEFAULT,...p.patch};}
export type HsrpState={active:Router|null;up1:boolean;up2:boolean;wan1:boolean;priority1:number;arp:boolean;fdb:Router|null;elapsed:number};
export type HsrpMode='intro'|'identity'|'election'|'arp'|'data'|'fault'|'timer'|'takeover'|'learn'|'restore'|'preempt'|'summary';
export type HsrpStep={key:string;chapter:string;title:string;body:string;cue:string;mode:HsrpMode;before:HsrpState;after:HsrpState;config:HsrpConfig};
export type HsrpOutcome='delivered'|'gateway-down'|'upstream-down'|'unresolved';
export function hsrpForward(s:HsrpState,c:HsrpConfig):{router:Router|null;status:HsrpOutcome}{
 if(!s.arp)return {router:null,status:'unresolved'};
 const router=c.gateway==='real'?'R1':s.active;
 if(!router||router==='R1'&&!s.up1||router==='R2'&&!s.up2)return {router,status:'gateway-down'};
 return {router,status:router==='R1'&&!s.wan1?'upstream-down':'delivered'};
}
export function hsrpFrame(step:HsrpStep,p:number){return p>=1?step.after:step.before;}
export function hsrpRun(config:HsrpConfig):HsrpStep[]{
 if(!Number.isInteger(config.priority)||config.priority<101||config.priority>255)throw Error('本实验 R1 优先级须为 101～255 的整数，R2 固定为 100，先让 R1 稳定担任主设备。');
 if(!Number.isInteger(config.decrement)||config.decrement<1||config.decrement>100)throw Error('跟踪降幅须为 1～100 的整数。');
 const c={...config},steps:HsrpStep[]=[];
 let state:HsrpState={active:'R1',up1:true,up2:true,wan1:true,priority1:c.priority,arp:false,fdb:null,elapsed:0};
 const add=(key:string,chapter:string,title:string,body:string,cue:string,mode:HsrpMode,patch:Partial<HsrpState>={})=>{const before={...state};state={...state,...patch};steps.push({key,chapter,title,body,cue,mode,before,after:{...state},config:c});};
 const identity=c.gateway==='virtual'?HSRP_IP.vip:HSRP_IP.r1;
 add('intro','① 认清网关','两位值班员，一个服务窗口','小安要访问校外资料站。R1、R2 是两台独立路由器，共用同一个局域网。故事从主备已稳定的时刻开始；虚拟窗口只是共同身份，不是多加一台设备。','看清一台二层交换机、两台网关路由器和校外路由器。','intro');
 add('identity','① 认清网关','电脑填写谁的门牌？',c.gateway==='virtual'?'电脑的默认网关填 192.168.1.254。R1 的真实接口是 .1，R2 是 .2；.254 是同一网段里另选的虚拟 IP，必须避免地址冲突。':'本次故意把电脑网关写成 R1 的真实地址 192.168.1.1。它能在 R1 正常时工作，但没有使用虚拟网关身份。','虚拟 IP 是稳定的窗口号，真实 IP 区分具体设备。','identity');
 add('election','① 认清网关','一人接件，一人待命',`本次已经形成稳定主备：R1 优先级 ${c.priority}，R2 为 100。R1 是 Active，负责这个虚拟网关的数据；R2 是 Standby，监听消息并准备接替。`,'本组不是两台同时均分流量；备用也可以有自己的其他业务。','election');
 add('arp','② 先送一次','先问窗口的 MAC',c.gateway==='virtual'?'小安用 ARP 询问 .254。当前 Active 回答虚拟 MAC：0000.0c07.ac01。这是本例 HSRPv1、组 1 的默认虚拟 MAC，不是 R1 的硬件 MAC。':'小安询问 .1，得到 R1 自己的接口 MAC。本实验用“R1 真实 MAC”标记它，不能把它和虚拟 MAC 混为一谈。','先找到下一跳 MAC，才能封装以太网帧。','arp',{arp:true,fdb:'R1'});
 add('send','② 先送一次','一封信沿 R1 出发',`电脑把去 ${HSRP_IP.server} 的数据交给网关 ${identity}。IP 目的仍是资料站；只在这段局域网的以太网帧里填写网关的 MAC。`,'信封沿 PC → SW1 → R1 → R3 → 资料站移动。','data');
 const down=c.event==='active-down'||c.event==='both-down';
 const fault=c.event==='none'?'没有故障，继续值班':c.event==='upstream'?'只断 R1 的上联':'故障发生：有人离岗';
 add('fault','③ 故障与检测',fault,c.event==='none'?'主备均正常，Hello 持续交换，角色保持。':c.event==='upstream'?`R1 面向局域网的接口仍正常，还在发 Hello；只是去 R3 的上联断了。${c.track?`跟踪已开启，优先级从 ${c.priority} 降为 ${c.priority-c.decrement}。`:'未配置跟踪，优先级不变。'}`:c.event==='standby-down'?'R2 断电了，R1 仍能继续转发，但现在失去了备用。':'突然断电，不会礼貌地先发离岗通知。旧帧可能丢失，不能把切换当成零丢包。','红叉表示故障；灰色虚线表示链路当前不能使用。','fault',{up1:!down,up2:c.event!=='standby-down'&&c.event!=='both-down',wan1:c.event!=='upstream',priority1:c.priority-(c.event==='upstream'&&c.track?c.decrement:0)});
 add('wait','③ 故障与检测',down?'没听见 Hello，先等待':'Hello 是否还能听见？',down?'把最后一次收到 R1 Hello 的时刻记作 t=0。示例 Hello 间隔 3 秒，Hold 为 10 秒；等到 t=9 秒还不能仅凭本计时器判定超时。':'这时 R1 的 LAN 仍正常，R2 还能收到 Hello。上联断了并不等于 Hello 消失；不会凭空开始“10 秒后一定接替”。','这里显示的是协议时间；播放速度只是课堂演示速度。','timer',{elapsed:down?9:0});
 const timeout=down&&state.up2,tracked=c.event==='upstream'&&c.track&&state.priority1<100&&c.preempt2;
 const active:Router|null=timeout||tracked?'R2':down?null:'R1';
 add('takeover','④ 接过窗口',timeout?'Hold 到期，R2 接替':tracked?'R2 优先级更高，发起抢占':'核对条件，不能盲目换班',timeout?'本例 t=10 秒，R2 的 Active 计时器到期，于是承担虚拟网关身份。故障后的备用接替不要求开启 preempt。':tracked?'R1 仍活着，但跟踪让其优先级低于 100。R2 开启了 preempt，经过协议交互后接任 Active；这不是等待 R1 Hello 超时。':down?'没有存活的备用路由器，不能接替。虚拟窗口只是身份，并不会在两台设备都离线时自己完成转发。':c.event==='upstream'?`R1 仍为 Active，虚拟窗口的责任人没有改变。${!c.track?'未跟踪，所以优先级没降低。':state.priority1>=100?'降幅不足以让 R2 的优先级严格更高。':'R2 没开 preempt，不能据此抢走仍活跃的角色。'}`:'R1 正常承担 Active，角色无需改变。','“故障接替”与“抢占仍活着的 Active”是两种条件。','takeover',{active,elapsed:down?10:0});
 add('learn','④ 接过窗口','窗口没改，交换机更新方向',active==='R2'?'R2 开始使用同一个虚拟 MAC。其发出的相关帧（包括接任时的免费 ARP）可让交换机把虚拟 MAC 学到通向 R2 的端口。':'这一步检查交换机学习结果：没有成功接替时，不能凭空画出一条通向正常新网关的路径。','电脑 ARP 表记 IP→MAC；交换机 MAC 表记 MAC→端口。','learn',{fdb:active??state.fdb});
 add('after','④ 接过窗口','再寄一封新信','现在用新数据测试切换后的路径。查看电脑网关、ARP 映射和实际值班设备：哪些没变，哪些变了？故障期间丢掉的包不会由 HSRP 自动找回来。','信件显示实际路径；红叉表示本次无法送达。','data');
 if(c.restore&&c.event==='active-down'){
 add('restore','⑤ 恢复与抢占','R1 修好了，先回来报到',`R1 恢复，优先级仍为 ${c.priority}；但此时 R2 已是 Active。不能把“优先级更高”直接当成“立刻抢回”。`,'先看到 R1 回来，窗口仍由 R2 负责。','restore',{up1:true});
 add('preempt','⑤ 恢复与抢占',c.preempt1?'允许抢占，再把窗口交回':'不开抢占，继续让 R2 值班',c.preempt1?'R1 开了 preempt，且优先级高于 R2，于是在协议交互后重新担任 Active。真实网络还可配置抢占延时，等路由等条件就绪。':'本次 R1 没开 preempt，所以它恢复后成为备用，R2 继续作为 Active。网络不必每次维修结束就马上再切一次。','preempt 控制恢复后的主动接管；不负责修改电脑配置。','preempt',{active:c.preempt1?'R1':'R2'});
 add('learnback','⑤ 恢复与抢占','确认现在的转发端口','同一个虚拟 MAC 对应现在的 Active。交换机重新学习后，把后续帧送向正确端口；电脑仍填写原来的虚拟 IP。','角色切换完成不代表其他网络条件都自动完备。','learn',{fdb:state.active});
 }
 add('result','⑥ 检查结论','最后送一封信，核对三张卡','先看电脑的默认网关，再看 ARP 的 IP→MAC，最后看交换机的 MAC→端口。只有完整路径和回程也具备时，真实 ping 或应用请求才可能成功。','动画“到达资料站”只表示本例单向转发路径可用。','data');
 return steps;
}
export function hsrpStoryRun():HsrpStep[]{
 const normal=hsrpRun(hsrpPreset('normal')),fail=hsrpRun(hsrpPreset('fail')),restore=hsrpRun(hsrpPreset('restore')),preempt=hsrpRun(hsrpPreset('preempt')),real=hsrpRun(hsrpPreset('real')),wan=hsrpRun(hsrpPreset('upstream')),track=hsrpRun(hsrpPreset('track')),both=hsrpRun(hsrpPreset('both'));
 const pick=(run:HsrpStep[],keys:string[],chapter:string,prefix:string)=>keys.map(key=>{const s=run.find(s=>s.key===key)!;return {...s,chapter,key:prefix+'-'+key,title:chapter.slice(2)+' · '+s.title};});
 return [
 ...pick(normal,['intro','identity','election','arp','send'],'① 两人共用一个窗口','normal'),
 ...pick(fail,['fault','wait','takeover','learn','after','result'],'② R1 断电，R2 接替','fail'),
 ...pick(restore,['restore','preempt','learnback','result'],'③ 修好不等于抢回','restore'),
 ...pick(preempt,['restore','preempt','learnback','result'],'④ 对照：允许抢占','preempt'),
 ...pick(real,['identity','arp','after'],'⑤ 反例：填了真实地址','real'),
 ...pick(wan,['fault','wait','takeover','result'],'⑥ 上联断了，谁能察觉','wan'),
 ...pick(track,['fault','takeover','learn','result'],'⑦ 跟踪、降级与抢占','track'),
 ...pick(both,['fault','takeover','result'],'⑧ 冗余也有保护边界','both')
 ];
}
