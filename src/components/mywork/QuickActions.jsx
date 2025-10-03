import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Zap } from "lucide-react";
import ReassignmentRequestModal from "./ReassignmentRequestModal";

export default function QuickActions({ ticket, onStatusChange, updating, currentUser }) {
  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-3">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-2 block">
            Update Status
          </label>
          <Select
            value={ticket.status}
            onValueChange={(value) => onStatusChange(ticket.id, value)}
            disabled={updating}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="intake">Intake</SelectItem>
              <SelectItem value="diagnosed">Diagnosed</SelectItem>
              <SelectItem value="waiting_parts">Waiting for Parts</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="testing">Testing</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onStatusChange(ticket.id, "diagnosed")}
            disabled={updating || ticket.status === "diagnosed"}
            className="text-xs"
          >
            Mark Diagnosed
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onStatusChange(ticket.id, "in_progress")}
            disabled={updating || ticket.status === "in_progress"}
            className="text-xs"
          >
            Start Work
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onStatusChange(ticket.id, "testing")}
            disabled={updating || ticket.status === "testing"}
            className="text-xs"
          >
            Begin Testing
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onStatusChange(ticket.id, "completed")}
            disabled={updating || ticket.status === "completed"}
            className="text-xs bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
          >
            Mark Done
          </Button>
        </div>

        {currentUser && currentUser.role !== 'admin' && (
          <div className="pt-3 border-t border-slate-100">
            <ReassignmentRequestModal 
              ticket={ticket} 
              currentUser={currentUser}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}