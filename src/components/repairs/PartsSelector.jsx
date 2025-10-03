import React, { useState, useEffect } from "react";
import { InventoryItem } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Package, Plus, Trash2, AlertCircle, Search } from "lucide-react";

export default function PartsSelector({ partsUsed = [], onPartsChange, isUpdating }) {
  const [inventory, setInventory] = useState([]);
  const [selectedPartId, setSelectedPartId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      console.log('Loading inventory for parts selector...');
      const items = await InventoryItem.list();
      console.log('Inventory loaded:', items);
      setInventory(items);
    } catch (error) {
      console.error('Error loading inventory:', error);
      setInventory([]); // Set empty array on error
    }
  };

  const addPart = () => {
    if (!selectedPartId) return;
    
    const inventoryItem = inventory.find(i => i.id === selectedPartId);
    if (!inventoryItem) return;

    if (inventoryItem.quantity < quantity) {
      alert(`Not enough stock! Only ${inventoryItem.quantity} units available.`);
      return;
    }

    const existingPartIndex = partsUsed.findIndex(p => p.inventory_item_id === selectedPartId);
    
    const priceToUse = inventoryItem.sale_price || inventoryItem.cost_per_unit || 0;
    
    if (existingPartIndex >= 0) {
      const updatedParts = [...partsUsed];
      updatedParts[existingPartIndex].quantity += quantity;
      updatedParts[existingPartIndex].total_cost = 
        updatedParts[existingPartIndex].quantity * updatedParts[existingPartIndex].cost_per_unit;
      onPartsChange(updatedParts);
    } else {
      const newPart = {
        inventory_item_id: inventoryItem.id,
        part_name: inventoryItem.part_name,
        quantity: quantity,
        cost_per_unit: priceToUse,
        total_cost: quantity * priceToUse
      };
      onPartsChange([...partsUsed, newPart]);
    }

    setSelectedPartId("");
    setQuantity(1);
    setSearchTerm("");
  };

  const removePart = (index) => {
    const updatedParts = partsUsed.filter((_, i) => i !== index);
    onPartsChange(updatedParts);
  };

  const totalPartsCost = partsUsed.reduce((sum, part) => sum + part.total_cost, 0);

  // Filter inventory based on search term
  const filteredInventory = inventory.filter(item =>
    item.part_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.part_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Package className="w-5 h-5" />
          Parts Used
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-900">
            Select parts from your inventory. Stock will be automatically reduced when you save the ticket.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-2 block">
              Search & Select Part
            </label>
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by part name, number, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedPartId} onValueChange={setSelectedPartId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a part..." />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {filteredInventory.length > 0 ? (
                  filteredInventory.map((item) => {
                    const displayPrice = item.sale_price || item.cost_per_unit || 0;
                    return (
                      <SelectItem key={item.id} value={item.id}>
                        <div className="flex items-center justify-between w-full">
                          <span className="font-medium">{item.part_name}</span>
                          <span className="text-xs text-slate-500 ml-4">
                            ({item.quantity} in stock) - ${displayPrice.toFixed(2)}
                          </span>
                        </div>
                      </SelectItem>
                    );
                  })
                ) : (
                  <SelectItem value="no-results" disabled>
                    No parts found
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700 mb-2 block">
                Quantity
              </label>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              />
            </div>
            <div className="flex items-end">
              <Button 
                onClick={addPart} 
                disabled={!selectedPartId || isUpdating}
                className="bg-blue-600 hover:bg-blue-700 h-10"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Part
              </Button>
            </div>
          </div>
        </div>

        {partsUsed.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-slate-200">
              <span className="text-sm font-semibold text-slate-700">Part Name</span>
              <div className="flex gap-12">
                <span className="text-sm font-semibold text-slate-700 w-16 text-center">Qty</span>
                <span className="text-sm font-semibold text-slate-700 w-20 text-right">Total</span>
                <span className="w-10"></span>
              </div>
            </div>

            {partsUsed.map((part, index) => (
              <div key={index} className="flex items-center justify-between py-3 bg-slate-50 rounded-lg px-4">
                <div>
                  <p className="font-medium text-slate-900">{part.part_name}</p>
                  <p className="text-xs text-slate-500">${part.cost_per_unit.toFixed(2)} per unit</p>
                </div>
                <div className="flex items-center gap-12">
                  <Badge variant="outline" className="w-16 justify-center">
                    {part.quantity}
                  </Badge>
                  <span className="font-semibold text-slate-900 w-20 text-right">
                    ${part.total_cost.toFixed(2)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removePart(index)}
                    className="hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}

            <div className="flex justify-between items-center pt-4 border-t border-slate-200">
              <span className="font-bold text-slate-900">Total Parts Cost:</span>
              <span className="text-xl font-bold text-blue-600">${totalPartsCost.toFixed(2)}</span>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500">
            <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>No parts added yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}