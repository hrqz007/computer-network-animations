export const VPN_IP={a:'192.168.10.10',b:'192.168.20.20',ga:'192.168.10.1',gb:'192.168.20.1',wanA:'198.51.100.1',wanB:'203.0.113.2'};
export type VpnPlace='A'|'GA'|'P1'|'P2'|'GB'|'B';
export type VpnConfig={mode:'ipsec'|'gre';outRoute:boolean;returnRoute:boolean;underlay:boolean;keyMatch:boolean;proposalMatch:boolean;peerSelectors:boolean;selected:boolean;overlap:boolean;tamper:boolean};
export const VPN_DEFAULT:VpnConfig={mode:'ipsec',outRoute:true,returnRoute:true,underlay:true,keyMatch:true,proposalMatch:true,peerSelectors:true,selected:true,overlap:false,tamper:false};
export const VPN_PRESETS:{id:string;name:string;patch:Partial<VpnConfig>}[]=[
 {id:'secure',name:'正常：IPsec 加密往返',patch:{}},
 {id:'gre',name:'对照：GRE 只套外信封',patch:{mode:'gre'}},
 {id:'underlay',name:'公网断路，隧道也过不去',patch:{underlay:false}},
 {id:'route',name:'没有去分校的路由',patch:{outRoute:false}},
 {id:'key',name:'两端预共享密钥不一致',patch:{keyMatch:false}},
 {id:'proposal',name:'两端算法没有共同选项',patch:{proposalMatch:false}},
 {id:'selectors',name:'对端保护范围不匹配',patch:{peerSelectors:false}},
 {id:'bypass',name:'漏选这股流量，未加密',patch:{selected:false}},
 {id:'return',name:'去得了，但回程缺路由',patch:{returnRoute:false}},
 {id:'overlap',name:'两地内网地址重叠',patch:{overlap:true}},
 {id:'tamper',name:'密文被改动，验封条失败',patch:{tamper:true}}
];
export function vpnPreset(id:string):VpnConfig{const p=VPN_PRESETS.find(v=>v.id===id);if(!p)throw Error('未知 VPN 场景');return {...VPN_DEFAULT,...p.patch};}
export type VpnStatus='pending'|'success'|'local-arp'|'no-route'|'underlay-down'|'auth-failed'|'proposal-failed'|'selector-failed'|'unprotected-drop'|'integrity-failed'|'reply-blocked';
export type VpnState={place:VpnPlace;wrapped:boolean;encrypted:boolean;sa:boolean;verified:boolean;reply:boolean;forwardDelivered:boolean;replyDelivered:boolean;status:VpnStatus;encA:number;decB:number;encB:number;decA:number};
export type VpnMode='intro'|'addresses'|'route'|'policy'|'ike'|'inner'|'seal'|'outer'|'move'|'observe'|'verify'|'open'|'result';
export type VpnStep={key:string;chapter:string;title:string;body:string;cue:string;mode:VpnMode;before:VpnState;after:VpnState;config:VpnConfig};
export function vpnFrame(step:VpnStep,p:number){return p>=1?step.after:step.before;}
export function vpnHeaders(s:VpnState,c:VpnConfig){const a=VPN_IP.a,b=c.overlap?'192.168.10.20':VPN_IP.b;return {innerSrc:s.reply?b:a,innerDst:s.reply?a:b,outerSrc:s.wrapped?(s.reply?VPN_IP.wanB:VPN_IP.wanA):null,outerDst:s.wrapped?(s.reply?VPN_IP.wanA:VPN_IP.wanB):null,contentVisible:!s.encrypted,protocol:s.wrapped?(c.mode==='ipsec'?'ESP':'GRE'):'普通 IP'};}
export const VPN_STATUS:Record<VpnStatus,string>={pending:'进行中',success:'请求与回复均到达', 'local-arp':'误判为本地，停在 ARP', 'no-route':'边界缺少去程路由','underlay-down':'公网端点不可达','auth-failed':'对端身份验证失败','proposal-failed':'没有共同安全参数','selector-failed':'保护范围协商失败','unprotected-drop':'未加密流量在公网被丢弃','integrity-failed':'完整性验证失败，丢弃','reply-blocked':'请求已到达，回复缺路由'};
export function vpnRun(config:VpnConfig):VpnStep[]{
 if(!['ipsec','gre'].includes(config.mode))throw Error('请选择 IPsec 或 GRE。');
 const c={...config},secure=c.mode==='ipsec',steps:VpnStep[]=[];
 let state:VpnState={place:'A',wrapped:false,encrypted:false,sa:false,verified:false,reply:false,forwardDelivered:false,replyDelivered:false,status:'pending',encA:0,decB:0,encB:0,decA:0};
 const add=(key:string,chapter:string,title:string,body:string,cue:string,mode:VpnMode,patch:Partial<VpnState>={})=>{const before={...state};state={...state,...patch};steps.push({key,chapter,title,body,cue,mode,before,after:{...state},config:c});};
 const finish=(status:VpnStatus,body:string)=>{add('finish','检查结果',VPN_STATUS[status],body,'对照停在哪一站，再决定要修路由、配置还是安全参数。','result',{status});return steps;};
 add('intro','① 两地先认路','两处分校，想共享一份资料','小安在甲校，小白的资料服务器在乙校。它们分别位于两个局域网，中间借用运营商网络。本故事是站点到站点 VPN，两端网关处理隧道，电脑不另装 VPN 客户端。','两边各有自己的内网；中间仍是普通公共网络。','intro');
 add('addresses','① 两地先认路','内层门牌和外层门牌分开看',`甲校主机 ${VPN_IP.a}/24，乙校主机 ${c.overlap?'192.168.10.20':VPN_IP.b}/24。公网侧网关地址是 ${VPN_IP.wanA} 与 ${VPN_IP.wanB}；这些公网样式地址是隔离实验用文档地址。`,'内层指最终主机，外层指两端隧道网关。','addresses');
 add('judge','① 两地先认路','电脑先判断：本地还是远方？',c.overlap?'两校都用了 192.168.10.0/24。小安把远方的 .20 当成本地邻居，先在甲校 ARP；本例甲校没有这台主机，也没有 Proxy ARP。':'小安用 /24 掩码发现 .20 网段不在本地，于是选择默认网关 192.168.10.1。它的目的 IP 仍然是乙校主机，不会改成公网网关。','VPN 不会自动消除两地地址冲突，也不会替主机改掩码。','route');
 if(c.overlap)return finish('local-arp','广播留在甲校，包没有进入 VPN 网关。应先规划不重叠网段；复杂的重叠网段转换超出本例，不把站点互联说成广播域合并。');
 add('gateway','① 两地先认路','先把原始信件交给甲校网关','电脑先完成本地下一跳解析，交给 GA。内层地址记录真正的发件人与收件人；动画省略交换机逐帧学习，只保留关键路由与隧道动作。','信件从小安移动到 GA；公网路由器还没有参与。','move',{place:'GA'});
 add('route','① 两地先认路','网关先要知道往哪里送',c.outRoute?(secure?'本例采用策略型 IPsec：路由先选公网出口，再由该出口的加密策略识别这股内网流量。':'GRE 对照里，去乙校内网的静态路由指向 Tunnel0；去隧道公网终点仍需普通底层路由。'):'本次去乙校的相关路由被移除，也没有可用默认路由。即使写了加密参数，路由器仍不知道从哪里发出这份数据。','隧道不是自动导航；内网路由和公网端点路由各有用途。','route');
 if(!c.outRoute)return finish('no-route','数据停在 GA，没有开始穿越公网。先恢复去程路由，再验证对端公网地址能否到达；加密配置不能代替路由表。');
 add('policy','① 两地先认路','哪些信件需要进保护箱？',secure?(c.selected?'GA 的加密策略选中了甲校 /24 → 乙校 /24。它决定哪些流量需要保护；普通访问公网网站的流量可以采用别的处理策略。':'这股流量漏出加密选择范围。本例没有额外的防泄漏过滤，因此它会按普通路由尝试发送；加密 ACL 不匹配不等于防火墙直接拒绝。'):'本次由路由把该流量送入 GRE 隧道，不进行 IPsec 的选流与密钥协商。GRE 封装本身不提供内容保密。','选流规则与接口过滤规则用途不同，不能混用解释。','policy');
 add('underlay','① 两地先认路','先有公共道路，才谈隧道',c.underlay?'两端公网地址在底层网络可达，中间 P1、P2 能沿正常路由转发。隧道是逻辑通道，不会凭空铺设专用光纤。':'本次公共网络断路，GA 到不了 GB。即使双方网关配置正确，逻辑隧道也无法越过不存在的底层路径。','隧道的线画在公网上方，但数据仍要经过实际链路。','route');
 if(!c.underlay)return finish('underlay-down','数据无法穿越本例断开的公网链路。先修复底层连通性，再查隧道；不是把隧道名称改一下就能绕过断路。');
 if(secure&&!c.selected){add('clear','漏选流量对照','没进保护箱，就以普通 IP 出发','包里仍写内网源、目的地址，内容也未加密。本例运营商只配置公网链路路由，不提供客户私网路由，所以 P1 无法把这份普通 IP 包送到乙校。','没有外层公网信封；本例在 P1 丢弃，不是穿过隧道。','move',{place:'P1'});return finish('unprotected-drop','失败包含两件不同的事：选流遗漏使内容没有被保护；运营商无私网路由使这次投递失败。不能因此认为所有漏选流量都会自动安全丢弃。');}
 add('identity','② 约定与打包',secure?'先确认：对面真的是伙伴吗？':'GRE 不进行 IKE 身份验证',secure?(c.keyMatch?'双方用预先配置的认证材料验证对端。本例用预共享密钥 PSK：它是双方保密的共享秘密，不是可以公开发送的公钥。':'两端预共享密钥不一致，无法按本例方式完成对端身份验证。故事在这里停止，不能把原始信件假装装进一个已经安全建立的隧道。'):'GRE 没有本例 IPsec/IKE 的身份验证与密钥协商。能封装和转发，不等于已经确认对端身份，更不等于内容已加密。','钥匙只是认证与密钥机制的比喻，不展示真实秘密。','ike');
 if(secure&&!c.keyMatch)return finish('auth-failed','双方没有形成可用的 IPsec 保护关系。本例要求保护的流量不回退成明文；检查对端身份、认证配置与密钥一致性。');
 add('proposal','② 约定与打包',secure?'再约好：用什么方式保护？':'GRE 约定封装格式',secure?(c.proposalMatch?'双方需要有共同可接受的安全参数，包括加密、完整性保护等。本动画分开讲身份和参数，真实 IKE 报文将它们按协议流程组合协商。':'双方安全参数没有交集，无法完成本例协商。不是“一端开 AES、另一端随便开一个算法”也能自动互相读懂。'):'两端按相同的 GRE 格式封装与解封，不需要 IKE 会话。本节只比较基础 GRE 和 IPsec ESP 隧道，不把两种封装混在一个包里。','这一段是概念拆解，不是逐包还原 IKEv1 / IKEv2 时序。','ike');
 if(secure&&!c.proposalMatch)return finish('proposal-failed','协商没有建立可用的数据保护关系。先找出两端都支持且允许的算法组合，不应只看接口 up 就认为 VPN 成功。');
 add('sa','② 约定与打包',secure?'建立两套方向相反的保护记录':'GRE 通道没有 IPsec SA',secure?(c.peerSelectors?'双方认可保护范围，建立请求方向与回复方向的 IPsec SA。每个 SA 是单向的，包含算法、密钥材料、标识和序列等信息；不是只造一把钥匙就结束。':'GB 的保护范围不接受这对内网地址，无法为本例流量建立相应 SA。要核对方向相反的源、目的网段，而不是两边机械复制同一行 ACL。'):'GRE 没有 IPsec SA，本页的 ESP 加解密计数不会增加。它可以完成路由封装，但不能因此宣称有密码学保护。','绿灯仅表示本例保护条件满足，不证明应用已经收到了数据。','ike',{sa:secure&&c.peerSelectors});
 if(secure&&!c.peerSelectors)return finish('selector-failed','端点可达和身份认证通过还不够，双方还要接受相应的流量选择范围。修正镜像方向的保护网段后，再触发流量并检查 SA。');
 add('inner','② 约定与打包','保留原信：谁发给谁？','原始 IP 包含小安到乙校主机的内层地址和应用数据。隧道不会靠把私网源、目的地址改写成公网地址来完成互联，那是把封装和 NAT 混为一谈。','这里只保持源、目的与载荷逻辑；正常转发中的 TTL 等仍会变化。','inner');
 add('seal','② 约定与打包',secure?'装入加密箱，再加防篡改封条':'GRE 套信封，内容仍然可读',secure?'本例启用加密和完整性保护的 ESP 隧道模式，把整个内层 IP 包放进受保护的载荷。锁表示保密，封条表示完整性；两者解决的问题不同。':'加上 GRE 首部，把原始 IP 包作为载荷。透明信箱表示“套了外壳，但没有加密”；观察者仍可读出内层地址与未另行加密的数据。','动画只演示保护边界，不实际执行密码算法。','seal',{encrypted:secure,encA:secure?1:0});
 add('outer','② 约定与打包','贴上公网能读懂的新地址',`新外层 IP 写 ${VPN_IP.wanA} → ${VPN_IP.wanB}。外层的任务是把整个包送到乙校网关；真正的最终收件地址仍保存在里面。`,'外层地址仍明文可见；加密不等于连通信双方都不可见。','outer',{wrapped:true});
 add('wan1','③ 穿行与拆箱','第一站 P1：只按外层找路','包从 GA 进入运营商 P1。公网路由器按外层目的地址选择下一跳，不需要拥有甲乙两校内网主机的路由，也不需要为它们解密。','信箱沿实际链路移动，逻辑隧道没有跳过运营商设备。','move',{place:'P1'});
 add('wan2','③ 穿行与拆箱','第二站 P2：继续搬运整个包','P1 把包转给 P2，再走向乙校入口。每段链路重新使用本段的帧；外层 IP 还会经历正常路由转发。本节把这些细节压缩成一个搬运过程。','公网下一跳和最终隧道终点不是同一个概念。','move',{place:'P2'});
 add('observe','③ 穿行与拆箱','路过的人究竟能看见什么？',secure?'公网观察者能看见两端公网地址、ESP 标识以及长度、时间等信息；在本例保护条件成立时，看不到明文的内层地址与应用内容。VPN 不是“完全隐身”。':'GRE 对照没有上锁。除了外层地址，观察者还能解析 GRE 后面的内层地址和未另行加密的内容；隧道成立不等于内容保密。','右边的观察窗严格按当前封装与加密状态显示。','observe');
 add('arrive','③ 穿行与拆箱','抵达乙校网关，还没到服务器','整个外层包抵达 GB。公网任务到此结束；但资料仍在箱内，GB 必须做正确的接收处理，不能刚到公网接口就点亮“应用成功”。','先到隧道终点，再处理内层数据，是两个不同阶段。','move',{place:'GB'});
 add('verify','③ 穿行与拆箱',secure?'检查封条，拒收被改动的数据':'GRE 检查封装，不等于密码学验真',secure?(c.tamper?'本例模拟密文在途中被改动，ESP 完整性校验不通过。GB 丢弃这个包，不把未通过验证的内容交进乙校内网。':'GB 按 SA 进行接收校验，包括本例的完整性保护；通过后才允许交付解封的数据。图中步骤表达接收门槛，不强行规定所有算法内部的运算先后。'):'基础 GRE 不提供本例的密码学完整性与身份保证。常规格式或校验检查不能替代 IPsec 的保护能力。','IPsec 的加密、校验、防重放是相关但不同的机制。','verify',{verified:secure&&!c.tamper});
 if(secure&&c.tamper)return finish('integrity-failed','数据已经到达 GB，但没有通过验证，乙校服务器没有收到本次请求。接收校验失败不意味着系统会把损坏内容当作有效明文继续送入内网。');
 add('open','③ 穿行与拆箱','拆掉外包装，重新看到原信',secure?'验证通过后恢复内层数据，去掉隧道封装。现在 GB 可以按内层目的 192.168.20.20 继续选路；公网信封的任务已经完成。':'GB 去掉外层 IP 与 GRE 首部，恢复内层 IP 包。它可以继续转发到乙校主机，但这次 GRE 传输本身没有加密保护。','内层源、目的不是解封时临时编出来的新地址。','open',{wrapped:false,encrypted:false,decB:secure?1:0});
 add('lan','③ 穿行与拆箱','把资料送到乙校内网主机','GB 查内网路由并解析本地下一跳后，送到乙校主机。本例内网段没有 VPN 加密箱；若应用使用 HTTPS 等，其自己的加密可以独立继续存在。','站点到站点保护覆盖 GA↔GB，不自动等于主机↔主机端到端加密。','move',{place:'B',forwardDelivered:true});
 add('reply','④ 回信也要认路','小白回信，方向全部反过来','乙校主机生成新的回复，源是乙校地址，目的是小安地址。它把回信交给自己的 GB 网关。请求到达不代表回信也一定能到达。','新的回复 IP 包，不是把去程旧包倒着拖回来。','move',{reply:true,verified:false,place:'GB'});
 if(!c.returnRoute)return finish('reply-blocked','乙校已收到请求，但 GB 缺少去甲校的可用路由，本例也没有默认路由兜底。回复停在 GB，不能把“单向到达”当成 ping 成功。');
 add('reverse','④ 回信也要认路','反向封装，用反向的外地址',secure?'反向路由与保护范围都匹配，GB 使用回复方向的 SA。内层是乙校→小安，外层变为 GB 公网地址→GA 公网地址，重新加密封装。':'GB 将回复按反向 GRE 路由封装，外层地址交换方向。内容仍然未被 GRE 加密；往返畅通与机密性是两个评估维度。','本例的两端保护范围按方向对应，不是只配置一边。','seal',{wrapped:true,encrypted:secure,encB:secure?1:0});
 add('back','④ 回信也要认路','回信穿过同一片公共网络','回信从 GB 经 P2、P1 到达 GA。为便于入门，本例双向使用同一路径；真实网络允许路径不对称，但需要满足路由和安全策略。','外层把回复送到 GA；此时小安还没有收到。','move',{place:'GA'});
 add('receive','④ 回信也要认路','先在甲校网关拆箱',secure?'GA 接收验证并解封回复，准备通过甲校内网送给小安。本幕合并回程的重复检查；看计数：两端各完成一次加密发送与有效解密接收。':'GA 去掉回复的 GRE 封装，准备交给小安。ESP 计数仍为零；通信成功不能证明 GRE 已提供加密。','先在网关解封，再进入校内链路，不把加密箱一直搬到电脑。','open',{wrapped:false,encrypted:false,verified:secure,decA:secure?1:0});
 add('deliver','④ 回信也要认路','回信交到小安手里','GA 按甲校本地路由把回复交给小安，往返过程才完成。两台主机一直使用自己的内网地址，本地默认网关也没有改成对方的公网地址。','两端主机地址仍是内网地址；互联不等于合并广播域。','move',{place:'A',replyDelivered:true});
 return finish('success',secure?'本次请求与回复都成功穿过 VPN。主机仍用各自的内网地址和本地网关；GA、GB 负责公网封装、保护与解封。成功依赖路由、端点可达、对端认证与匹配策略。':'GRE 往返成功，但本次没有提供 IPsec 加密保护。把“封装可达”与“内容保密”分开评价；课程中的 GRE over IPsec 可进一步组合这两种能力。');
}
export function vpnStoryRun():VpnStep[]{
 const main=vpnRun(vpnPreset('secure'));
 const pick=(id:string,keys:string[],chapter:string)=>{const run=vpnRun(vpnPreset(id));return keys.map(key=>{const s=run.find(v=>v.key===key);if(!s)throw Error('故事分镜缺失 '+id+'/'+key);return {...s,key:id+'-'+key,chapter,title:chapter.slice(2)+' · '+s.title};});};
 return [...main,...pick('gre',['seal','observe','finish'],'⑤ 对照：有隧道不等于有锁'),...pick('key',['identity','finish'],'⑥ 对照：认证不通过'),...pick('bypass',['policy','finish'],'⑦ 对照：选流与回程'),...pick('return',['reply','finish'],'⑦ 对照：选流与回程'),...pick('tamper',['verify','finish'],'⑧ 对照：拒收破损封条')];
}
