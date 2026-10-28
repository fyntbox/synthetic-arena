import React from "react";
import { CheckCircle2 } from "lucide-react";

interface PrereqItemProps {
  label: string;
  met: boolean;
}

export function PrereqItem({ label, met }: PrereqItemProps) {
  return (
    <div
      className={`flex items-center gap-2 px-4 py-2 rounded-[6px] border text-[13px] font-medium transition-colors ${
        met
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
          : "bg-red-500/10 border-red-500/20 text-red-400"
      }`}
    >
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
      <span className="ml-auto font-semibold">{met ? "✓" : "✗"}</span>
    </div>
  );
}

