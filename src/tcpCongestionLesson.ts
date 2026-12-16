import type {LessonStory} from './lessonStories';
import type {Question} from './quizBank';
import {CONGESTION_DEFAULT,congestionRun} from './tcpCongestionModel';
const run=congestionRun(CONGESTION_DEFAULT);
export const congestionStory:LessonStory={title:'收件人不忙，为什么快递还要控制步子？',lead:run.steps.length+' 幕经典 Reno 故事：慢开始试探 → 拥塞避免缓增 → 三个重复 ACK → 快重传与快恢复 → 新确认后继续。',scenes:run.steps.map(({title,body,cue})=>({title,body,cue})),question:{title:'接收窗口很大，发送方就可以不管拥塞窗口，想发多少发多少吗？',choices:['不能，要同时尊重 cwnd 与 rwnd，并扣除未确认数据','可以，接收方有空位就代表网络畅通','可以，cwnd 是路由器的提示，不是发送限制'],correct:0,why:'流量控制照顾接收能力，拥塞控制照顾网络中的压力。接收端宽裕不代表中间网络宽裕，新数据要在两个窗口共同允许的范围内发送。'},terms:[['cwnd 与 rwnd','cwnd 是发送端维护的拥塞窗口；rwnd 是接收端通告的接收窗口。两者都按字节计量，图中换算为 SMSS。'],['慢开始与门限','cwnd 小于 ssthresh 时采用慢开始。本例到达门限即进入拥塞避免；起点 1、门限 4 是便于观察的教学选择。'],['拥塞避免','以新确认字节累积来缓慢增加窗口，满窗反馈时约每 RTT 增加 1 SMSS，而不是每个 ACK 加 1 SMSS。'],['快重传与快恢复','第三个符合条件的重复 ACK 触发缺失段重传并进入恢复；恢复期间临时调整 cwnd，收到完整恢复的新确认后回到门限。'],['FlightSize','已发出而尚未被累计确认的数据量；包含接收端已缓存但仍未被累计确认的后段，不只指物理链路上还在传播的包。']],boundary:'对应课件 2-5.传输层协议“可靠传输、窗口字段与流量控制”，四种拥塞控制机制作为衔接补充，依据 RFC 5681 的经典 Reno 规则。本页不是所有现代 TCP 的统一行为。连接已建立，初始 cwnd=1 SMSS、ssthresh=4 SMSS；不把此值当作当前系统默认。每段满长、每段一份 ACK，无延迟 ACK、ACK 压缩与分割；拥塞避免采用新确认字节计数，满窗确认后增加 1 SMSS。到达门限选择拥塞避免。前六轮接收窗口固定 12 SMSS，之后才应用所选 4/12 SMSS 窗口。窗口单位为字节，图上换算 SMSS，不能当成速率。正常轮次将发送、接收及发回 ACK、ACK 在途和发送端处理分开；每阶段末尾提交该批事件，轮次是教学分组，不模拟真实流水线时间。丢包是人为指定的共享出口临时队列溢出，不由某个固定 cwnd 必然触发。Reno 场景一次只丢首段，后段缓存并回纯 ACK，通告窗口保持相同且容量足够；缺口补齐后应用及时读取全部连续数据。所有重复 ACK 满足有未确认数据、同确认号、同窗口、不带数据/SYN/FIN 的教学条件；重复 ACK 也可能源自乱序，本例不模拟该原因。恢复时没有额外新应用数据，故不进行 Limited Transmit 或额外新数据发送；恢复后应用才提供下一批。第三个重复 ACK 的门限取 max(FlightSize/2,2 SMSS)，cwnd 暂置门限+3 SMSS；每个额外重复 ACK 加 1 SMSS，完整恢复 ACK 到达后收回到门限。本页不模拟多段丢失、部分 ACK、NewReno、SACK、ECN、CUBIC、BBR、接收窗口缩放及序号回绕。超时对照在 cwnd=8 时只发一个段，实际 FlightSize=1，因此门限=2，不是4；RTO到期 cwnd=1。等待5教学刻度不代表真实秒数，不展开RTO估计与退避。Packet Tracer 指引尚未在机房版本实测。'};
export const congestionQuestions:Question[]=[
 {q:'rwnd 很大时，网络还可能拥塞吗？',answers:['可能，接收端有空位不代表共享链路不拥堵','不可能，两个概念完全相同','只有接收端关闭才会拥塞'],correct:0,why:'流量控制照顾接收端，拥塞控制考虑网络路径中的共享资源与反馈。'},
 {q:'cwnd 由谁维护，是否放在 TCP 首部里通知对方？',answers:['路由器维护，并写进每个 ACK','发送端维护；它不是 TCP 首部的接收窗口字段','接收应用直接指定所有发送端的 cwnd'],correct:1,why:'TCP 首部的 Window 字段用于接收窗口；cwnd 是发送端的拥塞控制状态。'},
 {q:'cwnd=8、rwnd=4，已有 3 SMSS 未确认，还能发多少新数据？',answers:['9 SMSS','5 SMSS','1 SMSS'],correct:2,why:'min(8,4)−3=1。窗口是未确认数据额度，要先扣去已经使用的部分。'},
 {q:'慢开始为什么能出现 1→2→4？',answers:['小窗口起步，每个新确认使窗口增长，满窗逐段确认时近似按轮翻倍','计时器每过一秒就自动翻倍','路由器每秒把带宽翻倍'],correct:0,why:'近似翻倍依赖满窗发送、及时逐段确认等教学条件；没有 ACK 不会自动增长。'},
 {q:'本例 cwnd 达到 ssthresh 时选择什么？',answers:['直接关闭连接','进入拥塞避免，改为更缓慢地增长','永久停止所有数据'],correct:1,why:'本节在相等时选择拥塞避免。门限用于决定增长阶段，不是网络固定容量。'},
 {q:'拥塞避免的典型增长尺度是什么？',answers:['每个 ACK 都增加 1 SMSS','每一轮把 cwnd 翻倍','满窗反馈条件下约每 RTT 增加 1 SMSS'],correct:2,why:'本模型累计新确认字节，达到当前 cwnd 后增加 1 SMSS。'},
 {q:'经典 Reno 收到第三个符合条件的重复 ACK 后做什么？',answers:['不等 RTO，快重传缺失段并进入快恢复','一直等到 RTO，其他都不做','认定整个文件都丢了，从头全发'],correct:0,why:'三个重复 ACK 是丢失的提示；快重传补缺口，快恢复负责后续窗口管理。'},
 {q:'FlightSize=8 SMSS 时，本例快恢复门限和初始 cwnd 是多少？',answers:['门限=8，cwnd=16','门限=4，cwnd=7','门限=1，cwnd=1'],correct:1,why:'门限=max(8/2,2)=4；快恢复暂置 cwnd=4+3=7。'},
 {q:'快恢复期间额外收到一个重复 ACK，cwnd 通常怎样调整？',answers:['直接翻倍','总是降到1','临时增加 1 SMSS，再判断是否有新数据和发送额度'],correct:2,why:'额外反馈表明有后段离开网络。临时增加不表示永久容量扩大，也不保证一定有新数据可发。'},
 {q:'收到确认恢复期全部数据的新 ACK 后，本例 cwnd 变成什么？',answers:['收回到 ssthresh，转入拥塞避免','继续保留所有临时增加量','直接恢复到丢包前的窗口并再翻倍'],correct:0,why:'完整恢复的新确认使 Reno 退出快恢复并收回窗口的临时膨胀部分。'},
 {q:'RTO 到期与三个重复 ACK 的处理相同吗？',answers:['完全一样，都保持原窗口','不同；本例超时将 cwnd 降为 1 SMSS，重新慢开始','超时意味着接收方必须重启电脑'],correct:1,why:'超时路径更保守，不能把 Reno 的快恢复规则套用到 RTO 路径。'},
 {q:'cwnd=8，但只有 1 SMSS 未确认，此时超时后门限是多少？',answers:['一定是4，只看cwnd','一定是0.5','本例是2，按 max(FlightSize/2,2) 计算'],correct:2,why:'门限依据实际未确认数据量，本例 FlightSize=1；有 2 SMSS 的下限。'},
 {q:'收到重复 ACK，就能断言网络一定丢包了吗？',answers:['不能；乱序等也会产生重复 ACK，本例才指定为丢包','能，重复 ACK 没有其他来源','能，而且所有后续数据肯定全丢了'],correct:0,why:'发送方依据反馈推断；动画全景展示的丢包并不是发送方可以直接读取的事实。'},
 {q:'一次普通重传会不会把相同字节当成新数据，再推进下一发送新字节位置？',answers:['会，每次发送都增加新字节量','不会，重传复用原序号，不重复计算唯一未确认字节','会，必须换一个更大的序号'],correct:1,why:'重传是同一段字节的另一个副本，不把 FlightSize 重复增加一份。'}
];
