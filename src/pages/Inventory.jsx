
import React, { useState, useEffect } from "react";
import { InventoryItem } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Plus, Search, AlertTriangle, Pencil, Trash2, Package } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import InventoryForm from "../components/inventory/InventoryForm";

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    setLoading(true);
    const data = await InventoryItem.list("-created_date");
    setItems(data);
    setLoading(false);
  };

  const handleSubmit = async (data) => {
    try {
      console.log('Inventory handleSubmit called with data:', data);
      if (editingItem) {
        console.log('Updating inventory item:', editingItem.id);
        await InventoryItem.update(editingItem.id, data);
      } else {
        console.log('Creating new inventory item');
        const result = await InventoryItem.create(data);
        console.log('Inventory item created successfully:', result);
      }
      setShowForm(false);
      setEditingItem(null);
      await loadItems();
    } catch (error) {
      console.error('Error saving inventory item:', error);
      alert('Failed to save inventory item: ' + error.message);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const handleDelete = async (itemId) => {
    if (confirm("Are you sure you want to delete this item?")) {
      await InventoryItem.delete(itemId);
      loadItems();
    }
  };

  const filteredItems = items.filter(item =>
    item.part_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.part_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categoryColors = {
    screen: "bg-blue-100 text-blue-700",
    battery: "bg-green-100 text-green-700",
    charger: "bg-purple-100 text-purple-700",
    cable: "bg-cyan-100 text-cyan-700",
    motherboard: "bg-red-100 text-red-700",
    hard_drive: "bg-orange-100 text-orange-700",
    ram: "bg-pink-100 text-pink-700",
    fan: "bg-indigo-100 text-indigo-700",
    tool: "bg-slate-100 text-slate-700",
    cleaning_supply: "bg-teal-100 text-teal-700",
    other: "bg-gray-100 text-gray-700"
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Inventory</h1>
          <p className="text-slate-600">Track parts and supplies</p>
        </div>
        <Button 
          onClick={() => {
            console.log('Add Item clicked, showForm:', showForm);
            setEditingItem(null);
            setShowForm(!showForm);
            console.log('showForm after toggle:', !showForm);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Item
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <InventoryForm
              item={editingItem}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false);
                setEditingItem(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search inventory by name, part number, or category..."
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
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isLowStock = item.min_quantity && item.quantity <= item.min_quantity;
            const margin = item.sale_price && item.cost_per_unit 
              ? ((item.sale_price - item.cost_per_unit) / item.sale_price * 100).toFixed(1)
              : null;
            
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <Card className={`hover:shadow-md transition-shadow ${isLowStock ? 'border-2 border-amber-300' : ''}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        isLowStock ? 'bg-amber-100' : 'bg-slate-100'
                      }`}>
                        {isLowStock ? (
                          <AlertTriangle className="w-6 h-6 text-amber-600" />
                        ) : (
                          <Package className="w-6 h-6 text-slate-600" />
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(item)}
                          className="hover:bg-slate-100"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(item.id)}
                          className="hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <h3 className="font-bold text-slate-900 text-lg mb-2">
                      {item.part_name}
                    </h3>

                    {item.part_number && (
                      <p className="text-sm text-slate-600 mb-3">PN: {item.part_number}</p>
                    )}

                    <div className="flex items-center gap-2 mb-4">
                      {item.category && (
                        <Badge className={categoryColors[item.category]}>
                          {item.category.replace(/_/g, ' ')}
                        </Badge>
                      )}
                      {isLowStock && (
                        <Badge variant="outline" className="text-amber-600 border-amber-300">
                          Low Stock
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center py-2 border-t border-slate-100">
                        <span className="text-slate-600">In Stock:</span>
                        <span className={`font-bold ${isLowStock ? 'text-amber-600' : 'text-slate-900'}`}>
                          {item.quantity} units
                        </span>
                      </div>
                      {item.min_quantity && (
                        <div className="flex justify-between items-center text-slate-600">
                          <span>Min Level:</span>
                          <span>{item.min_quantity} units</span>
                        </div>
                      )}
                      {item.location && (
                        <div className="flex justify-between items-center text-slate-600">
                          <span>Location:</span>
                          <span className="font-medium">{item.location}</span>
                        </div>
                      )}
                      {item.cost_per_unit !== undefined && item.cost_per_unit !== null && (
                        <div className="flex justify-between items-center text-slate-600">
                          <span>Cost:</span>
                          <span className="font-medium">${item.cost_per_unit.toFixed(2)}</span>
                        </div>
                      )}
                      {item.sale_price !== undefined && item.sale_price !== null && (
                        <div className="flex justify-between items-center text-slate-600">
                          <span>Sale Price:</span>
                          <span className="font-medium text-green-600">${item.sale_price.toFixed(2)}</span>
                        </div>
                      )}
                      {margin && (
                        <div className="flex justify-between items-center text-slate-600 pt-2 border-t border-slate-100">
                          <span>Margin:</span>
                          <span className="font-bold text-blue-600">{margin}%</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="col-span-full">
              <Card className="border-none shadow-sm">
                <CardContent className="p-12 text-center">
                  <p className="text-slate-600">No inventory items found</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
