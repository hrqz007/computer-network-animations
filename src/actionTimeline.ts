import type { ActionPart } from "./actionTypes";

export function actionFrame(parts: ActionPart[], progress: number) {
  const total = parts.reduce((sum, part) => sum + (part.weight ?? 1), 0);
  const position = Math.max(0, Math.min(1, progress)) * total;
  let before = 0;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i],
      weight = part.weight ?? 1;
    if (position < before + weight || i === parts.length - 1) {
      const fraction = Math.max(0, Math.min(1, (position - before) / weight));
      const from = part.from ?? 0,
        to = part.to ?? 1;
      return { scene: part.scene, p: from + (to - from) * fraction };
    }
    before += weight;
  }
  throw new Error("动画动作缺少分镜");
}
