
import React, { useState, useEffect, useCallback } from "react";
import { RepairTicket, User, RepairLog, InventoryItem } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Smartphone, Laptop, Tablet, Gamepad2, Watch,
  Monitor, ArrowLeft, Package
} from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

import DeviceInfoCard from "../components/mywork/DeviceInfoCard";
import RepairLogTimeline from "../components/mywork/RepairLogTimeline";
import QuickActions from "../components/mywork/QuickActions";
import LaborTracker from "../components/mywork/LaborTracker";
import PartsSelector from "../components/repairs/PartsSelector";

const deviceIcons = {
  phone: Smartphone,
  laptop: Laptop,
  desktop: Monitor,
  tablet: Tablet,
  gaming_console: Gamepad2,
  smart_watch: Watch
};

export default function TicketDetails() {
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [repairLogs, setRepairLogs] = useState([]);
  const [note, setNote] = useState("");
  const [actionType, setActionType] = useState("note");
  const [updating, setUpdating] = useState(false);

  const loadRepairLogs = useCallback(async (ticketId) => {
    const allLogs = await RepairLog.list("-created_date");
    const logs = allLogs.filter(log => log.repair_ticket_id === ticketId);
    setRepairLogs(logs);
  }, []);

  const loadTicket = useCallback(async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      const ticketData = await RepairTicket.get(id);
      setTicket(ticketData);
      await loadRepairLogs(id);
    }
  }, [loadRepairLogs]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const currentUser = await User.me();
    setUser(currentUser);
    await loadTicket();
    setLoading(false);
  }, [loadTicket]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (ticketId, newStatus) => {
    setUpdating(true);
    const ticketBeforeUpdate = ticket;
    await RepairTicket.update(ticketId, { status: newStatus });
    
    await RepairLog.create({
      repair_ticket_id: ticketId,
      action_type: "status_change",
      description: `Status changed from ${ticketBeforeUpdate.status.replace(/_/g, ' ')} to ${newStatus.replace(/_/g, ' ')}`,
      technician_name: user.full_name,
      technician_email: user.email,
      old_status: ticketBeforeUpdate.status,
      new_status: newStatus
    });

    await loadTicket();
    setUpdating(false);
  };

  const addLogEntry = async () => {
    if (!note.trim() || !ticket) return;
    setUpdating(true);

    await RepairLog.create({
      repair_ticket_id: ticket.id,
      action_type: actionType,
      description: note,
      technician_name: user.full_name,
      technician_email: user.email
    });

    setNote("");
    await loadRepairLogs(ticket.id);
    setUpdating(false);
  };

  const handleLaborUpdate = async (laborData) => {
    if (!ticket) return;
    setUpdating(true);

    await RepairTicket.update(ticket.id, laborData);

    const description = laborData.labor_type === 'hourly' 
      ? `Updated labor: ${laborData.labor_hours} hrs @ $${laborData.hourly_rate}/hr = $${laborData.labor_cost.toFixed(2)}`
      : `Updated labor: Flat rate $${laborData.labor_cost.toFixed(2)}`;

    await RepairLog.create({
      repair_ticket_id: ticket.id,
      action_type: "note",
      description: description,
      technician_name: user.full_name,
      technician_email: user.email
    });

    await loadTicket();
    setUpdating(false);
  };

  const handlePartsChange = async (parts) => {
    if (!ticket) return;
    setUpdating(true);

    const oldParts = ticket.parts_used || [];
    
    for (const oldPart of oldParts) {
      const inventoryItem = await InventoryItem.get(oldPart.inventory_item_id);
      if (inventoryItem) {
        await InventoryItem.update(oldPart.inventory_item_id, {
          quantity: inventoryItem.quantity + oldPart.quantity
        });
      }
    }
    
    for (const part of parts) {
      const inventoryItem = await InventoryItem.get(part.inventory_item_id);
      if (inventoryItem) {
        await InventoryItem.update(part.inventory_item_id, {
          quantity: inventoryItem.quantity - part.quantity
        });
      }
    }

    await RepairTicket.update(ticket.id, { parts_used: parts });

    const newPartsAdded = parts.filter(
      part => !oldParts.some(oldPart => oldPart.inventory_item_id === part.inventory_item_id)
    );
    
    for (const part of newPartsAdded) {
      await RepairLog.create({
        repair_ticket_id: ticket.id,
        action_type: "part_used",
        description: `Used ${part.quantity}x ${part.part_name} ($${part.total_cost.toFixed(2)})`,
        technician_name: user.full_name,
        technician_email: user.email
      });
    }

    await loadTicket();
    setUpdating(false);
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

  if (!ticket) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-600 mb-4">Ticket not found</p>
        <Button onClick={() => navigate(createPageUrl("MyWork"))}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to My Work
        </Button>
      </div>
    );
  }

  const DeviceIcon = deviceIcons[ticket.device_type] || Monitor;

  return (
    <div className="p-6 md:p-8 bg-slate-100 min-h-full">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => navigate(createPageUrl("MyWork"))}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to My Work
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="border-none shadow-sm mb-6">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <DeviceIcon className="w-6 h-6 text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900 mb-1">
                          {ticket.customer_name}
                        </h1>
                        <p className="text-slate-600">
                          {ticket.device_brand} {ticket.device_model}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge className={`${statusColors[ticket.status]} border text-base px-3 py-1`}>
                          {ticket.status.replace(/_/g, ' ')}
                        </Badge>
                        {ticket.priority !== 'normal' && (
                          <Badge variant="outline" className={`${priorityColors[ticket.priority]} text-sm`}>
                            {ticket.priority}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4 mb-3">
                      <p className="text-sm font-medium text-slate-700 mb-1">Issue:</p>
                      <p className="text-slate-900">{ticket.issue_description}</p>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <div>Created {format(new Date(ticket.created_date), "MMM d, yyyy")}</div>
                      {ticket.customer_phone && <div>📞 {ticket.customer_phone}</div>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm mb-6">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-lg font-bold">Add Log Entry</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-2 block">
                    Entry Type
                  </label>
                  <Select value={actionType} onValueChange={setActionType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="note">General Note</SelectItem>
                      <SelectItem value="diagnostic">Diagnostic</SelectItem>
                      <SelectItem value="part_used">Part Used</SelectItem>
                      <SelectItem value="test_result">Test Result</SelectItem>
                      <SelectItem value="customer_contact">Customer Contact</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700 mb-2 block">
                    Description
                  </label>
                  <Textarea
                    placeholder="What did you do or find?"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={4}
                    className="mb-3"
                  />
                  <Button 
                    onClick={addLogEntry} 
                    disabled={!note.trim() || updating}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    Add Entry
                  </Button>
                </div>
              </CardContent>
            </Card>

            <RepairLogTimeline logs={repairLogs} />
          </div>

          <div className="space-y-6">
            <DeviceInfoCard ticket={ticket} />

            <QuickActions
              ticket={ticket}
              onStatusChange={updateStatus}
              updating={updating}
              currentUser={user}
            />

            <LaborTracker
              ticket={ticket}
              onUpdate={handleLaborUpdate}
              isUpdating={updating}
            />

            <Card className="border-none shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Parts Management
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <PartsSelector
                  partsUsed={ticket.parts_used || []}
                  onPartsChange={handlePartsChange}
                  isUpdating={updating}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
