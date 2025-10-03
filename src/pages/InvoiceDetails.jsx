
import React, { useState, useEffect, useRef } from "react";
import { Invoice, Settings as SettingsEntity } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wrench, Printer, DollarSign, Trash2, Plus, Pencil, X, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { User } from "@/api/entities";
import InvoiceAutoUpdateService from "@/services/InvoiceAutoUpdateService";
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

export default function InvoiceDetails() {
  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentNotes, setPaymentNotes] = useState("");
  const printRef = useRef();

  const loadInvoice = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      const data = await Invoice.get(id);
      const totalPaidFromHistory = (data.payment_history || []).reduce((sum, p) => sum + p.amount, 0);
      setInvoice({ ...data, amount_paid: totalPaidFromHistory });
    }
  };

  const loadData = async () => {
    setLoading(true);
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      const invoiceData = await Invoice.get(id);
      const totalPaidFromHistory = (invoiceData.payment_history || []).reduce((sum, p) => sum + p.amount, 0);
      setInvoice({ ...invoiceData, amount_paid: totalPaidFromHistory });
      
      const allSettings = await SettingsEntity.list();
      if (allSettings.length > 0) {
        setSettings(allSettings[0]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);
  
  const handlePrint = () => {
    window.print();
  };
  
  const handleRecordPayment = async () => {
    if (!invoice || paymentAmount <= 0) {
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

      const paymentHistory = [...(invoice.payment_history || []), newPayment];
      const totalPaid = paymentHistory.reduce((sum, p) => sum + p.amount, 0);

      const currentLineItems = invoice.line_items || [];
      const calculatedSubtotal = currentLineItems.reduce((sum, item) => sum + (item.total || 0), 0);
      const taxRateForCalculation = invoice.tax_rate !== undefined && invoice.tax_rate !== null
                                    ? invoice.tax_rate
                                    : (settings?.default_tax_rate || 0);
      const calculatedTaxAmount = calculatedSubtotal * (taxRateForCalculation / 100);
      const calculatedTotalAmount = calculatedSubtotal + calculatedTaxAmount;

      let newStatus = invoice.status;
      if (totalPaid >= calculatedTotalAmount && calculatedTotalAmount > 0) {
        newStatus = "paid";
      } else if (totalPaid > 0 && totalPaid < calculatedTotalAmount) {
        newStatus = "partial";
      } else if (totalPaid === 0 && newStatus !== 'draft') {
        newStatus = 'sent';
      }

      await Invoice.update(invoice.id, {
        payment_history: paymentHistory,
        amount_paid: totalPaid,
        status: newStatus
      });

      setShowPaymentDialog(false);
      setPaymentAmount(0);
      setPaymentMethod("cash");
      setPaymentNotes("");
      loadInvoice();
    } catch (error) {
      console.error("Error recording payment:", error);
      alert("Failed to record payment: " + error.message);
    }
  };

  const handleUpdate = async () => {
    if (!invoice) return;
    const currentLineItems = invoice.line_items || [];
    const subtotal = currentLineItems.reduce((sum, item) => sum + (item.total || 0), 0);
    
    const tax_rate_for_save = invoice.tax_rate !== undefined && invoice.tax_rate !== null
                              ? invoice.tax_rate
                              : (settings?.default_tax_rate || 0);

    const tax_amount = subtotal * (tax_rate_for_save / 100);
    const total_amount = subtotal + tax_amount;

    await Invoice.update(invoice.id, {
      ...invoice,
      subtotal,
      tax_amount,
      total_amount,
      line_items: currentLineItems,
      tax_rate: tax_rate_for_save,
    });
    setIsEditing(false);
    loadInvoice();
  };

  const handleAutoUpdateFromRepairTicket = async () => {
    if (!invoice || !invoice.repair_ticket_id) {
      alert('This invoice is not linked to a repair ticket.');
      return;
    }

    try {
      const updatedInvoice = await InvoiceAutoUpdateService.updateInvoiceFromRepairTicket(invoice.id, true);
      setInvoice(updatedInvoice);
      alert('Invoice has been updated from the repair ticket!');
    } catch (error) {
      console.error('Error auto-updating invoice:', error);
      alert('Failed to update invoice: ' + error.message);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!invoice) return;
    await Invoice.update(invoice.id, { status: newStatus });
    loadInvoice();
  };

  const handleLineItemChange = (index, field, value) => {
    const updatedLineItems = [...(invoice.line_items || [])];
    updatedLineItems[index][field] = value;
    if (field === 'quantity' || field === 'unit_price') {
      updatedLineItems[index].total = (updatedLineItems[index].quantity || 0) * (updatedLineItems[index].unit_price || 0);
    }
    setInvoice({ ...invoice, line_items: updatedLineItems });
  };
  
  const addLineItem = () => {
    const newLineItems = [...(invoice.line_items || []), { description: "", quantity: 1, unit_price: 0, total: 0 }];
    setInvoice({ ...invoice, line_items: newLineItems });
  };

  const removeLineItem = (index) => {
    const newLineItems = invoice.line_items.filter((_, i) => i !== index);
    setInvoice({ ...invoice, line_items: newLineItems });
  };

  const removePayment = async (paymentIndex) => {
    if (!confirm("Remove this payment record?")) return;
    
    const updatedPaymentHistory = invoice.payment_history.filter((_, i) => i !== paymentIndex);
    const totalPaid = updatedPaymentHistory.reduce((sum, p) => sum + p.amount, 0);
    
    const currentLineItems = invoice.line_items || [];
    const calculatedSubtotal = currentLineItems.reduce((sum, item) => sum + (item.total || 0), 0);
    const taxRateForCalculation = invoice.tax_rate !== undefined && invoice.tax_rate !== null
                                  ? invoice.tax_rate
                                  : (settings?.default_tax_rate || 0);
    const calculatedTaxAmount = calculatedSubtotal * (taxRateForCalculation / 100);
    const calculatedTotalAmount = calculatedSubtotal + calculatedTaxAmount;

    let newStatus = invoice.status;
    if (totalPaid >= calculatedTotalAmount && calculatedTotalAmount > 0) {
      newStatus = "paid";
    } else if (totalPaid > 0 && totalPaid < calculatedTotalAmount) {
      newStatus = "partial";
    } else if (totalPaid === 0) {
      newStatus = invoice.status === 'paid' || invoice.status === 'partial' ? 'sent' : invoice.status;
    }

    await Invoice.update(invoice.id, {
      payment_history: updatedPaymentHistory,
      amount_paid: totalPaid,
      status: newStatus
    });
    
    loadInvoice();
  };

  if (loading) return <div className="p-8 text-center">Loading invoice...</div>;
  if (!invoice) return <div className="p-8 text-center">Invoice not found.</div>;

  const lineItems = invoice.line_items || [];
  const displayTaxRate = invoice.tax_rate !== undefined && invoice.tax_rate !== null
                         ? invoice.tax_rate
                         : (settings?.default_tax_rate || 0);
  const subtotal = lineItems.reduce((sum, item) => sum + (item.total || 0), 0);
  const taxAmount = subtotal * (displayTaxRate / 100);
  const totalAmount = subtotal + taxAmount;
  const amountPaid = invoice.amount_paid || 0;
  const amountDue = totalAmount - amountPaid;

  const companyName = settings?.company_name || "TechRepair Inc.";
  const companyAddressLines = settings?.company_address ? settings.company_address.split('\n') : ["123 Tech Lane", "Springfield, IL 62704"];
  const companyPhone = settings?.company_phone || "(555) 123-4567";

  const statusColors = {
    draft: "bg-slate-100 text-slate-700",
    sent: "bg-blue-100 text-blue-700",
    paid: "bg-green-100 text-green-700",
    partial: "bg-amber-100 text-amber-700",
    void: "bg-red-100 text-red-700"
  };

  return (
    <div className="p-4 md:p-8 bg-slate-100 min-h-full">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none; }
        }
      `}</style>

      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6 no-print">
          <h1 className="text-2xl font-bold text-slate-800">Invoice {invoice.invoice_number}</h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint}><Printer className="w-4 h-4 mr-2" /> Print</Button>
            {invoice.repair_ticket_id && !isEditing && (
              <Button 
                variant="outline" 
                onClick={handleAutoUpdateFromRepairTicket}
                className="text-blue-600 border-blue-300 hover:bg-blue-50"
              >
                <RefreshCw className="w-4 h-4 mr-2" /> Auto-Update
              </Button>
            )}
            {!isEditing && invoice.status !== 'void' && (
              <Button variant="outline" onClick={() => setIsEditing(true)}>
                <Pencil className="w-4 h-4 mr-2" /> Edit
              </Button>
            )}
            {isEditing && (
              <Button variant="outline" onClick={() => { setIsEditing(false); loadInvoice(); }}>
                <X className="w-4 h-4 mr-2" /> Cancel
              </Button>
            )}
            {invoice.status !== 'paid' && invoice.status !== 'void' && (
              <Button onClick={() => {setShowPaymentDialog(true); setPaymentAmount(Math.max(0, amountDue))}} className="bg-green-600 hover:bg-green-700">
                <DollarSign className="w-4 h-4 mr-2" /> Record Payment
              </Button>
            )}
            {invoice.status === 'draft' && !isEditing && <Button onClick={() => { handleStatusChange('sent'); }}>Finalize & Send</Button>}
          </div>
        </div>

        <Card id="print-area" ref={printRef} className="shadow-lg">
          <CardContent className="p-8 md:p-12">
            <header className="flex justify-between items-start mb-12">
              <div>
                {settings?.company_logo_url && (
                  <img 
                    src={settings.company_logo_url} 
                    alt={companyName}
                    className="h-16 w-auto object-contain mb-4"
                  />
                )}
                <div className="flex items-center gap-3 mb-4">
                  {!settings?.company_logo_url && <Wrench className="w-8 h-8 text-blue-600" />}
                  <h2 className="text-2xl font-bold">{companyName}</h2>
                </div>
                {companyAddressLines.map((line, i) => (
                  <p key={i} className="text-slate-600">{line}</p>
                ))}
                <p className="text-slate-600">{companyPhone}</p>
              </div>
              <div className="text-right">
                <h1 className="text-4xl font-bold text-slate-800 mb-2">INVOICE</h1>
                <Badge className={`text-lg ${statusColors[invoice.status] || statusColors.draft}`}>{invoice.status.toUpperCase()}</Badge>
              </div>
            </header>

            <section className="grid md:grid-cols-2 gap-8 mb-12">
              <div>
                <p className="font-semibold text-slate-600 mb-2">BILLED TO</p>
                {isEditing ? (
                  <>
                    <Input 
                      value={invoice.customer_name} 
                      onChange={(e) => setInvoice({...invoice, customer_name: e.target.value})}
                      className="mb-2 font-bold"
                    />
                    <Textarea
                      value={invoice.customer_address || ''}
                      onChange={(e) => setInvoice({...invoice, customer_address: e.target.value})}
                      rows={3}
                    />
                  </>
                ) : (
                  <>
                    <p className="font-bold text-lg">{invoice.customer_name}</p>
                    <p>{invoice.customer_address}</p>
                  </>
                )}
              </div>
              <div className="text-left md:text-right">
                <p><span className="font-semibold text-slate-600">Invoice Number: </span>{invoice.invoice_number}</p>
                <p><span className="font-semibold text-slate-600">Issue Date: </span>
                  {isEditing ? (
                    <Input 
                      type="date" 
                      value={invoice.issue_date} 
                      onChange={(e) => setInvoice({...invoice, issue_date: e.target.value})}
                      className="inline-block w-40 ml-2"
                    />
                  ) : (
                    format(new Date(invoice.issue_date), "MMM d, yyyy")
                  )}
                </p>
                <p><span className="font-semibold text-slate-600">Due Date: </span>
                  {isEditing ? (
                    <Input 
                      type="date" 
                      value={invoice.due_date} 
                      onChange={(e) => setInvoice({...invoice, due_date: e.target.value})}
                      className="inline-block w-40 ml-2"
                    />
                  ) : (
                    format(new Date(invoice.due_date), "MMM d, yyyy")
                  )}
                </p>
              </div>
            </section>

            <section className="mb-12">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    {isEditing && <TableHead></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lineItems.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{isEditing ? <Input value={item.description} onChange={e => handleLineItemChange(index, 'description', e.target.value)} /> : item.description}</TableCell>
                      <TableCell className="text-center">{isEditing ? <Input type="number" className="w-20 mx-auto" value={item.quantity} onChange={e => handleLineItemChange(index, 'quantity', parseFloat(e.target.value))} /> : item.quantity}</TableCell>
                      <TableCell className="text-right">{isEditing ? <Input type="number" step="0.01" className="w-24 ml-auto" value={item.unit_price} onChange={e => handleLineItemChange(index, 'unit_price', parseFloat(e.target.value))} /> : `$${(item.unit_price || 0).toFixed(2)}`}</TableCell>
                      <TableCell className="text-right font-medium">${(item.total || 0).toFixed(2)}</TableCell>
                      {isEditing && <TableCell><Button variant="ghost" size="icon" onClick={() => removeLineItem(index)}><Trash2 className="w-4 h-4 text-red-500" /></Button></TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {isEditing && <Button variant="outline" size="sm" onClick={addLineItem} className="mt-4"><Plus className="w-4 h-4 mr-2" /> Add Item</Button>}
            </section>

            <section className="flex justify-end">
              <div className="w-full md:w-1/2">
                <div className="flex justify-between py-2 border-b"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between py-2 border-b">
                  <span>Tax ({isEditing ? <Input type="number" step="0.01" className="w-16 inline-block" value={displayTaxRate} onChange={e => setInvoice({...invoice, tax_rate: parseFloat(e.target.value)})} /> : displayTaxRate}%)</span>
                  <span>${taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-4 font-bold text-lg border-b"><span>Total Amount</span><span>${totalAmount.toFixed(2)}</span></div>
                {amountPaid > 0 && (
                  <>
                    <div className="flex justify-between py-2 text-green-600"><span>Amount Paid</span><span>-${amountPaid.toFixed(2)}</span></div>
                    <div className="flex justify-between py-4 font-bold text-lg"><span>Amount Due</span><span className={amountDue > 0 ? 'text-red-600' : 'text-green-600'}>${amountDue.toFixed(2)}</span></div>
                  </>
                )}
              </div>
            </section>
            
            {invoice.payment_history && invoice.payment_history.length > 0 && (
              <section className="mt-8 pt-8 border-t no-print">
                <h3 className="font-semibold text-lg mb-4">Payment History</h3>
                <div className="space-y-2">
                  {invoice.payment_history.map((payment, index) => (
                    <div key={index} className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                      <div>
                        <p className="font-medium">${payment.amount.toFixed(2)} - {payment.payment_method}</p>
                        <p className="text-sm text-slate-600">{format(new Date(payment.date), "MMM d, yyyy")} by {payment.recorded_by}</p>
                        {payment.notes && <p className="text-xs text-slate-500 mt-1">{payment.notes}</p>}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => removePayment(index)}
                        className="hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <footer className="mt-12 pt-8 border-t">
              <h3 className="font-semibold mb-2">Notes</h3>
              {isEditing ? (
                <Textarea 
                  value={invoice.notes || ''} 
                  onChange={e => setInvoice({...invoice, notes: e.target.value})} 
                  rows={3}
                  placeholder="Additional notes..."
                />
              ) : (
                <p className="text-slate-600">{invoice.notes || "Thank you for your business!"}</p>
              )}

              {settings?.invoice_terms && (
                <div className="mt-6 pt-6 border-t border-slate-200">
                  <h3 className="font-semibold mb-2 text-sm">Payment Terms & Conditions</h3>
                  <p className="text-xs text-slate-600 whitespace-pre-line">{settings.invoice_terms}</p>
                </div>
              )}
            </footer>

            {isEditing && (
              <div className="flex justify-end mt-6 no-print">
                <Button onClick={handleUpdate} className="bg-blue-600 hover:bg-blue-700">
                  Save Changes
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>
                Amount due: ${amountDue.toFixed(2)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="payment_amount">Payment Amount ($)</Label>
                <Input
                  id="payment_amount"
                  type="number"
                  min="0"
                  step="0.01"
                  max={amountDue}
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
    </div>
  );
}
