import React, { useState } from "react";
import { PurchaseOrder, InventoryItem } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { X, Package, CheckCircle, Printer } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function PurchaseOrderDetails({ po, onClose, onUpdate }) {
  const [receiving, setReceiving] = useState(false);
  const [receivingQuantities, setReceivingQuantities] = useState({});

  const handleReceiveItem = (itemIndex, quantity) => {
    setReceivingQuantities({
      ...receivingQuantities,
      [itemIndex]: quantity
    });
  };

  const handleReceiveAll = async () => {
    setReceiving(true);
    
    const updatedItems = po.items.map((item, index) => {
      const receiveQty = receivingQuantities[index] || 0;
      return {
        ...item,
        quantity_received: (item.quantity_received || 0) + receiveQty
      };
    });

    // Update inventory
    for (let i = 0; i < updatedItems.length; i++) {
      const receiveQty = receivingQuantities[i] || 0;
      if (receiveQty > 0) {
        const inventoryItem = await InventoryItem.get(updatedItems[i].inventory_item_id);
        if (inventoryItem) {
          await InventoryItem.update(inventoryItem.id, {
            quantity: inventoryItem.quantity + receiveQty
          });
        }
      }
    }

    // Check if all items fully received
    const allReceived = updatedItems.every(item => 
      item.quantity_received >= item.quantity_ordered
    );
    const partiallyReceived = updatedItems.some(item => 
      item.quantity_received > 0 && item.quantity_received < item.quantity_ordered
    );

    let newStatus = po.status;
    if (allReceived) {
      newStatus = "received";
    } else if (partiallyReceived || updatedItems.some(item => item.quantity_received > 0)) {
      newStatus = "partially_received";
    }

    await PurchaseOrder.update(po.id, {
      items: updatedItems,
      status: newStatus,
      actual_delivery: format(new Date(), 'yyyy-MM-dd')
    });

    setReceiving(false);
    setReceivingQuantities({});
    onUpdate();
    onClose();
  };

  const handlePrint = () => {
    window.print();
  };

  const statusColors = {
    draft: "bg-slate-100 text-slate-700",
    ordered: "bg-blue-100 text-blue-700",
    partially_received: "bg-amber-100 text-amber-700",
    received: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700"
  };

  const canReceive = po.status === "ordered" || po.status === "partially_received";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-auto"
      >
        <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{po.po_number}</h2>
            <p className="text-slate-600">{po.supplier_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-slate-500 mb-1">Status</p>
                <Badge className={`${statusColors[po.status]} text-sm`}>
                  {po.status.replace(/_/g, ' ')}
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-slate-500 mb-1">Order Date</p>
                <p className="font-semibold text-slate-900">
                  {format(new Date(po.order_date), 'MMM d, yyyy')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-slate-500 mb-1">Expected Delivery</p>
                <p className="font-semibold text-slate-900">
                  {po.expected_delivery ? format(new Date(po.expected_delivery), 'MMM d, yyyy') : 'Not set'}
                </p>
              </CardContent>
            </Card>
          </div>

          {po.supplier_contact && (
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-slate-500 mb-1">Supplier Contact</p>
                <p className="font-medium text-slate-900">{po.supplier_contact}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Package className="w-5 h-5" />
                Order Items
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {po.items.map((item, index) => {
                  const remainingQty = item.quantity_ordered - (item.quantity_received || 0);
                  return (
                    <div key={index} className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-slate-900">{item.part_name}</p>
                          <p className="text-sm text-slate-600">
                            ${item.cost_per_unit.toFixed(2)} per unit
                          </p>
                        </div>
                        <p className="font-bold text-slate-900">${item.total_cost.toFixed(2)}</p>
                      </div>

                      <div className="flex items-center gap-4 text-sm">
                        <div>
                          <span className="text-slate-500">Ordered: </span>
                          <span className="font-medium text-slate-900">{item.quantity_ordered}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Received: </span>
                          <span className="font-medium text-green-600">{item.quantity_received || 0}</span>
                        </div>
                        {remainingQty > 0 && (
                          <div>
                            <span className="text-slate-500">Remaining: </span>
                            <span className="font-medium text-amber-600">{remainingQty}</span>
                          </div>
                        )}
                      </div>

                      {canReceive && remainingQty > 0 && (
                        <div className="mt-3 flex items-center gap-2">
                          <Label className="text-sm">Receive:</Label>
                          <Input
                            type="number"
                            min="0"
                            max={remainingQty}
                            value={receivingQuantities[index] || 0}
                            onChange={(e) => handleReceiveItem(index, parseInt(e.target.value) || 0)}
                            className="w-24"
                          />
                          <span className="text-sm text-slate-500">units</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-50">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-700">Subtotal:</span>
                <span className="font-semibold text-slate-900">${(po.subtotal || 0).toFixed(2)}</span>
              </div>
              {po.shipping_cost > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-700">Shipping:</span>
                  <span className="font-semibold text-slate-900">${po.shipping_cost.toFixed(2)}</span>
                </div>
              )}
              {po.tax_amount > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-700">Tax:</span>
                  <span className="font-semibold text-slate-900">${po.tax_amount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t border-slate-300">
                <span className="font-bold text-slate-900">Total:</span>
                <span className="text-xl font-bold text-blue-600">${(po.total_amount || 0).toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {po.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-700 whitespace-pre-wrap">{po.notes}</p>
              </CardContent>
            </Card>
          )}

          {canReceive && Object.values(receivingQuantities).some(q => q > 0) && (
            <Button 
              onClick={handleReceiveAll}
              disabled={receiving}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              {receiving ? "Receiving..." : "Receive Items & Update Inventory"}
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}