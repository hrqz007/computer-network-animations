import {useState} from 'react';
import ClassroomQuiz from './ClassroomQuiz';
import {Source} from './AdvancedUI';
import {STATIC_ROUTES} from './staticRouteModel';
const base:Record<string,string>={
 R1:'enable\nconfigure terminal\nhostname R1\ninterface gigabitEthernet 0/0\n ip address 192.168.10.1 255.255.255.0\n no shutdown\nexit\ninterface gigabitEthernet 0/1\n ip address 10.0.12.1 255.255.255.252\n no shutdown\nexit\nend',
 R2:'enable\nconfigure terminal\nhostname R2\ninterface gigabitEthernet 0/0\n ip address 10.0.12.2 255.255.255.252\n no shutdown\nexit\ninterface gigabitEthernet 0/1\n ip address 10.0.23.1 255.255.255.252\n no shutdown\nexit\nend',
 R3:'enable\nconfigure terminal\nhostname R3\ninterface gigabitEthernet 0/0\n ip address 10.0.23.2 255.255.255.252\n no shutdown\nexit\ninterface gigabitEthernet 0/1\n ip address 192.168.30.1 255.255.255.0\n no shutdown\nexit\nend'
};
function Command({title,text}:{title:string;text:string}){
 const [message,setMessage]=useState('');
 return <div className="ip-command"><div><strong>{title}</strong><button onClick={async()=>{try{await navigator.clipboard.writeText(text);setMessage('已复制，请在对应设备执行');}catch{setMessage('请手动选中下方文本复制');}}}>复制命令</button></div><pre><code>{text}</code></pre><small role="status">{message}</small></div>;
}
function Builder(){
 const [id,setId]=useState(STATIC_ROUTES[0].id),route=STATIC_ROUTES.find(row=>row.id===id)!;
 const command='ip route '+route.network+' 255.255.255.0 '+route.via,inspect='show ip route '+(route.id.endsWith('out')?'192.168.30.20':'192.168.10.10');
 return <div className="static-command-builder"><h3>把一句话拆成一条命令</h3><label>在哪台路由器、去哪里？<select aria-label="选择静态路由命令" value={id} onChange={e=>setId(e.target.value)}>{STATIC_ROUTES.map(row=><option key={row.id} value={row.id}>{row.owner+(row.id.endsWith('out')?' · 去 B 网段':' · 回 A 网段')}</option>)}</select></label><div className="static-command-parts"><span>目的网段<strong>{route.network}</strong></span><span>目的网段的掩码<strong>255.255.255.0</strong></span><span>相邻下一跳<strong>{route.via}</strong></span></div><Command key={id+'add'} title={route.owner+' · 添加本条静态路由'} text={'configure terminal\n'+command+'\nend\n'+inspect}/><Command key={id+'remove'} title={route.owner+' · 移除本条，进行故障对照'} text={'configure terminal\nno '+command+'\nend\n'+inspect}/><p className="hint">从初始基础配置完成后，执行以上添加/移除命令前需在对应设备输入 enable，进入特权模式。接口均已配置且正常；此处使用课程中的相邻下一跳写法。</p></div>;
}
function PtGuide(){
 const [device,setDevice]=useState('R1');
 return <><div className="source-note"><strong>在新建实验中：3 台 2911 + 2 台电脑，连成一条线</strong><p>A：192.168.10.10 /24，网关 192.168.10.1。B：192.168.30.20 /24，网关 192.168.30.1。使用 PT 自动选线，按下表连接。</p><div className="route-table-scroll"><table><thead><tr><th>链路</th><th>左侧接口</th><th>右侧接口</th></tr></thead><tbody><tr><td>A ↔ R1</td><td>A FastEthernet0</td><td>R1 G0/0 · 192.168.10.1/24</td></tr><tr><td>R1 ↔ R2</td><td>R1 G0/1 · 10.0.12.1/30</td><td>R2 G0/0 · 10.0.12.2/30</td></tr><tr><td>R2 ↔ R3</td><td>R2 G0/1 · 10.0.23.1/30</td><td>R3 G0/0 · 10.0.23.2/30</td></tr><tr><td>R3 ↔ B</td><td>R3 G0/1 · 192.168.30.1/24</td><td>B FastEthernet0</td></tr></tbody></table></div><p className="hint">尚未在你的机房 Packet Tracer 版本实测。设备型号、接口名和命令支持以实际版本为准，先用 ? 核对；若不支持带目的地址的 show ip route，就查看完整表。课程原例也使用三层交换设备，本节用路由器集中展示相同的三层转发原理。</p></div>
  <div className="pt-layout"><div><h3>先配接口，保留“只有直连”状态</h3><p>配置两端电脑，再依次选择右侧 R1、R2、R3 的基础命令。这里暂不添加任何静态或默认路由。接口 up/up 后，两台电脑应分别能 ping 自己的本地网关。</p><Command title="各路由器 · 检查接口和当前表" text={'show ip interface brief\nshow ip route'}/><h3>按四块指路牌，逐步补齐</h3><ol className="flow-procedure"><li>先只添加 R1 的“去 B”记录。从 A 发起 ping B，请求应在 R2 缺路由处停止；R1 配置不会自动复制给 R2。</li><li>再加 R2 的“去 B”记录。在 Simulation 模式保留 ARP、ICMP，使用 Capture/Forward 单步观察。请求可到 B，B 生成回复后会在 R3 缺回程处停止。</li><li>添加 R3 的“回 A”记录，下一跳 10.0.23.1。重新发起一轮请求，回复能到 R2，但 R2 仍缺去 A 网段的记录。</li><li>添加 R2 的“回 A”记录，下一跳 10.0.12.1。再次从 A ping B，观察完整往返。初次测试可能受 ARP 解析影响，待解析后再次观察。</li><li>四条齐全后，每次只删除一条，并重新发起测试；先预测停止设备，再用实际路由表和事件列表核对。</li></ol><Command title="电脑 A · 从课堂案例的真实起点验证" text={'ipconfig\nping 192.168.30.20'}/><p className="hint">网页只画 Echo Request/Reply，PT 还可能出现 ICMP 差错、重试或超时，不要把某个失败文本当成唯一原因。本实验只补了两个 LAN 所需的远端路由，未补所有中转网段的往返记录。路由器自身 ping 的源地址可能与 A 不同，不能替代从 A 发起的验证。</p><Builder/></div><div><h3>三台设备的基础接口配置</h3><div className="route-device-choice" role="group" aria-label="选择静态路由实验设备">{Object.keys(base).map(id=><button key={id} className={id===device?'selected':''} aria-pressed={id===device} onClick={()=>setDevice(id)}>{id}</button>)}</div><Command key={device} title={device+' · 仅配置接口，暂不加静态路由'} text={base[device]}/><div className="source-note"><strong>怎么看配对了？</strong><p>去 B：R1 → 10.0.12.2；R2 → 10.0.23.2。回 A：R3 → 10.0.23.1；R2 → 10.0.12.1。</p><p>R1 对 A 网段、R3 对 B 网段已有直连 C 记录，本案例不用再为这两个直连 LAN 添加静态路由。S 表示静态记录；部分版本还显示接口本机的 L /32 记录。</p><p>绿色表示请求，金色表示回复；这条线形拓扑采用相同路径往返，真实网络不要求去回路径相同。</p></div></div></div>
 </>;
}
export default function StaticRouteNotes(){
 const [tab,setTab]=useState('concepts');
 return <section className="lesson-notes"><div className="notes-tabs" role="tablist" aria-label="静态路由往返学习资料">{[['concepts','原理与边界'],['pt','Packet Tracer 操作'],['quiz','课堂提问 · 6 题']].map(([id,label])=><button key={id} role="tab" id={'static-tab-'+id} aria-selected={tab===id} aria-controls={'static-panel-'+id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</div><div className="notes-content" role="tabpanel" id={'static-panel-'+tab} aria-labelledby={'static-tab-'+tab}>
 {tab==='pt'?<PtGuide/>:tab==='quiz'?<ClassroomQuiz lessonKey="routing/static"/>:<><div className="principle-grid">{[
  ['接好线，只解决了部分条件','接口及协议正常且地址配置正确时，可形成直连记录。远端网络仍需要其他可用路由；本节用手工静态记录补齐。'],
  ['每台设备都有自己的表','R1 添加记录，只改变 R1。经过 R2 时，R2 仍要独立查找目的地址；静态路由不会自动传播给所有设备。'],
  ['回复要按新的目的地址重新查表','Echo Reply 是 B 生成的新数据报，目的为 A。在本节无 NAT 条件下，请求沿途保留 A/B 的源、目的 IP，回复将这两端对调。'],
  ['路由完整不等于所有应用一定可用','本模型还预设网关、ARP、链路、应答与足够 TTL 正常，不模拟 ACL、NAT 或计时。真实 ping 必须有请求和及时返回的回复；失败可能有多种原因。']
 ].map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div><div className="source-note"><strong>课程衔接：6-1「路由基础」、附录「配置静态路由」</strong><p>将课件中的“非直连网络要加路由、下一跳通常为对端接口”拆成四块指路牌，承接上一节最长前缀查表。本节只关注两台电脑间的一次往返，避免把动态路由和综合排错放进同一个故事。</p><p>动画状态条随阶段揭示已发生的接收；“展开预测”则提前列出当前配置的整轮结论。切换配置会清零重放，不保留上一轮已经发生的接收。</p><ul className="source-links"><li><Source href="https://www.cisco.com/c/en/us/support/docs/dial-access/floating-static-route/118263-technote-nexthop-00.html">Cisco：静态路由下一跳与接口</Source></li><li><Source href="https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13730-ext-ping-trace.html">Cisco：ping 往返条件与源地址</Source></li></ul><p>资料核对：2026-10-22。图中只跟踪 Echo 请求与回复，不画 ICMP 差错和真实超时；下一跳通过本例直连链路可达。去回路径在真实网络中可以不同。</p></div></>}
 </div></section>;
}
