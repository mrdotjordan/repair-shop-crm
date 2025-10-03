import React, { useState, useEffect } from "react";
import { PurchaseOrder, InventoryItem } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Eye, Package, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

import PurchaseOrderForm from "../components/purchaseorders/PurchaseOrderForm";
import PurchaseOrderDetails from "../components/purchaseorders/PurchaseOrderDetails";

export default function PurchaseOrders() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPO, setEditingPO] = useState(null);
  const [viewingPO, setViewingPO] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [posData, inventoryData] = await Promise.all([
      PurchaseOrder.list("-created_date"),
      InventoryItem.list()
    ]);
    setPurchaseOrders(posData);
    setInventory(inventoryData);
    setLoading(false);
  };

  const handleSubmit = async (data) => {
    if (editingPO) {
      await PurchaseOrder.update(editingPO.id, data);
    } else {
      await PurchaseOrder.create(data);
    }
    setShowForm(false);
    setEditingPO(null);
    loadData();
  };

  const handleEdit = (po) => {
    setEditingPO(po);
    setShowForm(true);
  };

  const handleView = (po) => {
    setViewingPO(po);
  };

  const filteredPOs = purchaseOrders.filter(po =>
    po.po_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    po.supplier_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusColors = {
    draft: "bg-slate-100 text-slate-700",
    ordered: "bg-blue-100 text-blue-700",
    partially_received: "bg-amber-100 text-amber-700",
    received: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700"
  };

  const lowStockItems = inventory.filter(item => 
    item.min_quantity && item.quantity <= item.min_quantity
  );

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Purchase Orders</h1>
          <p className="text-slate-600">Manage inventory orders from suppliers</p>
        </div>
        <Button 
          onClick={() => {
            setEditingPO(null);
            setShowForm(!showForm);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5 mr-2" />
          New Purchase Order
        </Button>
      </div>

      {lowStockItems.length > 0 && (
        <Card className="mb-6 border-2 border-amber-300 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0" />
              <div>
                <p className="font-semibold text-amber-900">Low Stock Alert</p>
                <p className="text-sm text-amber-800">
                  {lowStockItems.length} item{lowStockItems.length !== 1 ? 's' : ''} need reordering: {lowStockItems.slice(0, 3).map(i => i.part_name).join(', ')}
                  {lowStockItems.length > 3 && ` and ${lowStockItems.length - 3} more`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <PurchaseOrderForm
              po={editingPO}
              inventory={inventory}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false);
                setEditingPO(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingPO && (
          <PurchaseOrderDetails
            po={viewingPO}
            onClose={() => setViewingPO(null)}
            onUpdate={loadData}
          />
        )}
      </AnimatePresence>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search by PO number or supplier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <Card className="border-none shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Order Date</TableHead>
                  <TableHead>Expected Delivery</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPOs.map((po) => (
                  <TableRow key={po.id} className="hover:bg-slate-50">
                    <TableCell className="font-medium">{po.po_number}</TableCell>
                    <TableCell>{po.supplier_name}</TableCell>
                    <TableCell>{format(new Date(po.order_date), 'MMM d, yyyy')}</TableCell>
                    <TableCell>
                      {po.expected_delivery ? format(new Date(po.expected_delivery), 'MMM d, yyyy') : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Package className="w-4 h-4 text-slate-400" />
                        {po.items?.length || 0} items
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">${(po.total_amount || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[po.status]}>
                        {po.status.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleView(po)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredPOs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                      No purchase orders found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}