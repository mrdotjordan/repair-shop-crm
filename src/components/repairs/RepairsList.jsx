
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Smartphone, Laptop, Monitor, Tablet, Receipt, Eye } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const deviceIcons = {
  phone: Smartphone,
  laptop: Laptop,
  desktop: Monitor,
  tablet: Tablet
};

export default function RepairsList({ tickets, loading, onEdit, onDelete, onGenerateInvoice }) {
  const statusColors = {
    intake: "bg-slate-100 text-slate-700 border-slate-300",
    diagnosed: "bg-blue-100 text-blue-700 border-blue-300",
    waiting_parts: "bg-amber-100 text-amber-700 border-amber-300",
    in_progress: "bg-cyan-100 text-cyan-700 border-cyan-300",
    testing: "bg-purple-100 text-purple-700 border-purple-300",
    completed: "bg-green-100 text-green-700 border-green-300",
    picked_up: "bg-slate-100 text-slate-500 border-slate-300"
  };

  const priorityColors = {
    low: "border-l-slate-400",
    normal: "border-l-blue-400",
    high: "border-l-orange-400",
    urgent: "border-l-red-500"
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {tickets.map((ticket) => {
        const DeviceIcon = deviceIcons[ticket.device_type] || Monitor;
        return (
          <motion.div
            key={ticket.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className={`border-l-4 ${priorityColors[ticket.priority]} hover:shadow-md transition-shadow`}>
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
                      <div className="flex items-center gap-2">
                        <Badge className={`${statusColors[ticket.status]} border`}>
                          {ticket.status.replace(/_/g, ' ')}
                        </Badge>
                        <Link to={createPageUrl(`TicketDetails?id=${ticket.id}`)}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(ticket)}
                          className="hover:bg-slate-100"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(ticket.id)}
                          className="hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4 mb-3">
                      <p className="text-sm font-medium text-slate-700 mb-1">Issue:</p>
                      <p className="text-slate-900">{ticket.issue_description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
                      <div className="flex flex-wrap items-center gap-4">
                        <div>📞 {ticket.customer_phone}</div>
                        <div>Created {format(new Date(ticket.created_date), "MMM d, yyyy")}</div>
                        {ticket.assigned_technician && (
                          <div>👤 {ticket.assigned_technician}</div>
                        )}
                        {ticket.priority !== 'normal' && (
                          <Badge variant="outline" className={`${
                            ticket.priority === 'urgent' ? 'text-red-600 border-red-300' :
                            ticket.priority === 'high' ? 'text-orange-600 border-orange-300' :
                            'text-slate-600'
                          }`}>
                            {ticket.priority} priority
                          </Badge>
                        )}
                      </div>
                      <div>
                        {ticket.invoice_id ? (
                          <Link to={createPageUrl(`InvoiceDetails?id=${ticket.invoice_id}`)}>
                            <Button variant="outline" size="sm" className="text-blue-600 border-blue-300 hover:bg-blue-50">
                              <Receipt className="w-4 h-4 mr-2" />
                              View Invoice
                            </Button>
                          </Link>
                        ) : ticket.status === 'completed' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onGenerateInvoice(ticket)}
                            className="text-green-600 border-green-300 hover:bg-green-50"
                          >
                            <Receipt className="w-4 h-4 mr-2" />
                            Generate Invoice
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}

      {tickets.length === 0 && (
        <Card className="border-none shadow-sm">
          <CardContent className="p-12 text-center">
            <p className="text-slate-600">No repair tickets found</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
