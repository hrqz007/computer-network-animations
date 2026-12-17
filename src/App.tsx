import {useEffect,useRef,useState} from 'react';
import Home from './Home';
import InterVlanLab from './InterVlanLab';
import AclLab from './AclLab';
import Ipv6Lab from './Ipv6Lab';
import HsrpLab from './HsrpLab';
import VpnLab from './VpnLab';
import TransportCompareLab from './TransportCompareLab';
import WifiLab from './WifiLab';
import JourneyLab from './JourneyLab';
import type {JourneyPart} from './journeyModel';
import DnsLab from './DnsLab';
import DhcpLab from './DhcpLab';
import DhcpRelayLab from './DhcpRelayLab';
import HttpLab from './HttpLab';
import FtpLab from './FtpLab';
import EmailLab from './EmailLab';
import FragmentLab from './FragmentLab';
import PortsLab from './PortsLab';
import HandshakeLab from './HandshakeLab';
import TeardownLab from './TeardownLab';
import ReliableLab from './ReliableLab';
import FlowLab from './TcpFlowLab';
import CongestionLab from './TcpCongestionLab';
import Icon from './Icon';
import {media,encodingSuite,multiplexSuite,delaySuite,communicationSuite,physicalLessonCount,ethernetSuite,switchingSuite,vlanSuite,stpSuite,channelSuite,ipv4Suite,arpSuite,routingSuite,icmpSuite,natSuite,datagramSuite,endpointsSuite,tcpSuite,dnsSuite,dhcpSuite,httpSuite,ftpSuite,emailSuite,journeySuite,interVlanSuite,aclSuite,ipv6Suite,hsrpSuite,vpnSuite,comparisonSuite,wifiSuite,totalLessonCount} from './course';
import EncodingLab from './EncodingLab';
import MultiplexLab from './MultiplexLab';
import DelayLab from './DelayLab';
import CommunicationLab from './CommunicationLab';
import EthernetLab from './EthernetLab';
import CrcLab from './CrcLab';
import SwitchLab from './SwitchLab';
import VlanLab from './VlanLab';
import StpLab from './StpLab';
import ChannelLab from './ChannelLab';
import ArpLab from './ArpLab';
import ArpAttackLab from './ArpAttackLab';
import RoutingLab from './RoutingLab';
import AggregationLab from './AggregationLab';
import StaticRouteLab from './StaticRouteLab';
import RipLab from './RipLab';
import RipCampusLab from './RipCampusLab';
import OspfLab from './OspfLab';
import IcmpLab from './IcmpLab';
import NatLab from './NatLab';
import StaticNatLab from './StaticNatLab';
import DynamicNatLab from './DynamicNatLab';
import IpLab,{IpLearningPath,IpNextLesson} from './IpLab';
import type {IpLessonId} from './ipLesson';
import LessonStory from './LessonStory';
import {lessonStories} from './lessonStories';
import type {Medium} from './model';
import TwistedSuite from './TwistedSuite';
import SignalLab from './SignalLab';
import StructureLab from './StructureLab';
import LessonNotes from './LessonNotes';
import FiberOptics from './FiberOptics';
import SubmarineLab from './SubmarineLab';
import CableMap from './CableMap';
import SpaceNetwork from './SpaceNetwork';
import ExtensionNotes from './ExtensionNotes';
function readRoute(){if(location.hash==='#/network/ipv4/subnet')history.replaceState(null,'','#/network/ipv4/address');return location.hash;}
function useRoute(){const [hash,setHash]=useState(readRoute);useEffect(()=>{const cb=()=>{setHash(readRoute());document.getElementById('root')?.scrollTo(0,0);};window.addEventListener('hashchange',cb);return()=>window.removeEventListener('hashchange',cb);},[]);return hash;}
export default function App(){
 const hash=useRoute();const parts=hash.replace(/^#\/?/,'').split('/');
 const validMedia=parts[0]==='physical'&&Object.hasOwn(media,parts[1]??'');const isEncoding=parts[0]==='physical'&&parts[1]==='encoding';
 const isMultiplex=parts[0]==='physical'&&parts[1]==='multiplex',isDelay=parts[0]==='physical'&&parts[1]==='delay',isCommunication=parts[0]==='physical'&&parts[1]==='communication',isLink=parts[0]==='datalink'&&parts[1]==='ethernet',isSwitch=parts[0]==='datalink'&&parts[1]==='switching';const isVlan=parts[0]==='datalink'&&parts[1]==='vlan';const isStp=parts[0]==='datalink'&&parts[1]==='stp';const isChannel=parts[0]==='datalink'&&parts[1]==='etherchannel';const isIp=parts[0]==='network'&&parts[1]==='ipv4',isArp=parts[0]==='network'&&parts[1]==='arp' ,isRouting=parts[0]==='network'&&parts[1]==='routing',isIcmp=parts[0]==='network'&&parts[1]==='icmp',isNat=parts[0]==='network'&&parts[1]==='nat';const isTcp=parts[0]==='transport'&&parts[1]==='tcp';const isComparison=parts[0]==='transport'&&parts[1]==='comparison';const isTransport=isComparison||isTcp||parts[0]==='transport'&&parts[1]==='endpoints';const isDatagram=parts[0]==='network'&&parts[1]==='datagram';const isInterVlan=parts[0]==='network'&&parts[1]==='intervlan';const isAcl=parts[0]==='network'&&parts[1]==='acl';const isIpv6=parts[0]==='network'&&parts[1]==='ipv6';const isHsrp=parts[0]==='network'&&parts[1]==='hsrp';const isVpn=parts[0]==='network'&&parts[1]==='vpn';const isNetwork=isVpn||isHsrp||isIpv6||isAcl||isInterVlan||isDatagram||isIp||isArp||isRouting||isIcmp||isNat;const isWifi=parts[0]==='datalink'&&parts[1]==='wifi';const isDatalink=isWifi||isLink||isSwitch||isVlan||isStp||isChannel;const isDns=parts[0]==='application'&&parts[1]==='dns';const isDhcp=parts[0]==='application'&&parts[1]==='dhcp';const isHttp=parts[0]==='application'&&parts[1]==='http';const isFtp=parts[0]==='application'&&parts[1]==='ftp';const isEmail=parts[0]==='application'&&parts[1]==='email';const isJourney=parts[0]==='application'&&parts[1]==='journey';const isApplication=isJourney||isDns||isDhcp||isHttp||isFtp||isEmail;const valid=isApplication||isTransport||validMedia||isEncoding||isMultiplex||isDelay||isCommunication||isDatalink||isNetwork;const medium=(validMedia?parts[1]:'twisted') as Medium;const section=isWifi?'wifi':isComparison?'comparison':isVpn?'vpn':isHsrp?'hsrp':isIpv6?'ipv6':isAcl?'acl':isInterVlan?'intervlan':isJourney?'journey':isEmail?'email':isFtp?'ftp':isHttp?'http':isDhcp?'dhcp':isDns?'dns':isTcp?'tcp':isTransport?'endpoints':isDatagram?'datagram':isEncoding?'encoding':isMultiplex?'multiplex':isDelay?'delay':isCommunication?'communication':isLink?'ethernet':isSwitch?'switching':isVlan?'vlan':isStp?'stp':isChannel?'etherchannel':isNat?'nat':isIcmp?'icmp':isRouting?'routing':isArp?'arp':isNetwork?'ipv4':medium;
 const info=isWifi?wifiSuite:isComparison?comparisonSuite:isVpn?vpnSuite:isHsrp?hsrpSuite:isIpv6?ipv6Suite:isAcl?aclSuite:isInterVlan?interVlanSuite:isJourney?journeySuite:isEmail?emailSuite:isFtp?ftpSuite:isHttp?httpSuite:isDhcp?dhcpSuite:isDns?dnsSuite:isTcp?tcpSuite:isTransport?endpointsSuite:isDatagram?datagramSuite:isEncoding?encodingSuite:isMultiplex?multiplexSuite:isDelay?delaySuite:isCommunication?communicationSuite:isLink?ethernetSuite:isSwitch?switchingSuite:isVlan?vlanSuite:isStp?stpSuite:isChannel?channelSuite:isNat?natSuite:isIcmp?icmpSuite:isRouting?routingSuite:isArp?arpSuite:isNetwork?ipv4Suite:media[medium];const lesson=info.lessons.some(l=>l.id===parts[2])?parts[2]:info.lessons[0].id;
 const extension=(medium==='fiber'&&lesson!=='signal')||(medium==='radio'&&['satellite','starlink','aviation'].includes(lesson));
 const [about,setAbout]=useState(false);const dialogRef=useRef<HTMLDialogElement>(null);const [full,setFull]=useState(false);const [notice,setNotice]=useState('');
 useEffect(()=>{if(about)dialogRef.current?.showModal();else dialogRef.current?.close();},[about]);
 useEffect(()=>{document.title=valid?`${info.title} · ${info.lessons.find(l=>l.id===lesson)?.title} | 计算机网络原理实验室`:'五层课程主页 | 计算机网络原理实验室';},[valid,info,lesson]);
 useEffect(()=>{const cb=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',cb);return()=>document.removeEventListener('fullscreenchange',cb);},[]);
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{setNotice('当前窗口不支持全屏，请在浏览器中打开演示，或按 F11。');}}
 return <><header className={`site-header${!valid?' directory-header':''}`}><a href="#/" className="brand"><Icon name="network" size={28}/><span>计算机网络 · 原理实验室</span></a><div className="header-actions"><button onClick={()=>setAbout(true)}><Icon name="book"/>课程说明</button>{valid&&<button onClick={fullscreen}><Icon name="full"/>{full?'退出全屏':'全屏演示'}</button>}</div></header>
 {notice&&<p className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>关闭</button></p>}
 {!valid?<Home/>:<main className={`wrap suite popular-suite${isWifi?' wifi-suite handshake-suite':''}${isComparison?' compare-suite handshake-suite':''}${isVpn?' vpn-suite handshake-suite':''}${isHsrp?' hsrp-suite handshake-suite':''}${isIpv6?' v6-suite handshake-suite':''}${isAcl?' acl-suite handshake-suite':''}${isInterVlan?' iv-suite handshake-suite':''}${isJourney?' journey-suite handshake-suite':''}${isEmail?' email-suite handshake-suite':''}${isFtp?' ftp-suite handshake-suite':''}${isHttp?' http-suite handshake-suite':''}${isDhcp?' dhcp-suite handshake-suite':''}${isDhcp&&lesson==='relay'?' relay-suite':''}${isDns?' dns-suite handshake-suite':''}${isTransport?' ports-suite':''}${isTcp?' handshake-suite':''}${isTcp&&lesson==='teardown'?' close-suite':''}${isTcp&&lesson==='reliable'?' reliable-suite':''}${isTcp&&lesson==='flow'?' flow-suite':''}${isTcp&&lesson==='congestion'?' congestion-suite':''}${isDatagram?' fragment-suite':''}${isSwitch?' switch-suite':''}${isRouting&&lesson==='aggregate'?' agg-suite handshake-suite':''}${isRouting&&lesson==='static'?' static-route-suite':''}${isRouting&&lesson==='rip'?' rip-suite':''}${isRouting&&lesson==='rip-campus'?' rip-campus-suite':''}${isRouting&&lesson==='ospf'?' rip-campus-suite ospf-suite':''}${isIcmp?' icmp-suite':''}${isNat?' nat-suite':''}${isNat&&lesson==='static'?' static-nat-suite':''}${isNat&&lesson==='dynamic'?' dynamic-nat-suite':''}`}><nav className="breadcrumb"><a href="#/"><Icon name="back"/>五层目录</a><span>/</span><span>{isJourney?'五层综合':isApplication?'应用层':isTransport?'运输层':isDatalink?'数据链路层':isNetwork?'网络层':'物理层'}</span><span>/</span><span>{info.title}</span></nav>
  <div className="suite-intro"><h1><span className="first-page-title">{info.lessons.find(item=>item.id===lesson)?.title??info.heading}</span><span className="detail-page-title">{lessonStories[`${section}/${lesson}`]?.title??info.heading}</span></h1><p>{lessonStories[`${section}/${lesson}`]?.lead??info.intro}</p></div>
  {!isSwitch&&<nav className="lesson-nav" aria-label={`${info.title}演示选择`}>{info.lessons.map((l,i)=><a href={`#/${isApplication?'application':isTransport?'transport':isDatalink?'datalink':isNetwork?'network':'physical'}/${section}/${l.id}`} className={lesson===l.id?'active':''} aria-current={lesson===l.id?'page':undefined} key={l.id}><span>0{i+1}</span>{l.title}</a>)}</nav>}
  {isIp&&<IpLearningPath lesson={lesson as IpLessonId}/>} {isSwitch?<SwitchLab/>:<LessonStory key={`${section}/${lesson}`} lessonKey={`${section}/${lesson}`}>
  {isWifi?<WifiLab/>:isComparison?<TransportCompareLab/>:isVpn?<VpnLab/>:isHsrp?<HsrpLab/>:isIpv6?<Ipv6Lab/>:isAcl?<AclLab/>:isInterVlan?<InterVlanLab/>:isJourney?<JourneyLab key={lesson} part={lesson as JourneyPart}/>:isEmail?<EmailLab/>:isFtp?<FtpLab/>:isHttp?<HttpLab/>:isDhcp?(lesson==='relay'?<DhcpRelayLab/>:<DhcpLab/>):isDns?<DnsLab/>:isTcp?(lesson==='congestion'?<CongestionLab/>:lesson==='flow'?<FlowLab/>:lesson==='reliable'?<ReliableLab/>:lesson==='teardown'?<TeardownLab/>:<HandshakeLab/>):isTransport?<PortsLab/>:isDatagram?<FragmentLab/>:isNat?(lesson==='dynamic'?<DynamicNatLab/>:lesson==='static'?<StaticNatLab/>:<NatLab/>):isIcmp?<IcmpLab/>:isRouting?(lesson==='aggregate'?<AggregationLab/>:lesson==='ospf'?<OspfLab/>:lesson==='rip-campus'?<RipCampusLab/>:lesson==='rip'?<RipLab/>:lesson==='static'?<StaticRouteLab/>:<RoutingLab/>):isArp?(lesson==='spoofing'?<ArpAttackLab/>:<ArpLab/>):isNetwork?<IpLab key={lesson} lesson={lesson as IpLessonId}/>:isChannel?<ChannelLab/>:isStp?<StpLab/>:isVlan?<VlanLab/>:isLink?(lesson==='frame'?<EthernetLab/>:<CrcLab/>):isEncoding?<EncodingLab lesson={lesson}/>:isMultiplex?<MultiplexLab lesson={lesson}/>:isDelay?<DelayLab lesson={lesson}/>:isCommunication?<CommunicationLab lesson={lesson}/>:medium==='twisted'?<TwistedSuite lesson={lesson}/>:medium==='fiber'&&['reflection','structure'].includes(lesson)?<FiberOptics key={`optics-${lesson}`} lesson={lesson}/>:medium==='fiber'&&lesson.startsWith('sea-')?<SubmarineLab key={`subsea-${lesson}`} lesson={lesson}/>:medium==='fiber'&&lesson==='global-map'?<CableMap/>:medium==='radio'&&extension?<SpaceNetwork key={`space-${lesson}`} lesson={lesson}/>:lesson==='structure'?<StructureLab key={`structure-${medium}`} medium={medium}/>:<SignalLab key={`signal-${medium}-${lesson}`} medium={medium} lesson={lesson}/>}
  {!isApplication&&!isTransport&&!isDatalink&&!isNetwork&&!isEncoding&&!isMultiplex&&!isDelay&&!isCommunication&&(extension?<ExtensionNotes key={`extension-${medium}-${lesson}`} medium={medium as 'fiber'|'radio'} lesson={lesson}/>:<LessonNotes key={`notes-${medium}-${lesson}`} medium={medium} lesson={lesson}/>)}
  </LessonStory>}
  {isIp&&<IpNextLesson lesson={lesson as IpLessonId}/>}<footer><span>课件对应：{info.source}</span><a href="#/">返回五层目录</a></footer>
 </main>}
 <dialog ref={dialogRef} onCancel={()=>setAbout(false)} onClick={e=>{if(e.target===dialogRef.current)setAbout(false);}}><div className="dialog-heading"><h2>这套演示怎样使用</h2><button aria-label="关闭课程说明" onClick={()=>setAbout(false)}><Icon name="close"/></button></div>
 <p>所有知识点按物理层、数据链路层、网络层、运输层、应用层组织。当前开放物理层 {physicalLessonCount} 个演示，以及数据链路层的帧封装与拆解、CRC 检错、交换机学习与转发、VLAN 与 Trunk、STP 生成树、链路聚合以及手机接入 Wi-Fi 七个独立动画，以及网络层 IPv4 专题的 7 个独立动画和 ARP 地址解析与欺骗防护 2 个独立动画、路由查表、静态路由往返、RIP 入门、多路由器 RIP 与 OSPF 学路 5 个独立动画、TTL 逐跳探路 1 个独立动画、PAT 端口复用、静态 NAT 与动态地址池 3 个独立动画、IPv4 分片与重组 1 个独立动画、跨 VLAN 通信与 SVI 三层转发 1 个独立动画，以及运输层端口、套接字与复用分用、TCP 三次握手、四次挥手、可靠传输、流量控制、拥塞控制以及 UDP/TCP 传输对照 7 个独立动画，以及应用层 DNS 域名解析、DHCP 自动获取配置、HTTP 网页访问、FTP 文件传输和电子邮件收发 5 个独立动画，并增加五层综合串讲的封装、转发、解封装 3 个独立动画，共 {totalLessonCount} 个。每节至少 3 道课堂题，后续继续建设其余主要内容。其余物理层拓展待五层主要演示完成后再安排。</p><p>光纤新增全反射、单模与多模、海缆组成、铺设及全球分布；无线部分新增卫星实物、星链网络与飞机上网。开源版内置自主绘制的跨洋通信教学通道，并提供真实海缆地图与星链官方影像的外部链接；教学通道和光点不代表实际海缆分布或实时流量。</p>
 <ol><li>从五层主页选择知识点，按画面中的动作逐步学习。</li><li>点击“演示这一步”启动动作，每步结束自动停住。再点“下一步”继续，拖动进度条可停在关键位置。</li><li>看完一个过程后，在自由实验中改变条件，再比较结果。</li><li>每节都有课堂提问。Packet Tracer 指引位于自由实验中，实际操作在 PT 中完成。</li></ol>
 <h3>资料与教学模型</h3><p>依据本课程《计算机网络2026.3》中的第 1、2、3、4、5、6 章及相关附录制作。模型采用放大的时间与几何比例。波形为机制示意，不预测某型号线缆的速率、距离或误码率。</p>
 <p>线序依据 T568A/B；本例水晶头为非贯通式 8P8C 插头。具体剥线长度、线径匹配和压接工艺按所用插头厂商说明。教学模型、实物制作和 PT 验证各有边界。</p><button className="primary" onClick={()=>setAbout(false)}>开始学习</button></dialog>
 </>;
}
