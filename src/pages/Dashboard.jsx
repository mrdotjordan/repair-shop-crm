
import React, { useState, useEffect } from "react";
import { RepairTicket, InventoryItem, Customer, Invoice, User } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Wrench, Users, Package, AlertTriangle,
  Clock, CheckCircle2, TrendingUp, DollarSign, RefreshCw, Plus
} from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const location = useLocation();
  const [tickets, setTickets] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  // Refresh data when navigating to dashboard
  useEffect(() => {
    if (location.pathname === '/' || location.pathname === '/Dashboard') {
      loadData();
    }
  }, [location.pathname]);

  const loadData = async () => {
    setLoading(true);
    const [ticketsData, inventoryData, customersData, invoicesData, usersData] = await Promise.all([
      RepairTicket.list("-created_date", 50),
      InventoryItem.list(),
      Customer.list(),
      Invoice.list(),
      User.list()
    ]);
    setTickets(ticketsData);
    setInventory(inventoryData);
    setCustomers(customersData);
    setInvoices(invoicesData);
    setUsers(usersData);
    setLoading(false);
  };

  const activeTickets = tickets.filter(t => !["completed", "picked_up"].includes(t.status));
  const urgentTickets = tickets.filter(t => t.priority === "urgent" && !["completed", "picked_up"].includes(t.status));
  const lowStockItems = inventory.filter(item => item.min_quantity && item.quantity <= item.min_quantity);
  const unpaidInvoices = invoices.filter(inv => inv.status !== "paid" && inv.status !== "void");
  const recentTickets = tickets.slice(0, 5); // Most recent 5 tickets regardless of status

  // Helper function to get technician name from ID
  const getTechnicianName = (technicianId) => {
    if (!technicianId) return 'Unassigned';
    const technician = users.find(user => user.id === technicianId);
    return technician ? technician.full_name || technician.email || technicianId : technicianId;
  };

  const statusColors = {
    intake: "bg-slate-100 text-slate-700",
    diagnosed: "bg-blue-100 text-blue-700",
    waiting_parts: "bg-amber-100 text-amber-700",
    in_progress: "bg-cyan-100 text-cyan-700",
    testing: "bg-purple-100 text-purple-700",
    completed: "bg-green-100 text-green-700",
    picked_up: "bg-slate-100 text-slate-500"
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
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Shop Overview</h1>
          <p className="text-slate-600">Monitor repairs, inventory, and operations</p>
        </div>
        <div className="flex gap-3">
          <Link to={createPageUrl("Intake")}>
            <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
              <Plus className="w-4 h-4" />
              Quick Intake
            </button>
          </Link>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Active Repairs</p>
                <p className="text-3xl font-bold text-slate-900">{activeTickets.length}</p>
                <p className="text-xs text-slate-500 mt-2">In progress</p>
              </div>
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                <Wrench className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Unpaid Invoices</p>
                <p className="text-3xl font-bold text-amber-600">{unpaidInvoices.length}</p>
                <p className="text-xs text-slate-500 mt-2">Need payment</p>
              </div>
              <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Customers</p>
                <p className="text-3xl font-bold text-slate-900">{customers.length}</p>
                <p className="text-xs text-slate-500 mt-2">Registered</p>
              </div>
              <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Low Stock Alerts</p>
                <p className="text-3xl font-bold text-red-600">{lowStockItems.length}</p>
                <p className="text-xs text-slate-500 mt-2">Items need reorder</p>
              </div>
              <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
                <Package className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900">Recent Repairs</span>
              <Link to={createPageUrl("Repairs")}>
                <Badge variant="outline" className="cursor-pointer hover:bg-slate-50">
                  View All
                </Badge>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              {recentTickets.map((ticket) => (
                <div key={ticket.id} className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold text-slate-900">{ticket.customer_name}</p>
                        <p className="text-sm text-slate-600">{ticket.device_brand} {ticket.device_model}</p>
                      </div>
                      <Badge className={statusColors[ticket.status]}>
                        {ticket.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-2">{ticket.issue_description}</p>
                    {ticket.assigned_technician && (
                      <p className="text-xs text-slate-500 mt-2">Assigned to: {getTechnicianName(ticket.assigned_technician)}</p>
                    )}
                  </div>
                </div>
              ))}
              {recentTickets.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>No recent repairs</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900">Inventory Alerts</span>
              <Link to={createPageUrl("Inventory")}>
                <Badge variant="outline" className="cursor-pointer hover:bg-slate-50">
                  View All
                </Badge>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              {lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center justify-between p-4 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="font-semibold text-slate-900">{item.part_name}</p>
                      <p className="text-sm text-slate-600">{item.part_number}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-amber-600">{item.quantity} left</p>
                    <p className="text-xs text-slate-500">Min: {item.min_quantity}</p>
                  </div>
                </div>
              ))}
              {lowStockItems.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>Inventory levels good</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
