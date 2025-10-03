import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, Activity, Wrench, FlaskConical, 
  Phone, ArrowRightLeft, Clock 
} from "lucide-react";
import { format } from "date-fns";

const actionIcons = {
  note: FileText,
  status_change: ArrowRightLeft,
  part_used: Wrench,
  diagnostic: Activity,
  test_result: FlaskConical,
  customer_contact: Phone
};

const actionColors = {
  note: "bg-slate-100 text-slate-700",
  status_change: "bg-blue-100 text-blue-700",
  part_used: "bg-purple-100 text-purple-700",
  diagnostic: "bg-cyan-100 text-cyan-700",
  test_result: "bg-green-100 text-green-700",
  customer_contact: "bg-amber-100 text-amber-700"
};

export default function RepairLogTimeline({ logs }) {
  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Repair Timeline
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {logs.length > 0 ? (
          <div className="space-y-4">
            {logs.map((log, index) => {
              const Icon = actionIcons[log.action_type] || FileText;
              return (
                <div key={log.id} className="relative">
                  {index < logs.length - 1 && (
                    <div className="absolute left-5 top-10 w-0.5 h-full bg-slate-200" />
                  )}
                  <div className="flex gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${actionColors[log.action_type]}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-start justify-between mb-1">
                        <Badge variant="outline" className="text-xs">
                          {log.action_type.replace(/_/g, ' ')}
                        </Badge>
                        <p className="text-xs text-slate-500">
                          {format(new Date(log.created_date), "MMM d, h:mm a")}
                        </p>
                      </div>
                      <p className="text-sm text-slate-900 mb-1">{log.description}</p>
                      <p className="text-xs text-slate-500">{log.technician_name}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500">
            <Clock className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>No activity yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}