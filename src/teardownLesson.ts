import type {LessonStory} from './lessonStories';
import type {Question} from './quizBank';
import {CLOSE_DEFAULT,closeRun} from './teardownModel';
const run=closeRun(CLOSE_DEFAULT);
export const teardownStory:LessonStory={title:'四封告别信，为什么还要等一会儿？',lead:run.steps.length+' 幕故事剧场：收起话筒、递送告别信、半关闭、最后确认与 TIME_WAIT 等候区。',scenes:run.steps.map(({title,body,cue})=>({title,body,cue})),question:{title:'A 发出最后 ACK 后，B 一定已经关闭，A 也能立即离开吗？',choices:['不能：ACK 可能丢失，A 需要留在 TIME_WAIT','能：发出去就代表对方收到了','不能：还需要第五次握手确认 ACK'],correct:0,why:'本例 A 处理 B 的 FIN 后进入 TIME_WAIT。B 必须实际收到最后确认才关闭；若 B 重传 FIN，A 再确认并重新等待 2MSL。纯 ACK 不需要无限确认。'},terms:[['FIN 与纯 ACK','FIN 表示本方向没有后续新应用数据，并占一个序号；纯 ACK 表示确认，本例不占序号。FIN 报文通常也设置 ACK 标志。'],['FIN-WAIT-1 / FIN-WAIT-2','主动方已发 FIN，先等自己 FIN 的确认；确认到达后再等对端 FIN。'],['CLOSE-WAIT / LAST-ACK','被动方收到 FIN 后等本地应用结束发送；发出自己的 FIN 后等最后确认。'],['TIME_WAIT 与 2MSL','正常顺序关闭的主动方处理对端 FIN 后保留必要连接状态，等待 2 倍报文最大生存期；这里使用教学刻度。']],boundary:'对应课件 2-5“TCP 协议的工作过程—第三步：释放连接”。本例从已建立、先前字节均已确认的连接开始；A 主动关闭、B 稍后关闭。可交换设备角色；同时关闭的 CLOSING 路径、RST 中止、操作系统 API 差异、真实重传退避、最大重试次数、FIN-WAIT-2 超时、安全 TIME_WAIT 复用及完整 TCP 状态机不在本模型内。半关闭例让主动方只结束发送而继续接收，用 DATA 四字节演示；它不是完整 HTTP 内容。合并场景是被动方及时结束发送的一种可行时序，不保证所有实现都合并。最后 ACK 丢失只丢首份一次，随后选择一次被动方 FIN 重传、主动方再确认；不是纯 ACK 自行定时重传。MSL 仅控制教学刻度，不预测设备的等待秒数或 RTO；讲解幕冻结时间，仅时间演示幕推进。旧信件为概念插画，不作为实际报文注入模型，不表示 TTL 等于 MSL。Packet Tracer 指引尚未在机房版本实测。'};
export const teardownQuestions:Question[]=[
 {q:'A 发出 FIN，最准确的意思是什么？',answers:['A 这一方向没有后续新应用数据了','A 和 B 的电脑都断网了','B 也必须立刻发 FIN'],correct:0,why:'TCP 的两个方向分别结束。A 结束发送，不代替 B 决定何时结束自己的发送。'},
 {q:'为什么第二次 ACK 和第三次 FIN 通常分开？',answers:['TCP 规定所有包必须分开','确认 A 的结束，与 B 的应用完成发送，是两件事','因为 ACK 和 FIN 标志不能同时为 1'],correct:1,why:'B 可以先确认 A 的 FIN，再把自己的剩余数据发送完，最后发 FIN。'},
 {q:'“四次挥手”一定恰好是四个 TCP 报文吗？',answers:['是，更多或更少都不合法','不是，必须有五份确认','不是，ACK 与 FIN 可合并，数据和重传也会增加报文'],correct:2,why:'常见图把两个方向的结束通知和确认分别画出，并不是所有实际时序的固定报文总数。'},
 {q:'A 已发 FIN，B 还未发 FIN，哪一种行为可以合法发生？',answers:['B 继续发送剩余数据，A 接收并确认','A 随意继续发新应用数据','双方都不能再发送任何 ACK'],correct:0,why:'在本节保留接收能力的半关闭方式下，B→A 仍开放。FIN 不会禁止必要的协议确认。'},
 {q:'CLOSE-WAIT 主要在等待什么？',answers:['固定的 2MSL 时间结束','本地应用结束自己的发送','对端再发一次 SYN'],correct:1,why:'CLOSE-WAIT 与 TIME_WAIT 不同；TCP 已收到对端的 FIN，本地应用还没有结束发送。'},
 {q:'A 的 FIN 得到 ACK 后，尚未收到 B 的 FIN，A 在什么状态？',answers:['CLOSED','TIME_WAIT','FIN-WAIT-2'],correct:2,why:'A 的结束通知已确认，但还没收到另一个方向的结束通知。'},
 {q:'FIN 的 Seq=1001，不带数据，对方应确认到多少？',answers:['1002','1001','1005'],correct:0,why:'FIN 和 SYN 一样消耗一个序号。纯 ACK 不消耗序号；普通数据按字节计数。'},
 {q:'本节中，A 何时开始 TIME_WAIT？',answers:['发出第一份 FIN 时','处理有效的 B 的 FIN 后','必须等 B 已经 CLOSED 之后'],correct:1,why:'本例 A 已经获得自己 FIN 的确认，处理 B 的 FIN 后进入 TIME_WAIT，并发送最后 ACK。合并情形中这两项可在同一报文中完成。'},
 {q:'最后 ACK 丢了，谁触发本节展示的恢复？',answers:['A 的纯 ACK 按自己的重传定时器重发','路由器替两端再发一次确认','B 重传 FIN，A 收到后再次 ACK'],correct:2,why:'B 的 FIN 尚未确认。A 留在 TIME_WAIT 可以再次确认重复 FIN，帮助 B 收尾。'},
 {q:'在 TIME_WAIT 收到重复 FIN 后，本节的等待条怎样变化？',answers:['重新开始完整 2MSL 等待','立即变成 CLOSED','与这次收到的 FIN 无关，继续按原截止时间结束'],correct:0,why:'重新确认并重启 2MSL 等待。不能把“上一个等待条快结束了”当作立即丢弃本次收尾信息的理由。'},
 {q:'2MSL 最合适的理解是哪一个？',answers:['永远等两秒，或恰好两次 RTT','两倍报文最大生存期，用于可靠收尾和隔离旧报文；具体实现值需核对','TCP 在所有路由器中把 TTL 直接清零'],correct:1,why:'MSL、往返时延 RTT、重传超时 RTO 和 IP TTL 是不同概念，不能互相替代。'},
 {q:'如果服务器是本节顺序关闭的主动方，谁进入 TIME_WAIT？',answers:['永远是客户端','永远是路由器','本例主动关闭的服务器'],correct:2,why:'角色由本次关闭过程决定，不能只背客户端或服务器。双方同时关闭是另一个时序，可能双方都进入 TIME_WAIT，本节不展开。'}
];
