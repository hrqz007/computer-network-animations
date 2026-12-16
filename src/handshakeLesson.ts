import type {LessonStory} from './lessonStories';
import type {Question} from './quizBank';
import {HANDSHAKE_DEFAULT,handshakeRun} from './handshakeModel';
const run=handshakeRun(HANDSHAKE_DEFAULT);
export const handshakeStory:LessonStory={title:'三封信，怎样建立一条 TCP 连接？',lead:'26 幕故事剧场：写号码、封信、递送、拆信、盖章，跟着两位主角看懂三次握手。',scenes:run.steps.map(({title,body,cue})=>({title,body,cue})),question:{title:'第三次 ACK 在途中丢失时，两端一定都还没有进入 ESTABLISHED 吗？',choices:['不是，客户端已建立，服务器仍在等确认','是，必须同时改变状态','不是，服务器已建立，客户端还在等待'],correct:0,why:'客户端处理有效 SYN+ACK 后进入 ESTABLISHED；服务器要处理有效确认后才进入。丢失第三次 ACK 会让这两个本地状态暂时不同。'},terms:[['SYN 与 ACK 标志','SYN 用于同步初始序号；ACK 表示确认号字段有效。ACK 标志不是确认号本身。'],['Seq 与 Ack','Seq 表示本段的序号；Ack 表示本端下一期待的对端序号，不是“第几次握手”。'],['SYN-SENT / SYN-RECEIVED','发起方已发送 SYN；响应方已收到 SYN 并等待自己的 SYN 被确认。'],['ESTABLISHED','本端已建立的状态；两端依据各自收到的报文分别更新，不是全网共享的绿灯。']],boundary:'对应课件 2-5“TCP协议的工作过程—建立连接”，衔接上一节端口与套接字。标准主动打开、被动监听，握手报文不带数据；不涵盖同时打开、TCP Fast Open、SYN cookies、选项协商或完整异常状态机。实际第三次握手可以携带数据，本图纯 ACK 是选定的教学情形。两端 IP 与端口固定，路由、ARP、校验就绪，不启用 NAT。x/y 为可编辑的 32 位教学序号，生产系统不应固定使用这些示例值。丢包预设只丢首份指定控制报文，随后允许恢复；等待用教学时间跳转，未模拟真实定时器、退避、重试上限或所有竞态。第三次 ACK 丢失时暂缓应用数据，选取服务器重传 SYN+ACK、客户端再次确认的可行情形；纯 ACK 不因自身定时器重传，实际携带有效确认的数据也可能完成握手。ABCD 仅为 4 字节教学数据，不是完整 HTTP 请求；不展开它的确认与重传。握手成功不是数据交付保证，也不是加密认证。图中对话是帮助理解的比喻，核心仍是序号同步及对旧重复报文的辨别。Packet Tracer 指引尚未在机房版本实测。'};
export const handshakeQuestions:Question[]=[
 {q:'第一份 SYN 的 Seq=1000，不带数据，为什么服务器回 Ack=1001？',answers:['SYN 在序号空间占一个位置','每个 TCP 报文都固定加一','确认号表示第 1001 次握手'],correct:0,why:'SYN 会消耗一个序号，即使没有应用数据；普通数据则按字节计数。'},
 {q:'SYN+ACK 中 Seq=8000、Ack=1001，两个数分别属于谁？',answers:['都属于服务器','Seq 是服务器方向，Ack 确认客户端方向','都属于客户端'],correct:1,why:'两个方向有独立序号空间。服务器声明自己的起点，同时确认客户端的 SYN。'},
 {q:'客户端什么时候进入 ESTABLISHED？',answers:['刚发出第一份 SYN','等网页已经显示','处理有效 SYN+ACK 后，并发送确认'],correct:2,why:'有效 SYN+ACK 确认了客户端的 SYN，也带来了服务器的初始序号。此时服务器尚可能在等待第三次确认。'},
 {q:'服务器在发出 SYN+ACK 后，通常处于什么状态？',answers:['SYN-RECEIVED','ESTABLISHED','已经关闭'],correct:0,why:'服务器尚未收到对自己 SYN 的有效确认；不能只因发出了回复就提前进入 ESTABLISHED。'},
 {q:'第三次纯 ACK 的 Seq=1001、Ack=8001，随后第一份数据从哪个 Seq 开始？',answers:['1002','1001','8001'],correct:1,why:'不带数据且无 SYN/FIN 的纯 ACK 不占用序号，因此随后客户端数据仍可从 1001 开始。'},
 {q:'第三次 ACK 丢失，且客户端暂不发送数据，本节展示怎样恢复？',answers:['纯 ACK 按自己的定时器不断重传','路由器替服务器确认','服务器重传 SYN+ACK，客户端再次确认'],correct:2,why:'服务器的 SYN 尚未被确认，可触发重传；客户端对重复 SYN+ACK 再给出确认。本节选择这一可行时序，不模拟全部竞态。'},
 {q:'收到第二次握手就让服务器也立刻亮绿灯，为什么不对？',answers:['服务器还没收到对自己的 SYN 的确认','服务器不能发送数据','因为服务器必须收到四次握手'],correct:0,why:'“客户端收到了 SYN+ACK”是客户端掌握的信息；服务器要等有效确认到达本地。'},
 {q:'连接建立后，从 Seq=1001 连续发送 ABCD 四字节，接收端下一期待多少？',answers:['1002','1005','8005'],correct:1,why:'序号按字节计数，1001、1002、1003、1004 覆盖四字节，下一期待 1005。'},
 {q:'x=4294967295 时，对 SYN 的确认号 x+1 应是多少？',answers:['4294967296','负一','0'],correct:2,why:'TCP 序号为 32 位，按模 2^32 回绕。示例可以用于核对，实际序号比较还有相应规则。'},
 {q:'三次握手成功是否表示已经建立加密通道、网页也已交付？',answers:['不表示；这里只完成 TCP 连接同步','表示，TCP 握手就是 TLS','表示，第三个 ACK 就是完整网页'],correct:0,why:'TCP 建立、TLS 加密握手和应用数据交付是不同过程。本课依次区分，不能合并成功标记。'}
];
