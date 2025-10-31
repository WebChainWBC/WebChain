import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  mono?: boolean;
  testId?: string;
}

export function StatCard({ label, value, icon: Icon, trend, mono, testId }: StatCardProps) {
  return (
    <Card className="hover-elevate" data-testid={testId}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
              {label}
            </p>
            <p className={`text-2xl font-bold ${mono ? 'font-mono' : ''}`}>
              {value}
            </p>
            {trend && (
              <p className={`text-xs mt-2 ${trend.isPositive ? 'text-chart-2' : 'text-destructive'}`}>
                {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
              </p>
            )}
          </div>
          {Icon && (
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
              <Icon className="w-5 h-5 text-primary" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
