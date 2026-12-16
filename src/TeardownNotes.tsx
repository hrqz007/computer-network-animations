import {memo,useState} from 'react';
import ClassroomQuiz from './ClassroomQuiz';
import {Source} from './AdvancedUI';
import {portsRouterConfig} from './portsCommands';
const telnetConfig=`enable
configure terminal
line vty 0 4
 password classdemo
 login
 transport input telnet
end`;
export default memo(function TeardownNotes(){
 const [tab,setTab]=useState('concepts'),[copied,setCopied]=useState('');
 return <section className="lesson-notes"><div className="notes-tabs" role="tablist" aria-label="TCP 挥手学习资料">{[['concepts','原理与课程对应'],['pt','Packet Tracer 操作'],['quiz','课堂提问 · 12 题']].map(([id,name])=><button key={id} role="tab" id={'close-tab-'+id} aria-controls={'close-panel-'+id} aria-selected={tab===id} onClick={()=>setTab(id)}>{name}</button>)}</div><div role="tabpanel" id={'close-panel-'+tab} aria-labelledby={'close-tab-'+tab}>
 {tab==='quiz'?<ClassroomQuiz lessonKey="tcp/teardown"/>:tab==='concepts'?<div className="source-note"><h2>先分清两件事：确认对方结束，结束自己的发送</h2><p>对应《2-5.传输层协议》“TCP 协议的工作过程—第三步：释放连接”。课件使用简化的关闭图，本节把半关闭、两端本地状态、FIN 序号、最后 ACK 丢失与 TIME_WAIT 展开；这是上一节三次握手的独立续篇。</p>
 <div className="principle-grid">{[['为什么常画四次','A 的 FIN → B 的 ACK，结束并确认 A 的发送方向；B 的 FIN → A 的 ACK，结束并确认 B 的发送方向。B 的应用未必在确认 A 时就已经完成自己的工作。'],['为什么又可能三份报文','被动方准备及时结束时，可以把确认 A 的 ACK 与自己的 FIN 合并。FIN 报文携带 ACK 标志本身并不奇怪。数据及重传还可能使实际总数多于四份。'],['CLOSE-WAIT 不是 TIME_WAIT','CLOSE-WAIT 等本地应用结束发送；TIME_WAIT 保留必要连接状态以支持收尾和旧报文隔离。不能把前者解释成固定等 2MSL。'],['最后 ACK 丢失','被动方 FIN 尚未确认，会重传 FIN；主动方在 TIME_WAIT 再回 ACK，并重新开始 2MSL。纯 ACK 本身不使用可靠数据那样的重传计时器。'],['为什么是 2MSL','MSL 是报文最大生存期。双倍等待为旧报文及其可能引出的响应留出时间，并结合最终 FIN/ACK 的恢复完成可靠收尾；不是“两次 RTT”，也不是一个通用的两秒常数。'],['主动方不是固定客户端','顺序关闭中，本节主动方进入 TIME_WAIT。服务器也能主动关闭。双方同时关闭是另一种时序，可能双方都进入 TIME_WAIT，不能由本例推广成永远只有客户端等待。']].map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div>
 <h3>这幅动画怎样理解</h3><p>开始时连接已建立，之前的字节均已确认。本节只演示有序正常关闭及四种选定时序，不模拟 RST 中止、所有重复或乱序报文、完整发送窗口、重传退避、重试上限、FIN-WAIT-2 超时或安全复用优化。FIN 占一个序号；纯 ACK 不占序号；半关闭中的 DATA 是四个教学字节。重传 FIN 使用原来的序号。</p><p>话筒表示能否发送新的应用数据，不表示网络完全停用；ACK 等控制报文仍可发送。A 结束发送后继续接收是本节选定的半关闭方式；实际 socket API、全关闭或不再读取数据的行为可能不同，不能把关闭应用窗口必然等同于这套时序。</p><p>MSL 选择器只改变教学刻度。讲解时冻结时间，只有“已经等了一段时间”和“等待到期”幕推进。丢 ACK 场景用半个 MSL 的进度展示重启前后差异，不是在规定 RTO = MSL/2。真实系统的 MSL/TIME_WAIT 设置及连接复用条件需要查对应实现。淡色旧信仅作机制插画，不注入报文记录，不暗示路由器主动清空队列。</p>
 <Source href="https://www.rfc-editor.org/rfc/rfc9293.html#section-3.6">RFC 9293 §3.6 · 关闭连接、正常关闭图及半关闭</Source><Source href="https://www.rfc-editor.org/rfc/rfc9293.html#section-3.10.7.4">RFC 9293 · TIME-WAIT 中重复 FIN 的处理</Source></div>:<div className="pt-layout"><div><h2>抓住 FIN / ACK，按真实结果解释</h2><p className="hint">本指引尚未在你的机房 Packet Tracer 版本实测。PT 不一定完整展示操作系统 TIME_WAIT；网页用于精确控制丢失单份 ACK、剩余教学时间与半关闭，不要求 PT 的计时和报文数与网页相同。</p>
 <h3>1 · 沿用上一节的 HTTP 小网络</h3><p>PC-A 接 R1（2911）G0/0，Server 接 R1 G0/1。PC-A 配置 192.168.10.10/24、网关 192.168.10.1；Server 配置 192.168.20.20/24、网关 192.168.20.1；服务器 Services → HTTP → On。右侧命令配置路由器。</p><p>PC 的 Command Prompt 执行 <code>ping 192.168.20.20</code> 检查连通性。ping 是 ICMP，不是建立或关闭 TCP 的命令。</p>
 <h3>2 · 在一次真实 TCP 会话中找到结束通知</h3><p>切到 Simulation，筛选 TCP / HTTP；PC Web Browser 访问 <code>http://192.168.20.20</code>，逐事件 Capture/Forward，观察请求、响应之后是否出现 FIN。应用可能复用连接；未出现 FIN 时，不要把“网页已显示”直接算作关闭完成。</p><ol><li>以源/目的 IP 和端口锁定同一条连接，找第一份 FIN。谁先发 FIN，谁是本次主动关闭方。</li><li>记下 FIN 的 Seq=u、TCP 数据长度=L；若含数据，下一确认一般覆盖到 u+L+1。本网页关闭报文不带数据，所以是 u+1。</li><li>找对方确认及其自己的 FIN。它们是否分在两份报文中？如果合在一份，不应判错或强行凑够“四次”。</li><li>继续找最后 ACK。区分“发出”事件与对端“收到并处理”事件；同一包经过路由器不算多一次挥手。</li><li>若出现 RST，应归类为中止关闭，不能当作本页的正常 FIN 关闭。结束应用窗口不保证在所有模拟版本产生同一种关闭。</li></ol>
 <h3>3 · 可选：用 Telnet 会话观察主动方变化</h3><p>在这个隔离课堂实验中，可按右侧命令启用 R1 的 VTY Telnet。PC 执行 <code>telnet 192.168.10.1</code>，输入示例密码 <code>classdemo</code>；进入远程 R1 的 EXEC 提示符后输入 <code>exit</code> 结束会话，再检查实际 TCP 事件。</p><p>这时 R1 本身是 Telnet 的 TCP 服务端，不再只是上述 HTTP 会话的中转设备。以抓到的第一份 FIN 判断主动方；命令名本身不能证明某一版本一定产生哪种 FIN/RST 顺序。不要在 PC 本地命令提示符输入 exit 后就声称关闭了远端会话。</p>
 <h3>4 · 回到网页，做三个有确定结果的对照</h3><ol><li>选“半关闭后继续发数据”，停在 A 收到 DATA：A 已发 FIN，为什么仍能收下四字节？</li><li>选“最后 ACK 丢失”：B 保持 LAST-ACK；重复 FIN 到 A 后，确认和等待条发生什么变化？</li><li>把主动方改成服务器：观察 TIME_WAIT 所在设备。再比较“ACK 与 FIN 合并”的三份关闭报文。</li></ol><p>PT 没有显示 TIME_WAIT 时，记录“模拟器未展示此状态”，不要编造等待秒数。关闭整个接口会影响很多报文，也不能冒充只丢最后一个 ACK。</p></div><div>{[['R1 · 两个三层接口',portsRouterConfig],['可选 · R1 的课堂 Telnet 服务',telnetConfig],['PC · 连接远端', 'ipconfig\nping 192.168.10.1\ntelnet 192.168.10.1'],['远程 R1 的 EXEC 提示符 · 退出会话','exit']].map(([title,code])=><div className="ip-command" key={title}><div><strong>{title}</strong><button onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(title+'已复制');}catch{setCopied('请手动复制命令');}}}>复制命令</button></div><pre><code>{code}</code></pre></div>)}<small role="status">{copied}</small></div></div>}
 </div></section>;
});
