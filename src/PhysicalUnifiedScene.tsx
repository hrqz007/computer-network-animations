import type { ActionSceneProps } from "./actionTypes";
import { physicalActions } from "./physicalActions";
import {
  CableWorkbench,
  CoaxUnified,
  DifferentialScene,
} from "./PhysicalUnifiedWires";
import {
  FiberUnified,
  OceanMapUnified,
  SeaLayingUnified,
  SeaStructureUnified,
} from "./PhysicalUnifiedOptics";
import { RadioRoomUnified, SpaceUnified } from "./PhysicalUnifiedWireless";
import { EncodingUnified, MultiplexUnified } from "./PhysicalUnifiedSignals";
import { CommunicationUnified, DelayUnified } from "./PhysicalUnifiedTiming";
import { clamp, type PhysicalFrame } from "./PhysicalUnifiedPrimitives";

/** One physical experiment, one coordinate system, one parent-controlled clock. */
export default function PhysicalUnifiedScene({
  lessonKey,
  index,
  p,
}: ActionSceneProps) {
  const [group, id] = lessonKey.split("/");
  const count = physicalActions[lessonKey]?.steps.length ?? 1;
  const frame: PhysicalFrame = {
    id,
    index: Math.max(
      0,
      Math.min(count - 1, Math.floor(Number.isFinite(index) ? index : 0)),
    ),
    p: clamp(Number.isFinite(p) ? p : 0),
  };
  const scene =
    group === "twisted" ? (
      id === "signal" ? (
        <DifferentialScene {...frame} />
      ) : (
        <CableWorkbench {...frame} />
      )
    ) : group === "coax" ? (
      <CoaxUnified {...frame} />
    ) : group === "fiber" ? (
      id === "sea-structure" ? (
        <SeaStructureUnified {...frame} />
      ) : id === "sea-laying" ? (
        <SeaLayingUnified {...frame} />
      ) : id === "global-map" ? (
        <OceanMapUnified {...frame} />
      ) : (
        <FiberUnified {...frame} />
      )
    ) : group === "radio" ? (
      id === "propagation" || id === "interference" ? (
        <RadioRoomUnified {...frame} />
      ) : (
        <SpaceUnified {...frame} />
      )
    ) : group === "encoding" ? (
      <EncodingUnified {...frame} />
    ) : group === "multiplex" ? (
      <MultiplexUnified {...frame} />
    ) : group === "delay" ? (
      <DelayUnified {...frame} />
    ) : group === "communication" ? (
      <CommunicationUnified {...frame} />
    ) : null;
  return (
    <svg
      viewBox="0 0 1100 650"
      role="img"
      aria-label={`物理层完整实验场景 ${lessonKey}`}
      data-unified-scene={lessonKey}
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        background: "#faf9ee",
        borderRadius: 18,
      }}
    >
      <rect
        x="1"
        y="1"
        width="1098"
        height="648"
        rx="18"
        fill="#faf9ee"
        stroke="#dedfcf"
      />
      {scene}
    </svg>
  );
}
