import React, { useState, useEffect } from "react";
import { RepairTicket, Customer, User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Clock, 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp,
  RefreshCw,
  Plus,
  Search,
  Filter,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Wrench
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

import IntakeForm from "@/components/intake/IntakeForm";
import CustomerForm from "@/components/customers/CustomerForm";

export default function Intake() {
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showIntakeForm, setShowIntakeForm] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [customersData, usersData, ticketsData] = await Promise.all([
        Customer.list("-created_date"),
        User.list(),
        RepairTicket.list("-created_date", 20)
      ]);
      setCustomers(customersData);
      setUsers(usersData);
      setRecentTickets(ticketsData);
    } catch (error) {
      console.error('Error loading intake data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleIntakeSubmit = async (ticketData) => {
    try {
      console.log('Creating ticket from intake:', ticketData);
      const result = await RepairTicket.create(ticketData);
      console.log('Ticket created successfully:', result);
      
      // Close form and refresh data
      setShowIntakeForm(false);
      await loadData();
      
    } catch (error) {
      console.error('Error creating ticket:', error);
      alert('Failed to create ticket: ' + error.message);
    }
  };

  const handleNewCustomer = () => {
    setShowCustomerForm(true);
  };

  const handleCustomerSubmit = async (customerData) => {
    try {
      const result = await Customer.create(customerData);
      console.log('Customer created successfully:', result);
      
      // Refresh customers and close form
      await loadData();
      setShowCustomerForm(false);
      
      // Auto-populate customer in intake form if it's open
      if (showIntakeForm) {
        // This would require passing the new customer to the intake form
        // For now, just refresh the data
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      alert('Failed to create customer: ' + error.message);
    }
  };

  const filteredTickets = recentTickets.filter(ticket => {
    const matchesSearch = ticket.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.device_brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.device_model.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === "all" || ticket.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const statusColors = {
    intake: "bg-slate-100 text-slate-700",
    diagnosed: "bg-blue-100 text-blue-700",
    waiting_parts: "bg-amber-100 text-amber-700",
    in_progress: "bg-cyan-100 text-cyan-700",
    testing: "bg-purple-100 text-purple-700",
    completed: "bg-green-100 text-green-700",
    picked_up: "bg-slate-100 text-slate-500"
  };

  const priorityColors = {
    low: "bg-green-100 text-green-700",
    normal: "bg-blue-100 text-blue-700",
    high: "bg-amber-100 text-amber-700",
    urgent: "bg-red-100 text-red-700"
  };

  const getTechnicianName = (technicianId) => {
    if (!technicianId) return 'Unassigned';
    const technician = users.find(user => user.id === technicianId);
    return technician ? technician.full_name || technician.email || technicianId : technicianId;
  };

  const intakeStats = {
    today: recentTickets.filter(t => {
      const today = new Date().toDateString();
      return new Date(t.created_date).toDateString() === today;
    }).length,
    thisWeek: recentTickets.filter(t => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(t.created_date) >= weekAgo;
    }).length,
    urgent: recentTickets.filter(t => t.priority === "urgent" && !["completed", "picked_up"].includes(t.status)).length,
    unassigned: recentTickets.filter(t => !t.assigned_technician && !["completed", "picked_up"].includes(t.status)).length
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
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-2">
            <Clock className="w-8 h-8 text-blue-600" />
            Intake Workflow
          </h1>
          <p className="text-slate-600">Quickly process new repair requests</p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={loadData}
            disabled={loading}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            onClick={() => setShowIntakeForm(true)}
            className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Intake
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="border-none shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Today's Intakes</p>
                <p className="text-2xl font-bold text-slate-900">{intakeStats.today}</p>
              </div>
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">This Week</p>
                <p className="text-2xl font-bold text-slate-900">{intakeStats.thisWeek}</p>
              </div>
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Urgent</p>
                <p className="text-2xl font-bold text-red-600">{intakeStats.urgent}</p>
              </div>
              <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Unassigned</p>
                <p className="text-2xl font-bold text-amber-600">{intakeStats.unassigned}</p>
              </div>
              <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Forms */}
      <AnimatePresence>
        {showIntakeForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <IntakeForm
              customers={customers}
              users={users}
              onSubmit={handleIntakeSubmit}
              onCancel={() => setShowIntakeForm(false)}
              onNewCustomer={handleNewCustomer}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCustomerForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <CustomerForm
              onSubmit={handleCustomerSubmit}
              onCancel={() => setShowCustomerForm(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent Tickets */}
      <Card className="border-none shadow-sm">
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <CardTitle className="text-lg font-bold text-slate-900">
              Recent Tickets
            </CardTitle>
            
            <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="intake">Intake</option>
                <option value="diagnosed">Diagnosed</option>
                <option value="waiting_parts">Waiting Parts</option>
                <option value="in_progress">In Progress</option>
                <option value="testing">Testing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-6">
          <div className="space-y-4">
            {filteredTickets.map((ticket) => (
              <motion.div
                key={ticket.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                  {ticket.customer_name[0].toUpperCase()}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-slate-900">{ticket.customer_name}</h3>
                      <p className="text-sm text-slate-600">{ticket.device_brand} {ticket.device_model}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <Badge className={statusColors[ticket.status]}>
                        {ticket.status.replace(/_/g, ' ')}
                      </Badge>
                      <Badge className={priorityColors[ticket.priority]}>
                        {ticket.priority}
                      </Badge>
                    </div>
                  </div>
                  
                  <p className="text-sm text-slate-600 line-clamp-2 mb-2">
                    {ticket.issue_description}
                  </p>
                  
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(ticket.created_date), 'MMM d, yyyy')}
                    </span>
                    {ticket.assigned_technician && (
                      <span className="flex items-center gap-1">
                        <Wrench className="w-3 h-3" />
                        {getTechnicianName(ticket.assigned_technician)}
                      </span>
                    )}
                    {ticket.customer_phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {ticket.customer_phone}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            
            {filteredTickets.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No tickets found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

