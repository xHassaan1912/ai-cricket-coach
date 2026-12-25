import { Camera, CheckCircle2 } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { SHOT_DEFINITIONS } from "@/features/biomechanics";
import type { SessionConfig } from "../types";
import { ProPoseDiagram } from "./ProPoseDiagram";

export interface IdealFormGuideProps {
  config: SessionConfig;
}

export function IdealFormGuide({ config }: IdealFormGuideProps) {
  const shot = SHOT_DEFINITIONS[config.shot];
  const handedLabel =
    config.handedness === "right" ? "Right-Handed" : "Left-Handed";

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">
          Ideal {shot.title} Guide
        </h2>
        <Badge tone="cyan">{handedLabel}</Badge>
      </div>

      <ProPoseDiagram shot={config.shot} handedness={config.handedness} />

      <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs text-slate-300">
        <Camera className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
        <span>{shot.cameraGuide}</span>
      </div>

      <ul className="space-y-2 text-xs text-slate-300">
        {shot.checklist.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
