import React, { useState, useEffect } from "react";
import { ShopAsset } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Scan, Pencil, Trash2, Package } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import AssetForm from "@/components/assets/AssetForm";
import AssetScanner from "@/components/assets/AssetScanner";

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    setLoading(true);
    const data = await ShopAsset.list("-created_date");
    setAssets(data);
    setLoading(false);
  };

  const handleSubmit = async (data) => {
    try {
      console.log('handleSubmit called with data:', data);
      if (editingAsset) {
        console.log('Updating asset:', editingAsset.id);
        await ShopAsset.update(editingAsset.id, data);
      } else {
        console.log('Creating new asset');
        const result = await ShopAsset.create(data);
        console.log('Asset created successfully:', result);
      }
      setShowForm(false);
      setEditingAsset(null);
      await loadAssets();
    } catch (error) {
      console.error('Error saving asset:', error);
      alert('Failed to save asset: ' + error.message);
    }
  };

  const handleEdit = (asset) => {
    setEditingAsset(asset);
    setShowForm(true);
  };

  const handleDelete = async (assetId) => {
    if (confirm("Are you sure you want to delete this asset?")) {
      await ShopAsset.delete(assetId);
      loadAssets();
    }
  };

  const handleBarcodeScanned = (barcode) => {
    setSearchTerm(barcode);
    setShowScanner(false);
  };

  const filteredAssets = assets.filter(asset =>
    asset.asset_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.barcode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categoryColors = {
    tool: "bg-orange-100 text-orange-700",
    test_equipment: "bg-purple-100 text-purple-700",
    computer: "bg-blue-100 text-blue-700",
    furniture: "bg-slate-100 text-slate-700",
    safety_equipment: "bg-red-100 text-red-700",
    other: "bg-gray-100 text-gray-700"
  };

  const statusColors = {
    available: "bg-green-100 text-green-700",
    in_use: "bg-cyan-100 text-cyan-700",
    maintenance: "bg-amber-100 text-amber-700",
    retired: "bg-slate-100 text-slate-700"
  };

  const conditionColors = {
    excellent: "bg-emerald-100 text-emerald-700",
    good: "bg-green-100 text-green-700",
    fair: "bg-amber-100 text-amber-700",
    poor: "bg-orange-100 text-orange-700",
    needs_repair: "bg-red-100 text-red-700"
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Shop Assets</h1>
          <p className="text-slate-600">Track equipment and tools</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setShowScanner(!showScanner)}
            variant="outline"
            className="border-blue-300 text-blue-700 hover:bg-blue-50"
          >
            <Scan className="w-5 h-5 mr-2" />
            Scan Barcode
          </Button>
          <Button 
            onClick={() => {
              console.log('Add Asset clicked, showForm:', showForm);
              setEditingAsset(null);
              setShowForm(!showForm);
              console.log('showForm after toggle:', !showForm);
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Asset
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {showScanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <AssetScanner
              onBarcodeScanned={handleBarcodeScanned}
              onCancel={() => setShowScanner(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            {console.log('Rendering AssetForm with editingAsset:', editingAsset)}
            <AssetForm
              asset={editingAsset}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false);
                setEditingAsset(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search assets by name, barcode, category, or location..."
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
          {filteredAssets.map((asset) => (
            <motion.div
              key={asset.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                      <Package className="w-6 h-6 text-slate-600" />
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(asset)}
                        className="hover:bg-slate-100"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(asset.id)}
                        className="hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-900 text-lg mb-2">
                    {asset.asset_name}
                  </h3>

                  <div className="bg-slate-50 rounded-lg p-3 mb-3 font-mono text-center">
                    <p className="text-xs text-slate-500 mb-1">Barcode</p>
                    <p className="text-lg font-bold text-slate-900">{asset.barcode}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <Badge className={categoryColors[asset.category]}>
                      {asset.category.replace(/_/g, ' ')}
                    </Badge>
                    <Badge className={statusColors[asset.status]}>
                      {asset.status.replace(/_/g, ' ')}
                    </Badge>
                    {asset.condition && (
                      <Badge variant="outline" className={conditionColors[asset.condition]}>
                        {asset.condition.replace(/_/g, ' ')}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-2 text-sm">
                    {asset.brand && asset.model && (
                      <div className="text-slate-600">
                        {asset.brand} {asset.model}
                      </div>
                    )}
                    {asset.location && (
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Location:</span>
                        <span className="font-medium">{asset.location}</span>
                      </div>
                    )}
                    {asset.assigned_to && (
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Assigned to:</span>
                        <span className="font-medium text-blue-600">{asset.assigned_to}</span>
                      </div>
                    )}
                    {asset.current_value !== undefined && asset.current_value !== null && (
                      <div className="flex justify-between items-center text-slate-600 pt-2 border-t border-slate-100">
                        <span>Value:</span>
                        <span className="font-bold text-slate-900">${asset.current_value.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {filteredAssets.length === 0 && (
            <div className="col-span-full">
              <Card className="border-none shadow-sm">
                <CardContent className="p-12 text-center">
                  <Package className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                  <p className="text-slate-600">No assets found</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}