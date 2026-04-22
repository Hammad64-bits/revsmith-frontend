import { Hash, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface VariableChipProps {
  variableName: string;
  fullValue: string;
}

export const VariableChip = ({ variableName, fullValue }: VariableChipProps) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <div className="inline-flex items-center gap-1 px-2 py-1 bg-cyan-100 text-cyan-700 text-xs rounded-full border border-cyan-200 hover:bg-cyan-150 transition-colors cursor-help">
        <Hash className="h-3 w-3" />
        <span className="font-medium">{variableName}</span>
        <Info className="h-3 w-3 opacity-60" />
      </div>
    </TooltipTrigger>
    <TooltipContent side="top" className="max-w-xs">
      <div className="space-y-1">
        <p className="font-medium">Variable: {variableName}</p>
        <p className="text-xs opacity-80">Full value: {fullValue}</p>
      </div>
    </TooltipContent>
  </Tooltip>
); 