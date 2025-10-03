
import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Package } from "lucide-react";
import { format } from "date-fns";
import { User } from "@/api/entities";

export default function PurchaseOrderForm({ po, inventory, onSubmit, onCancel }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [formData, setFormData] = useState(po || {
    po_number: `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
    supplier_name: "",
    supplier_contact: "",
    order_date: format(new Date(), 'yyyy-MM-dd'),
    expected_delivery: "",
    status: "draft",
    items: [],
    subtotal: 0,
    shipping_cost: 0,
    tax_amount: 0,
    total_amount: 0,
    notes: "",
    created_by: ""
  });

  const [selectedItemId, setSelectedItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [costPerUnit, setCostPerUnit] = useState(0);

  const loadUser = useCallback(async () => {
    const user = await User.me();
    setCurrentUser(user);
    if (!po) { // `po` is used here, so it must be a dependency
      setFormData(prev => ({ ...prev, created_by: user.email }));
    }
  }, [po]); // `po` is a dependency here

  useEffect(() => {
    loadUser();
  }, [loadUser]); // `loadUser` is now a dependency

  const addItem = () => {
    if (!selectedItemId) return;

    const inventoryItem = inventory.find(i => i.id === selectedItemId);
    if (!inventoryItem) return;

    const existingItemIndex = formData.items.findIndex(i => i.inventory_item_id === selectedItemId);

    if (existingItemIndex >= 0) {
      const updatedItems = [...formData.items];
      updatedItems[existingItemIndex].quantity_ordered += quantity;
      updatedItems[existingItemIndex].total_cost = 
        updatedItems[existingItemIndex].quantity_ordered * updatedItems[existingItemIndex].cost_per_unit;
      updateItems(updatedItems);
    } else {
      const newItem = {
        inventory_item_id: inventoryItem.id,
        part_name: inventoryItem.part_name,
        quantity_ordered: quantity,
        quantity_received: 0,
        cost_per_unit: costPerUnit || inventoryItem.cost_per_unit || 0,
        total_cost: quantity * (costPerUnit || inventoryItem.cost_per_unit || 0)
      };
      updateItems([...formData.items, newItem]);
    }

    setSelectedItemId("");
    setQuantity(1);
    setCostPerUnit(0);
  };

  const removeItem = (index) => {
    const updatedItems = formData.items.filter((_, i) => i !== index);
    updateItems(updatedItems);
  };

  const updateItems = (items) => {
    const subtotal = items.reduce((sum, item) => sum + item.total_cost, 0);
    const total = subtotal + (formData.shipping_cost || 0) + (formData.tax_amount || 0);
    
    setFormData(prev => ({
      ...prev,
      items,
      subtotal,
      total_amount: total
    }));
  };

  const handleShippingTaxChange = (field, value) => {
    const numValue = parseFloat(value) || 0;
    const newFormData = { ...formData, [field]: numValue };
    const total = (newFormData.subtotal || 0) + (newFormData.shipping_cost || 0) + (newFormData.tax_amount || 0);
    setFormData({ ...newFormData, total_amount: total });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      alert("Please add at least one item to the purchase order");
      return;
    }
    onSubmit(formData);
  };

  return (
    <Card className="mb-8 border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold">
          {po ? "Edit Purchase Order" : "New Purchase Order"}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="po_number">PO Number</Label>
              <Input
                id="po_number"
                value={formData.po_number}
                onChange={(e) => setFormData({...formData, po_number: e.target.value})}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier_name">Supplier Name *</Label>
              <Input
                id="supplier_name"
                value={formData.supplier_name}
                onChange={(e) => setFormData({...formData, supplier_name: e.target.value})}
                placeholder="e.g. TechParts Inc."
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier_contact">Supplier Contact</Label>
              <Input
                id="supplier_contact"
                value={formData.supplier_contact}
                onChange={(e) => setFormData({...formData, supplier_contact: e.target.value})}
                placeholder="Phone or email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="order_date">Order Date *</Label>
              <Input
                id="order_date"
                type="date"
                value={formData.order_date}
                onChange={(e) => setFormData({...formData, order_date: e.target.value})}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expected_delivery">Expected Delivery</Label>
              <Input
                id="expected_delivery"
                type="date"
                value={formData.expected_delivery}
                onChange={(e) => setFormData({...formData, expected_delivery: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({...formData, status: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="ordered">Ordered</SelectItem>
                  <SelectItem value="partially_received">Partially Received</SelectItem>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card className="border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Package className="w-5 h-5" />
                Order Items
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <Label>Select Part</Label>
                  <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a part..." />
                    </SelectTrigger>
                    <SelectContent>
                      {inventory.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.part_name} (Stock: {item.quantity})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  />
                </div>

                <div>
                  <Label>Cost/Unit ($)</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={costPerUnit}
                      onChange={(e) => setCostPerUnit(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                    />
                    <Button type="button" onClick={addItem} disabled={!selectedItemId}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {formData.items.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between py-2 border-b border-slate-200 text-sm font-semibold text-slate-700">
                    <span className="flex-1">Part Name</span>
                    <span className="w-24 text-center">Qty</span>
                    <span className="w-24 text-right">Cost/Unit</span>
                    <span className="w-24 text-right">Total</span>
                    <span className="w-10"></span>
                  </div>

                  {formData.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between py-2 bg-slate-50 rounded px-3">
                      <span className="flex-1 font-medium text-slate-900">{item.part_name}</span>
                      <span className="w-24 text-center">
                        <Badge variant="outline">{item.quantity_ordered}</Badge>
                      </span>
                      <span className="w-24 text-right text-slate-700">${item.cost_per_unit.toFixed(2)}</span>
                      <span className="w-24 text-right font-semibold text-slate-900">${item.total_cost.toFixed(2)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(index)}
                        className="w-10 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}

                  <div className="pt-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-slate-700">Subtotal:</span>
                      <span className="font-semibold text-slate-900">${(formData.subtotal || 0).toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between items-center gap-4">
                      <Label className="text-sm font-medium text-slate-700">Shipping:</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.shipping_cost}
                        onChange={(e) => handleShippingTaxChange('shipping_cost', e.target.value)}
                        className="w-32"
                        placeholder="0.00"
                      />
                    </div>

                    <div className="flex justify-between items-center gap-4">
                      <Label className="text-sm font-medium text-slate-700">Tax:</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.tax_amount}
                        onChange={(e) => handleShippingTaxChange('tax_amount', e.target.value)}
                        className="w-32"
                        placeholder="0.00"
                      />
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-300">
                      <span className="font-bold text-slate-900">Total:</span>
                      <span className="text-xl font-bold text-blue-600">${(formData.total_amount || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>No items added yet</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              placeholder="Additional notes about this order..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              {po ? "Update" : "Create"} Purchase Order
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
