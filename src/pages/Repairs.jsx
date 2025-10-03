
import React, { useState, useEffect } from "react";
import { RepairTicket, Customer, User, Invoice, InventoryItem, SettingsEntity } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

import RepairForm from "../components/repairs/RepairForm";
import RepairsList from "../components/repairs/RepairsList";
import RepairFilters from "../components/repairs/RepairFilters";

export default function Repairs() {
  const [tickets, setTickets] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);
  const [filters, setFilters] = useState({ status: "all", priority: "all" });
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [ticketsData, customersData, usersData] = await Promise.all([
      RepairTicket.list("-created_date"),
      Customer.list(),
      User.list()
    ]);
    setTickets(ticketsData);
    setCustomers(customersData);
    setUsers(usersData);
    setLoading(false);
  };

  const handleSubmit = async (data) => {
    try {
      console.log('Repair handleSubmit called with data:', data);
      const oldTicket = editingTicket;
      
      if (editingTicket) {
        console.log('Updating repair ticket:', editingTicket.id);
        await RepairTicket.update(editingTicket.id, data);
        
        // If parts were changed, update inventory
        if (data.parts_used && data.parts_used.length > 0) {
          const oldParts = oldTicket?.parts_used || [];
        
        // Restore old parts to inventory (if any were present before and are now gone or changed)
        // This is a simplified approach, a more robust solution would compare oldParts and new parts specifically
        // For simplicity, we assume parts_used in `data` completely replaces `oldTicket.parts_used`
        for (const oldPart of oldParts) {
          const inventoryItem = await InventoryItem.get(oldPart.inventory_item_id);
          if (inventoryItem) {
            await InventoryItem.update(oldPart.inventory_item_id, {
              quantity: inventoryItem.quantity + oldPart.quantity
            });
          }
        }
        
        // Deduct new parts from inventory
        for (const part of data.parts_used) {
          const inventoryItem = await InventoryItem.get(part.inventory_item_id);
          if (inventoryItem) {
            await InventoryItem.update(part.inventory_item_id, {
              quantity: inventoryItem.quantity - part.quantity
            });
          }
        }
      } else if (oldTicket?.parts_used && oldTicket.parts_used.length > 0) {
        // If parts were removed completely, restore them
        for (const oldPart of oldTicket.parts_used) {
          const inventoryItem = await InventoryItem.get(oldPart.inventory_item_id);
          if (inventoryItem) {
            await InventoryItem.update(oldPart.inventory_item_id, {
              quantity: inventoryItem.quantity + oldPart.quantity
            });
          }
        }
      }
      } else {
        console.log('Creating new repair ticket');
        const result = await RepairTicket.create(data);
        console.log('Repair ticket created successfully:', result);
        
        // Deduct parts from inventory for new ticket
        if (data.parts_used && data.parts_used.length > 0) {
          for (const part of data.parts_used) {
            const inventoryItem = await InventoryItem.get(part.inventory_item_id);
            if (inventoryItem) {
              await InventoryItem.update(part.inventory_item_id, {
                quantity: inventoryItem.quantity - part.quantity
              });
            }
          }
        }
      }
      
      setShowForm(false);
      setEditingTicket(null);
      await loadData();
    } catch (error) {
      console.error('Error saving repair ticket:', error);
      alert('Failed to save repair ticket: ' + error.message);
    }
  };

  const handleEdit = (ticket) => {
    setEditingTicket(ticket);
    setShowForm(true);
  };

  const handleDelete = async (ticketId) => {
    if (confirm("Are you sure you want to delete this repair ticket?")) {
      const ticketToDelete = tickets.find(t => t.id === ticketId);
      if (ticketToDelete && ticketToDelete.parts_used && ticketToDelete.parts_used.length > 0) {
        // Restore parts to inventory if ticket is deleted
        for (const part of ticketToDelete.parts_used) {
          const inventoryItem = await InventoryItem.get(part.inventory_item_id);
          if (inventoryItem) {
            await InventoryItem.update(part.inventory_item_id, {
              quantity: inventoryItem.quantity + part.quantity
            });
          }
        }
      }
      await RepairTicket.delete(ticketId);
      loadData();
    }
  };

  const generateInvoice = async (ticket) => {
    const allInvoices = await Invoice.list();
    const allSettings = await SettingsEntity.list();
    const settings = allSettings.length > 0 ? allSettings[0] : null;
    
    const dueDays = settings?.default_invoice_due_days || 30;
    
    const invoiceNumber = `INV-${new Date().getFullYear()}-${(allInvoices.length + 1).toString().padStart(4, '0')}`;
    const issueDate = format(new Date(), 'yyyy-MM-dd');
    const dueDate = format(new Date(new Date().setDate(new Date().getDate() + dueDays)), 'yyyy-MM-dd');

    const customer = customers.find(c => c.id === ticket.customer_id);

    // Build line items: labor + parts
    const lineItems = [];
    
    // Add labor if there is a cost
    if (ticket.labor_cost && ticket.labor_cost > 0) {
      lineItems.push({
        description: `Labor: Repair service for ${ticket.device_brand} ${ticket.device_model}`,
        quantity: 1,
        unit_price: ticket.labor_cost,
        total: ticket.labor_cost
      });
    }

    // Add each part used
    if (ticket.parts_used && ticket.parts_used.length > 0) {
      for (const part of ticket.parts_used) {
        lineItems.push({
          description: `Part: ${part.part_name}`,
          quantity: part.quantity,
          unit_price: part.cost_per_unit,
          total: part.total_cost
        });
      }
    }

    const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);

    const newInvoice = await Invoice.create({
      invoice_number: invoiceNumber,
      repair_ticket_id: ticket.id,
      customer_id: ticket.customer_id,
      customer_name: customer?.full_name || ticket.customer_name, 
      customer_address: customer?.address || '',
      issue_date: issueDate,
      due_date: dueDate,
      line_items: lineItems,
      subtotal: subtotal,
      tax_rate: settings?.default_tax_rate || 0, 
      tax_amount: 0, 
      total_amount: subtotal,
      amount_paid: 0, 
      payment_history: [], 
      status: "draft",
      notes: "" 
    });

    console.log("Created invoice:", newInvoice); 

    await RepairTicket.update(ticket.id, { invoice_id: newInvoice.id });
    loadData();
    navigate(createPageUrl(`InvoiceDetails?id=${newInvoice.id}`));
  };

  const filteredTickets = tickets.filter(ticket => {
    const statusMatch = filters.status === "all" || ticket.status === filters.status;
    const priorityMatch = filters.priority === "all" || ticket.priority === filters.priority;
    return statusMatch && priorityMatch;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Repair Tickets</h1>
          <p className="text-slate-600">Manage all repair requests</p>
        </div>
        <Button 
          onClick={() => {
            console.log('New Repair clicked, showForm:', showForm);
            setEditingTicket(null);
            setShowForm(!showForm);
            console.log('showForm after toggle:', !showForm);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5 mr-2" />
          New Repair
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            {console.log('Rendering RepairForm, showForm:', showForm)}
            <RepairForm
              ticket={editingTicket}
              customers={customers}
              users={users}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false);
                setEditingTicket(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <RepairFilters onFilterChange={setFilters} />

      <RepairsList 
        tickets={filteredTickets}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onGenerateInvoice={generateInvoice}
      />
    </div>
  );
}
