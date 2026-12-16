import type { ReactNode } from "react";
import InterVlanStoryScene from "./InterVlanScene";
import AclStoryScene from "./AclScene";
import WifiStoryScene from "./WifiScene";
import TransportCompareStoryScene from "./TransportCompareScene";
import VpnStoryScene from "./VpnScene";
import HsrpStoryScene from "./HsrpScene";
import Ipv6StoryScene from "./Ipv6Scene";
import JourneyStoryScene from "./JourneyScene";
import DnsStoryScene from "./DnsScene";
import DhcpStoryScene from "./DhcpScene";
import DhcpRelayStoryScene from "./DhcpRelayScene";
import HttpStoryScene from "./HttpScene";
import FtpStoryScene from "./FtpScene";
import EmailStoryScene from "./EmailScene";
import {
  CoaxScene,
  FiberScene,
  RadioScene,
  TwistedScene,
} from "./StoryVisuals";
import {
  CommunicationScene,
  DelayScene,
  EncodingScene,
  EthernetStoryScene,
  MultiplexScene,
} from "./StoryTopicVisuals";
import type { SceneProps } from "./StoryVisuals";
import VlanStoryScene from "./VlanScene";
import StpStoryScene from "./StpScene";
import ChannelStoryScene from "./ChannelScene";
import IpStoryScene from "./IpScene";
import ArpStoryScene from "./ArpScene";
import RoutingStoryScene from "./RoutingScene";
import AggregationStoryScene from "./AggregationScene";
import IcmpStoryScene from "./IcmpScene";
import NatStoryScene from "./NatScene";
import FragmentStoryScene from "./FragmentScene";
import PortsStoryScene from "./PortsScene";
import HandshakeStoryScene from "./HandshakeScene";
import TeardownStoryScene from "./TeardownScene";
import ReliableStoryScene from "./ReliableScene";
import FlowStoryScene from "./TcpFlowScene";
import CongestionStoryScene from "./TcpCongestionScene";
const renderers: Record<string, (props: SceneProps) => ReactNode> = {
  wifi: WifiStoryScene,
  comparison: TransportCompareStoryScene,
  vpn: VpnStoryScene,
  hsrp: HsrpStoryScene,
  ipv6: Ipv6StoryScene,
  acl: AclStoryScene,
  intervlan: InterVlanStoryScene,
  journey: JourneyStoryScene,
  email: EmailStoryScene,
  ftp: FtpStoryScene,
  http: HttpStoryScene,
  dhcp: (props) =>
    props.id === "relay" ? (
      <DhcpRelayStoryScene {...props} />
    ) : (
      <DhcpStoryScene {...props} />
    ),
  dns: DnsStoryScene,
  tcp: (props) =>
    props.id === "congestion" ? (
      <CongestionStoryScene {...props} />
    ) : props.id === "flow" ? (
      <FlowStoryScene {...props} />
    ) : props.id === "reliable" ? (
      <ReliableStoryScene {...props} />
    ) : props.id === "teardown" ? (
      <TeardownStoryScene {...props} />
    ) : (
      <HandshakeStoryScene {...props} />
    ),
  endpoints: PortsStoryScene,
  datagram: FragmentStoryScene,
  twisted: TwistedScene,
  coax: CoaxScene,
  fiber: FiberScene,
  radio: RadioScene,
  encoding: EncodingScene,
  multiplex: MultiplexScene,
  delay: DelayScene,
  communication: CommunicationScene,
  ethernet: EthernetStoryScene,
  vlan: VlanStoryScene,
  stp: StpStoryScene,
  etherchannel: ChannelStoryScene,
  ipv4: IpStoryScene,
  arp: ArpStoryScene,
  routing: (props) =>
    props.id === "aggregate" ? (
      <AggregationStoryScene {...props} />
    ) : (
      <RoutingStoryScene {...props} />
    ),
  icmp: IcmpStoryScene,
  nat: NatStoryScene,
};
export default function OriginalActionScene({
  lessonKey,
  scene,
  p,
}: {
  lessonKey: string;
  scene: number;
  p: number;
}) {
  const [family, id] = lessonKey.split("/");
  const Scene = renderers[family];
  return (
    <svg
      viewBox={
        lessonKey === "wifi/connect" ||
        lessonKey === "comparison/udp-tcp" ||
        lessonKey === "vpn/tunnel" ||
        lessonKey === "hsrp/failover" ||
        lessonKey === "routing/aggregate" ||
        lessonKey.startsWith("ipv6/") ||
        lessonKey.startsWith("acl/") ||
        lessonKey.startsWith("intervlan/") ||
        lessonKey.startsWith("journey/") ||
        lessonKey.startsWith("tcp/") ||
        lessonKey.startsWith("dns/") ||
        lessonKey.startsWith("dhcp/") ||
        lessonKey.startsWith("email/") ||
        lessonKey.startsWith("ftp/") ||
        lessonKey.startsWith("http/")
          ? "0 0 1200 790"
          : lessonKey === "endpoints/ports"
            ? "0 0 1200 720"
            : lessonKey === "datagram/fragment"
              ? "0 0 1080 620"
              : lessonKey === "routing/ospf"
                ? "0 0 1080 740"
                : lessonKey === "routing/rip-campus"
                  ? "0 0 1080 520"
                  : "0 0 1080 407"
      }
      role="img"
      aria-label="本步网络过程"
    >
      <Scene id={id} step={scene} p={p} />
    </svg>
  );
}
