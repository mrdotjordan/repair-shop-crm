import React, { useState, useEffect } from "react";
import { Invoice } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, MoreVertical, Eye, DollarSign, Pencil, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { User } from "@/api/entities";
import InvoiceAutoUpdateService from "@/services/InvoiceAutoUpdateService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentNotes, setPaymentNotes] = useState("");

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const data = await Invoice.list("-created_date");
      setInvoices(data || []);
    } catch (error) {
      console.error("Error loading invoices:", error);
      setInvoices([]);
    }
    setLoading(false);
  };

  const handleRecordPayment = async () => {
    if (!selectedInvoice || paymentAmount <= 0) {
      return;
    }
    
    try {
      const currentUser = await User.me();
      const newPayment = {
        date: format(new Date(), 'yyyy-MM-dd'),
        amount: parseFloat(paymentAmount),
        payment_method: paymentMethod,
        notes: paymentNotes,
        recorded_by: currentUser?.full_name || currentUser?.email || "Unknown User"
      };

      const paymentHistory = [...(selectedInvoice.payment_history || []), newPayment];
      const totalPaid = paymentHistory.reduce((sum, p) => sum + p.amount, 0);

      let newStatus = selectedInvoice.status;
      if (totalPaid >= selectedInvoice.total_amount && selectedInvoice.total_amount > 0) {
        newStatus = "paid";
      } else if (totalPaid > 0 && totalPaid < selectedInvoice.total_amount) {
        newStatus = "partial";
      }

      await Invoice.update(selectedInvoice.id, {
        payment_history: paymentHistory,
        amount_paid: totalPaid,
        status: newStatus
      });

      setShowPaymentDialog(false);
      setSelectedInvoice(null);
      setPaymentAmount(0);
      setPaymentMethod("cash");
      setPaymentNotes("");
      loadInvoices();
    } catch (error) {
      console.error("Error recording payment:", error);
      alert("Failed to record payment: " + error.message);
    }
  };

  const openPaymentDialog = (invoice) => {
    setSelectedInvoice(invoice);
    const amountDue = (invoice.total_amount || 0) - (invoice.amount_paid || 0);
    setPaymentAmount(Math.max(0, amountDue));
    setShowPaymentDialog(true);
  };

  const handleUpdateAllInvoices = async () => {
    try {
      await InvoiceAutoUpdateService.updateAllInvoices();
      alert('All invoices have been updated successfully!');
      loadInvoices(); // Refresh the invoice list
    } catch (error) {
      console.error('Error updating invoices:', error);
      alert('Failed to update invoices: ' + error.message);
    }
  };

  const filteredInvoices = invoices.filter(invoice =>
    invoice.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusColors = {
    draft: "bg-slate-100 text-slate-700",
    sent: "bg-blue-100 text-blue-700",
    paid: "bg-green-100 text-green-700",
    partial: "bg-amber-100 text-amber-700",
    void: "bg-red-100 text-red-700"
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Invoices</h1>
          <p className="text-slate-600">Manage all your billing - {invoices.length} total</p>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={handleUpdateAllInvoices}
            variant="outline"
            className="text-blue-600 border-blue-300 hover:bg-blue-50"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Update All Invoices
          </Button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search invoice # or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-80"
            />
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.length > 0 ? (
                  filteredInvoices.map((invoice) => {
                    const amountDue = (invoice.total_amount || 0) - (invoice.amount_paid || 0);
                    return (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                        <TableCell>{invoice.customer_name}</TableCell>
                        <TableCell>{format(new Date(invoice.issue_date), "MMM d, yyyy")}</TableCell>
                        <TableCell>{format(new Date(invoice.due_date), "MMM d, yyyy")}</TableCell>
                        <TableCell>${(invoice.total_amount || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-green-600 font-medium">
                          ${(invoice.amount_paid || 0).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[invoice.status]}>
                            {invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {invoice.status !== 'paid' && invoice.status !== 'void' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openPaymentDialog(invoice)}
                                className="text-green-600 border-green-300 hover:bg-green-50"
                              >
                                <DollarSign className="w-4 h-4 mr-1" />
                                Pay
                              </Button>
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <Link to={createPageUrl(`InvoiceDetails?id=${invoice.id}`)}>
                                    <Eye className="w-4 h-4 mr-2" /> View Details
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link to={createPageUrl(`InvoiceDetails?id=${invoice.id}`)}>
                                    <Pencil className="w-4 h-4 mr-2" /> Edit Invoice
                                  </Link>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center p-8 text-slate-500">
                      {searchTerm ? "No invoices found matching your search" : "No invoices yet"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            {selectedInvoice && (
              <DialogDescription>
                Invoice {selectedInvoice.invoice_number} - {selectedInvoice.customer_name}
                <br />
                Amount due: ${((selectedInvoice.total_amount || 0) - (selectedInvoice.amount_paid || 0)).toFixed(2)}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="payment_amount">Payment Amount ($)</Label>
              <Input
                id="payment_amount"
                type="number"
                min="0"
                step="0.01"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment_method">Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                  <SelectItem value="debit_card">Debit Card</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment_notes">Notes (Optional)</Label>
              <Textarea
                id="payment_notes"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="Check #, transaction ID, etc."
                rows={2}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleRecordPayment} className="bg-green-600 hover:bg-green-700">
              Record Payment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}