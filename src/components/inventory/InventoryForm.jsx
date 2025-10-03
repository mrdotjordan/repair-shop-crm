
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function InventoryForm({ item, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(item || {
    part_name: "",
    part_number: "",
    category: "other",
    quantity: 0,
    min_quantity: 0,
    location: "",
    supplier: "",
    cost_per_unit: 0,
    sale_price: 0, // Added sale_price
    notes: ""
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('InventoryForm handleSubmit called with formData:', formData);
    onSubmit(formData);
  };

  return (
    <Card className="mb-8 border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold">
          {item ? "Edit Inventory Item" : "New Inventory Item"}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="part_name">Part Name *</Label>
              <Input
                id="part_name"
                value={formData.part_name}
                onChange={(e) => setFormData({...formData, part_name: e.target.value})}
                placeholder="e.g. iPhone 12 Screen"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="part_number">Part Number</Label>
              <Input
                id="part_number"
                value={formData.part_number}
                onChange={(e) => setFormData({...formData, part_number: e.target.value})}
                placeholder="e.g. AAPL-IP12-SCR-001"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({...formData, category: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="screen">Screen</SelectItem>
                  <SelectItem value="battery">Battery</SelectItem>
                  <SelectItem value="charger">Charger</SelectItem>
                  <SelectItem value="cable">Cable</SelectItem>
                  <SelectItem value="motherboard">Motherboard</SelectItem>
                  <SelectItem value="hard_drive">Hard Drive</SelectItem>
                  <SelectItem value="ram">RAM</SelectItem>
                  <SelectItem value="fan">Fan</SelectItem>
                  <SelectItem value="tool">Tool</SelectItem>
                  <SelectItem value="cleaning_supply">Cleaning Supply</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: parseFloat(e.target.value)})}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="min_quantity">Minimum Quantity</Label>
              <Input
                id="min_quantity"
                type="number"
                min="0"
                value={formData.min_quantity}
                onChange={(e) => setFormData({...formData, min_quantity: parseFloat(e.target.value)})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Storage Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                placeholder="e.g. Shelf A3, Drawer 2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                value={formData.supplier}
                onChange={(e) => setFormData({...formData, supplier: e.target.value})}
                placeholder="e.g. TechParts Inc."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cost_per_unit">Cost Per Unit ($)</Label>
              <Input
                id="cost_per_unit"
                type="number"
                min="0"
                step="0.01"
                value={formData.cost_per_unit}
                onChange={(e) => setFormData({...formData, cost_per_unit: parseFloat(e.target.value)})}
                placeholder="What you pay"
              />
            </div>

            {/* New: Sale Price Input */}
            <div className="space-y-2">
              <Label htmlFor="sale_price">Sale Price ($)</Label>
              <Input
                id="sale_price"
                type="number"
                min="0"
                step="0.01"
                value={formData.sale_price}
                onChange={(e) => setFormData({...formData, sale_price: parseFloat(e.target.value)})}
                placeholder="What you charge"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              placeholder="Additional information about the part..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              {item ? "Update" : "Add"} Item
            </Button>
            <Button type="button" onClick={() => console.log('Current inventory formData:', formData)} className="bg-gray-600 hover:bg-gray-700 ml-2">
              Debug Form Data
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
