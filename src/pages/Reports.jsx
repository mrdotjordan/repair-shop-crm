import React, { useState, useEffect } from "react";
import { RepairTicket, Invoice, InventoryItem, Customer, RepairLog } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  TrendingUp, DollarSign, Package, Users, FileText,
  Calendar, Download, Wrench
} from "lucide-react";
import { format, parseISO, isWithinInterval } from "date-fns";

export default function Reports() {
  const [tickets, setTickets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(format(new Date(new Date().setDate(1)), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedTechnician, setSelectedTechnician] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [ticketsData, invoicesData, inventoryData, customersData, logsData] = await Promise.all([
      RepairTicket.list("-created_date"),
      Invoice.list("-created_date"),
      InventoryItem.list(),
      Customer.list(),
      RepairLog.list("-created_date", 500)
    ]);
    setTickets(ticketsData);
    setInvoices(invoicesData);
    setInventory(inventoryData);
    setCustomers(customersData);
    setLogs(logsData);
    setLoading(false);
  };

  // Filter data by date range
  const filterByDateRange = (items, dateField) => {
    return items.filter(item => {
      const itemDate = parseISO(item[dateField]);
      return isWithinInterval(itemDate, {
        start: parseISO(startDate),
        end: parseISO(endDate)
      });
    });
  };

  // Revenue Report
  const filteredInvoices = filterByDateRange(invoices, 'issue_date');
  const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + (inv.amount_paid || 0), 0);
  const totalBilled = filteredInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  const outstandingBalance = totalBilled - totalRevenue;
  const paidInvoices = filteredInvoices.filter(inv => inv.status === 'paid').length;
  const partialInvoices = filteredInvoices.filter(inv => inv.status === 'partial').length;
  const unpaidInvoices = filteredInvoices.filter(inv => inv.status === 'sent' || inv.status === 'draft').length;

  // Repairs Report
  const filteredTickets = filterByDateRange(tickets, 'created_date');
  const technicianTickets = selectedTechnician === "all" 
    ? filteredTickets 
    : filteredTickets.filter(t => t.assigned_technician === selectedTechnician);
  
  const completedTickets = technicianTickets.filter(t => t.status === 'completed' || t.status === 'picked_up').length;
  const activeTickets = technicianTickets.filter(t => !['completed', 'picked_up'].includes(t.status)).length;
  const averageLaborCost = technicianTickets.length > 0
    ? technicianTickets.reduce((sum, t) => sum + (t.labor_cost || 0), 0) / technicianTickets.length
    : 0;

  // Technician Performance
  const technicians = [...new Set(tickets.map(t => t.assigned_technician).filter(Boolean))];
  const technicianStats = technicians.map(tech => {
    const techTickets = filteredTickets.filter(t => t.assigned_technician === tech);
    const techCompleted = techTickets.filter(t => t.status === 'completed' || t.status === 'picked_up').length;
    const techRevenue = filteredInvoices
      .filter(inv => tickets.find(t => t.id === inv.repair_ticket_id && t.assigned_technician === tech))
      .reduce((sum, inv) => sum + (inv.amount_paid || 0), 0);
    
    return {
      name: tech,
      totalTickets: techTickets.length,
      completed: techCompleted,
      active: techTickets.length - techCompleted,
      revenue: techRevenue
    };
  });

  // Parts Usage Report
  const partsUsed = {};
  filteredTickets.forEach(ticket => {
    (ticket.parts_used || []).forEach(part => {
      if (partsUsed[part.part_name]) {
        partsUsed[part.part_name].quantity += part.quantity;
        partsUsed[part.part_name].revenue += part.total_cost;
      } else {
        partsUsed[part.part_name] = {
          quantity: part.quantity,
          revenue: part.total_cost
        };
      }
    });
  });

  const partsReport = Object.entries(partsUsed)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue);

  // Low Stock Report
  const lowStockItems = inventory.filter(item => item.min_quantity && item.quantity <= item.min_quantity);

  // Customer Report
  const customerStats = customers.map(customer => {
    const customerTickets = tickets.filter(t => t.customer_id === customer.id);
    const customerInvoices = invoices.filter(inv => inv.customer_id === customer.id);
    const totalSpent = customerInvoices.reduce((sum, inv) => sum + (inv.amount_paid || 0), 0);
    
    return {
      ...customer,
      totalRepairs: customerTickets.length,
      totalSpent
    };
  }).sort((a, b) => b.totalSpent - a.totalSpent);

  const exportToCSV = (data, filename) => {
    const headers = Object.keys(data[0] || {});
    const csv = [
      headers.join(','),
      ...data.map(row => headers.map(h => row[h]).join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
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
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Reports & Analytics</h1>
        <p className="text-slate-600">Business insights and performance metrics</p>
      </div>

      <Card className="mb-6 border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="start_date">Start Date</Label>
              <Input
                id="start_date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="end_date">End Date</Label>
              <Input
                id="end_date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="technician">Technician</Label>
              <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Technicians</SelectItem>
                  {technicians.map(tech => (
                    <SelectItem key={tech} value={tech}>{tech}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="revenue" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="repairs">Repairs</TabsTrigger>
          <TabsTrigger value="technicians">Technicians</TabsTrigger>
          <TabsTrigger value="parts">Parts</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue" className="space-y-6">
          <div className="grid md:grid-cols-4 gap-6">
            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Total Revenue</p>
                    <p className="text-3xl font-bold text-green-600">${totalRevenue.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Total Billed</p>
                    <p className="text-3xl font-bold text-slate-900">${totalBilled.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Outstanding</p>
                    <p className="text-3xl font-bold text-amber-600">${outstandingBalance.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Invoices</p>
                    <p className="text-3xl font-bold text-slate-900">{filteredInvoices.length}</p>
                    <p className="text-xs text-slate-500 mt-1">{paidInvoices} paid, {partialInvoices} partial</p>
                  </div>
                  <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-slate-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-none shadow-sm">
            <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle>Invoice Details</CardTitle>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(
                  filteredInvoices.map(inv => ({
                    invoice_number: inv.invoice_number,
                    customer: inv.customer_name,
                    date: inv.issue_date,
                    total: inv.total_amount,
                    paid: inv.amount_paid,
                    status: inv.status
                  })),
                  'invoices'
                )}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map(invoice => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                      <TableCell>{invoice.customer_name}</TableCell>
                      <TableCell>{format(parseISO(invoice.issue_date), 'MMM d, yyyy')}</TableCell>
                      <TableCell>${(invoice.total_amount || 0).toFixed(2)}</TableCell>
                      <TableCell className="text-green-600">${(invoice.amount_paid || 0).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge className={
                          invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
                          invoice.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                          'bg-slate-100 text-slate-700'
                        }>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="repairs" className="space-y-6">
          <div className="grid md:grid-cols-4 gap-6">
            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Total Repairs</p>
                    <p className="text-3xl font-bold text-slate-900">{technicianTickets.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                    <Wrench className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Completed</p>
                    <p className="text-3xl font-bold text-green-600">{completedTickets}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Active</p>
                    <p className="text-3xl font-bold text-cyan-600">{activeTickets}</p>
                  </div>
                  <div className="w-12 h-12 bg-cyan-50 rounded-xl flex items-center justify-center">
                    <Wrench className="w-6 h-6 text-cyan-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Avg Labor</p>
                    <p className="text-3xl font-bold text-slate-900">${averageLaborCost.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-slate-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-none shadow-sm">
            <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle>Repair Details</CardTitle>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(
                  technicianTickets.map(ticket => ({
                    customer: ticket.customer_name,
                    device: `${ticket.device_brand} ${ticket.device_model}`,
                    status: ticket.status,
                    technician: ticket.assigned_technician,
                    labor_cost: ticket.labor_cost,
                    created: ticket.created_date
                  })),
                  'repairs'
                )}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Device</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Technician</TableHead>
                    <TableHead>Labor Cost</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {technicianTickets.slice(0, 50).map(ticket => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">{ticket.customer_name}</TableCell>
                      <TableCell>{ticket.device_brand} {ticket.device_model}</TableCell>
                      <TableCell>
                        <Badge className="bg-slate-100 text-slate-700">
                          {ticket.status.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>{ticket.assigned_technician || 'Unassigned'}</TableCell>
                      <TableCell>${(ticket.labor_cost || 0).toFixed(2)}</TableCell>
                      <TableCell>{format(parseISO(ticket.created_date), 'MMM d, yyyy')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="technicians" className="space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle>Technician Performance</CardTitle>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(technicianStats, 'technician_performance')}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Technician</TableHead>
                    <TableHead>Total Tickets</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Revenue Generated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {technicianStats.map(tech => (
                    <TableRow key={tech.name}>
                      <TableCell className="font-medium">{tech.name}</TableCell>
                      <TableCell>{tech.totalTickets}</TableCell>
                      <TableCell className="text-green-600">{tech.completed}</TableCell>
                      <TableCell className="text-cyan-600">{tech.active}</TableCell>
                      <TableCell className="text-green-600 font-bold">${tech.revenue.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="parts" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-none shadow-sm">
              <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
                <CardTitle>Most Used Parts</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(partsReport, 'parts_usage')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Part Name</TableHead>
                      <TableHead>Quantity Used</TableHead>
                      <TableHead>Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {partsReport.slice(0, 10).map((part, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{part.name}</TableCell>
                        <TableCell>{part.quantity}</TableCell>
                        <TableCell className="text-green-600">${part.revenue.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    {partsReport.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-slate-500 py-8">
                          No parts used in this period
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
                <CardTitle>Low Stock Alert ({lowStockItems.length})</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => exportToCSV(
                    lowStockItems.map(item => ({
                      part_name: item.part_name,
                      quantity: item.quantity,
                      min_quantity: item.min_quantity,
                      location: item.location
                    })),
                    'low_stock'
                  )}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Part Name</TableHead>
                      <TableHead>Current</TableHead>
                      <TableHead>Min Level</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lowStockItems.map(item => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.part_name}</TableCell>
                        <TableCell className="text-amber-600 font-bold">{item.quantity}</TableCell>
                        <TableCell>{item.min_quantity}</TableCell>
                      </TableRow>
                    ))}
                    {lowStockItems.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-slate-500 py-8">
                          All stock levels are good
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="customers" className="space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle>Top Customers</CardTitle>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(
                  customerStats.map(c => ({
                    name: c.full_name,
                    phone: c.phone,
                    repairs: c.totalRepairs,
                    spent: c.totalSpent
                  })),
                  'customers'
                )}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Total Repairs</TableHead>
                    <TableHead>Total Spent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customerStats.slice(0, 20).map(customer => (
                    <TableRow key={customer.id}>
                      <TableCell className="font-medium">{customer.full_name}</TableCell>
                      <TableCell>{customer.phone}</TableCell>
                      <TableCell>{customer.totalRepairs}</TableCell>
                      <TableCell className="text-green-600 font-bold">${customer.totalSpent.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {customerStats.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                        No customer data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}