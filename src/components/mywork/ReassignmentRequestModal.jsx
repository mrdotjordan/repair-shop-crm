import React, { useState, useEffect, useCallback } from "react";
import { User } from "@/api/entities";
import { ReassignmentRequest } from "@/api/entities";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserX, AlertCircle } from "lucide-react";

export default function ReassignmentRequestModal({ ticket, currentUser, onRequestSubmitted }) {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedTechnician, setSelectedTechnician] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    const allUsers = await User.list();
    // Filter out current user
    const otherUsers = allUsers.filter(u => u.email !== currentUser.email);
    setUsers(otherUsers);
  }, [currentUser.email]);

  useEffect(() => {
    if (open) {
      loadUsers();
    }
  }, [open, loadUsers]);

  const handleSubmit = async () => {
    if (!selectedTechnician || !reason.trim()) {
      alert("Please select a technician and provide a reason");
      return;
    }

    setSubmitting(true);

    const selectedUser = users.find(u => u.id === selectedTechnician);
    
    await ReassignmentRequest.create({
      repair_ticket_id: ticket.id,
      ticket_customer_name: ticket.customer_name,
      ticket_device: `${ticket.device_brand} ${ticket.device_model}`,
      current_technician: currentUser.id,
      current_technician_name: currentUser.full_name,
      requested_technician: selectedTechnician,
      requested_technician_name: selectedUser?.full_name || selectedTechnician,
      reason: reason,
      status: "pending"
    });

    setSubmitting(false);
    setOpen(false);
    setSelectedTechnician("");
    setReason("");
    
    if (onRequestSubmitted) {
      onRequestSubmitted();
    }

    alert("Reassignment request submitted! An admin will review it.");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full">
          <UserX className="w-4 h-4 mr-2" />
          Request Reassignment
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Ticket Reassignment</DialogTitle>
          <DialogDescription>
            Request to transfer this ticket to another technician. An admin will review your request.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-900">
              You are requesting to reassign: <strong>{ticket.customer_name}</strong> - {ticket.device_brand} {ticket.device_model}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="technician">Transfer To</Label>
            <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
              <SelectTrigger>
                <SelectValue placeholder="Select technician..." />
              </SelectTrigger>
              <SelectContent>
                {users.map(user => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Reassignment *</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why should this ticket be reassigned? (e.g., workload, expertise, availability)"
              rows={4}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={submitting || !selectedTechnician || !reason.trim()}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Submit Request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}