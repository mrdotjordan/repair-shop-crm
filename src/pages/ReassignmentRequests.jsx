import React, { useState, useEffect } from "react";
import { ReassignmentRequest, RepairTicket } from "@/api/entities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, XCircle, Clock, Eye } from "lucide-react";
import { format } from "date-fns";
import { User } from "@/api/entities";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ReassignmentRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingRequest, setViewingRequest] = useState(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    const data = await ReassignmentRequest.list("-created_date");
    setRequests(data);
    setLoading(false);
  };

  const handleApprove = async (request) => {
    if (!confirm(`Approve reassignment to ${request.requested_technician_name}?`)) return;
    
    setProcessing(true);
    const currentUser = await User.me();

    await RepairTicket.update(request.repair_ticket_id, {
      assigned_technician: request.requested_technician
    });

    await ReassignmentRequest.update(request.id, {
      status: "approved",
      reviewed_by: currentUser.full_name,
      review_date: format(new Date(), 'yyyy-MM-dd'),
      review_notes: reviewNotes
    });

    setViewingRequest(null);
    setReviewNotes("");
    setProcessing(false);
    loadRequests();
  };

  const handleReject = async (request) => {
    if (!reviewNotes.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }

    if (!confirm("Reject this reassignment request?")) return;
    
    setProcessing(true);
    const currentUser = await User.me();

    await ReassignmentRequest.update(request.id, {
      status: "rejected",
      reviewed_by: currentUser.full_name,
      review_date: format(new Date(), 'yyyy-MM-dd'),
      review_notes: reviewNotes
    });

    setViewingRequest(null);
    setReviewNotes("");
    setProcessing(false);
    loadRequests();
  };

  const statusColors = {
    pending: "bg-amber-100 text-amber-700",
    approved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700"
  };

  const pendingRequests = requests.filter(r => r.status === "pending");
  const reviewedRequests = requests.filter(r => r.status !== "pending");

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
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Reassignment Requests</h1>
        <p className="text-slate-600">Review and approve ticket reassignments - {pendingRequests.length} pending</p>
      </div>

      {pendingRequests.length > 0 && (
        <Card className="mb-6 border-none shadow-sm">
          <CardContent className="p-0">
            <div className="bg-amber-50 border-b border-amber-200 p-4">
              <h2 className="font-bold text-amber-900 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Pending Requests ({pendingRequests.length})
              </h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.ticket_customer_name}</p>
                        <p className="text-sm text-slate-500">{request.ticket_device}</p>
                      </div>
                    </TableCell>
                    <TableCell>{request.current_technician_name}</TableCell>
                    <TableCell className="font-medium text-blue-600">{request.requested_technician_name}</TableCell>
                    <TableCell>{format(new Date(request.created_date), "MMM d, yyyy")}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[request.status]}>
                        {request.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setViewingRequest(request);
                          setReviewNotes("");
                        }}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {reviewedRequests.length > 0 && (
        <Card className="border-none shadow-sm">
          <CardContent className="p-0">
            <div className="bg-slate-50 border-b border-slate-200 p-4">
              <h2 className="font-bold text-slate-900">Reviewed Requests</h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Reviewed By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviewedRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.ticket_customer_name}</p>
                        <p className="text-sm text-slate-500">{request.ticket_device}</p>
                      </div>
                    </TableCell>
                    <TableCell>{request.current_technician_name}</TableCell>
                    <TableCell>{request.requested_technician_name}</TableCell>
                    <TableCell>{request.reviewed_by}</TableCell>
                    <TableCell>{request.review_date ? format(new Date(request.review_date), "MMM d, yyyy") : "-"}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[request.status]}>
                        {request.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!viewingRequest} onOpenChange={() => setViewingRequest(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Review Reassignment Request</DialogTitle>
            <DialogDescription>
              Review the details and approve or reject this request
            </DialogDescription>
          </DialogHeader>

          {viewingRequest && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Ticket</p>
                  <p className="font-medium">{viewingRequest.ticket_customer_name}</p>
                  <p className="text-sm text-slate-600">{viewingRequest.ticket_device}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Requested Date</p>
                  <p>{format(new Date(viewingRequest.created_date), "MMM d, yyyy 'at' h:mm a")}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Current Technician</p>
                  <p className="font-medium">{viewingRequest.current_technician_name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Requested Technician</p>
                  <p className="font-medium text-blue-600">{viewingRequest.requested_technician_name}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-500 mb-2">Reason for Request</p>
                <Card className="bg-slate-50">
                  <CardContent className="p-4">
                    <p>{viewingRequest.reason}</p>
                  </CardContent>
                </Card>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Review Notes {viewingRequest.status === "pending" && "(Optional)"}
                </label>
                <Textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Add notes about your decision..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setViewingRequest(null);
                    setReviewNotes("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleReject(viewingRequest)}
                  disabled={processing}
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleApprove(viewingRequest)}
                  disabled={processing}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}