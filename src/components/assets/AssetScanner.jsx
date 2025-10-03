import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Scan, X } from "lucide-react";

export default function AssetScanner({ onBarcodeScanned, onClose }) {
  const [manualBarcode, setManualBarcode] = useState("");

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      onBarcodeScanned(manualBarcode.trim());
      setManualBarcode("");
    }
  };

  return (
    <Card className="mb-6 border-2 border-blue-300 bg-blue-50">
      <CardHeader className="border-b border-blue-200 flex flex-row items-center justify-between pb-4">
        <CardTitle className="text-lg font-bold text-blue-900 flex items-center gap-2">
          <Scan className="w-5 h-5" />
          Scan Barcode
        </CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="barcode">Enter or Scan Barcode</Label>
            <div className="flex gap-2">
              <Input
                id="barcode"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                placeholder="Type or scan barcode..."
                autoFocus
                className="flex-1"
              />
              <Button type="submit" disabled={!manualBarcode.trim()}>
                Search
              </Button>
            </div>
          </div>
          <p className="text-sm text-blue-700">
            Use a barcode scanner or type the barcode manually to search for assets.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}