import React, { useState, useEffect } from "react";
import { RepairTicket, User } from "@/api/entities";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Smartphone, Laptop, Tablet, Gamepad2, Watch,
  Monitor, CheckCircle2, Clock, Eye
} from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

const deviceIcons = {
  phone: Smartphone,
  laptop: Laptop,
  desktop: Monitor,
  tablet: Tablet,
  gaming_console: Gamepad2,
  smart_watch: Watch
};

export default function MyWork() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const currentUser = await User.me();
    setUser(currentUser);
    const allTickets = await RepairTicket.list("-created_date");
    const myTickets = allTickets.filter(t => t.assigned_technician === currentUser.id);
    
    const sortedTickets = myTickets.sort((a, b) => {
      const aCompleted = ['completed', 'picked_up'].includes(a.status);
      const bCompleted = ['completed', 'picked_up'].includes(b.status);
      
      if (aCompleted && !bCompleted) return 1;
      if (!aCompleted && bCompleted) return -1;
      
      return new Date(b.created_date) - new Date(a.created_date);
    });
    
    setTickets(sortedTickets);
    setLoading(false);
  };


  const statusColors = {
    intake: "bg-slate-100 text-slate-700 border-slate-300",
    diagnosed: "bg-blue-100 text-blue-700 border-blue-300",
    waiting_parts: "bg-amber-100 text-amber-700 border-amber-300",
    in_progress: "bg-cyan-100 text-cyan-700 border-cyan-300",
    testing: "bg-purple-100 text-purple-700 border-purple-300",
    completed: "bg-green-100 text-green-700 border-green-300",
    picked_up: "bg-emerald-100 text-emerald-700 border-emerald-300"
  };

  const priorityColors = {
    low: "text-slate-600",
    normal: "text-blue-600",
    high: "text-orange-600",
    urgent: "text-red-600"
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">My Work</h1>
        <p className="text-slate-600">Your assigned repairs - {tickets.filter(t => !['completed', 'picked_up'].includes(t.status)).length} active</p>
      </div>

      <div className="space-y-4">
        {tickets.map((ticket) => {
          const DeviceIcon = deviceIcons[ticket.device_type] || Monitor;
          return (
            <Card 
              key={ticket.id}
              className="border-2 border-transparent cursor-pointer transition-all hover:shadow-md hover:border-blue-200"
              onClick={() => navigate(createPageUrl(`TicketDetails?id=${ticket.id}`))}
            >
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <DeviceIcon className="w-6 h-6 text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-bold text-slate-900 text-lg mb-1">
                          {ticket.customer_name}
                        </h3>
                        <p className="text-slate-600">
                          {ticket.device_brand} {ticket.device_model}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge className={`${statusColors[ticket.status]} border`}>
                          {ticket.status.replace(/_/g, ' ')}
                        </Badge>
                        {ticket.priority !== 'normal' && (
                          <Badge variant="outline" className={priorityColors[ticket.priority]}>
                            {ticket.priority}
                          </Badge>
                        )}
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(createPageUrl(`TicketDetails?id=${ticket.id}`));
                            }}
                            className="hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4 mb-3">
                      <p className="text-sm font-medium text-slate-700 mb-1">Issue:</p>
                      <p className="text-slate-900">{ticket.issue_description}</p>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        Created {format(new Date(ticket.created_date), "MMM d, yyyy")}
                      </div>
                      {ticket.customer_phone && (
                        <div>
                          📞 {ticket.customer_phone}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {tickets.length === 0 && (
          <Card className="border-none shadow-sm">
            <CardContent className="p-12 text-center">
              <CheckCircle2 className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">No repairs assigned</h3>
              <p className="text-slate-600">You don't have any repairs assigned to you right now</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}