import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Integration } from "../types";
import { cn } from "@/lib/utils";
import Image from "next/image";

interface IntegrationCardProps {
  integration: Integration;
  onClick: (integration: Integration) => void;
}

export function IntegrationCard({ integration, onClick }: IntegrationCardProps) {
  return (
    <Card 
    className={cn(
      "group cursor-pointer transition-all duration-300",
      "h-40 relative overflow-hidden border border-slate-200 bg-white backdrop-blur-sm",
      "hover:shadow-lg hover:border-gray-300",
      "hover:scale-[1.02] hover:-translate-y-0.5",
      "rounded-lg"
    )}
    onClick={() => onClick(integration)}
  >
    <CardContent className="p-6 h-full flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center text-xl font-bold overflow-hidden"
              style={{ backgroundColor: integration.logo ? '#ffffff' : integration.color }}
            >
              {integration.logo ? (
                <Image
                  src={integration.logo}
                  alt={`${integration.name} logo`}
                  width={32}
                  height={32}
                  className="object-contain"
                />
              ) : (
                integration.icon
              )}
            </div>
            {integration.name.toLowerCase() === 'zendesk' && (
              <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-[8px] px-1 py-0.5 rounded-sm font-medium shadow-sm">
                Beta
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1 w-full">
            
          
          <div className="flex gap-1 w-full justify-between items-center">
            <h3 className="font-semibold text-gray-900 group-hover:text-black transition-colors duration-300 text-sm">
              {integration.name}
            </h3>
            <Badge 
          variant={integration.enabled ? "default" : "secondary"}
          className={cn(
            "text-xs cursor-default",
            integration.enabled 
              ? "bg-green-50 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-600" 
              : "bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-50 hover:text-amber-600"
          )}
        >
          {integration.enabled ? "Connected" : "Not connected"}
        </Badge>
          </div>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed">
              {integration.description}
            </p>
            </div>
        </div>

        
        
        
      </div>
      
     
    </CardContent>
  </Card>
  );
} 