export type LearningMode = "story" | "lab";
export default function LearningModes({
  mode,
  onChange,
}: {
  mode: LearningMode;
  onChange: (mode: LearningMode) => void;
}) {
  return (
    <div className="switch-mode lesson-mode" role="group" aria-label="学习方式">
      <button
        className={mode === "story" ? "active" : ""}
        aria-pressed={mode === "story"}
        onClick={() => onChange("story")}
      >
        动画演示
      </button>
      <button
        className={mode === "lab" ? "active" : ""}
        aria-pressed={mode === "lab"}
        onClick={() => onChange("lab")}
      >
        自由实验与 Packet Tracer
      </button>
    </div>
  );
}
