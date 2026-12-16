import UpperUnifiedTcp from "./UpperUnifiedTcp";
import UpperUnifiedApps from "./UpperUnifiedApps";
import UpperUnifiedTransport from "./UpperUnifiedTransport";
import UpperUnifiedJourney from "./UpperUnifiedJourney";
import type { UProps } from "./UpperUnifiedShared";

/** One topology, one clock, one SVG. DNS intentionally stays in DnsTheater. */
export default function UpperUnifiedScene(props: UProps) {
  if (props.lessonKey.startsWith("tcp/")) return <UpperUnifiedTcp {...props} />;
  if (props.lessonKey.startsWith("journey/"))
    return <UpperUnifiedJourney {...props} />;
  if (
    props.lessonKey === "endpoints/ports" ||
    props.lessonKey === "comparison/udp-tcp"
  )
    return <UpperUnifiedTransport {...props} />;
  if (
    [
      "dhcp/lease",
      "dhcp/relay",
      "http/page",
      "ftp/transfer",
      "email/journey",
    ].includes(props.lessonKey)
  )
    return <UpperUnifiedApps {...props} />;
  return null;
}
