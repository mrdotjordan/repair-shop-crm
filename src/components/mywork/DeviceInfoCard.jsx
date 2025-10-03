import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Smartphone, Key, Package, FileText } from "lucide-react";

export default function DeviceInfoCard({ ticket }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Smartphone className="w-5 h-5" />
          Device Information
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500 mb-1">Type</p>
            <p className="font-medium text-slate-900 capitalize">{ticket.device_type}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-1">Brand</p>
            <p className="font-medium text-slate-900">{ticket.device_brand || "—"}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-slate-500 mb-1">Model</p>
            <p className="font-medium text-slate-900">{ticket.device_model || "—"}</p>
          </div>
        </div>

        {ticket.serial_number && (
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 mb-2">
              <FileText className="w-4 h-4" />
              <p className="text-xs font-medium">Serial Number</p>
            </div>
            <p className="font-mono text-sm bg-slate-50 p-3 rounded-lg">{ticket.serial_number}</p>
          </div>
        )}

        {ticket.device_password && (
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-slate-500">
                <Key className="w-4 h-4" />
                <p className="text-xs font-medium">Device Password</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPassword(!showPassword)}
                className="h-7 px-2"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </Button>
            </div>
            <p className="font-mono text-sm bg-slate-50 p-3 rounded-lg">
              {showPassword ? ticket.device_password : "••••••••"}
            </p>
          </div>
        )}

        {ticket.accessories_included && (
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 mb-2">
              <Package className="w-4 h-4" />
              <p className="text-xs font-medium">Accessories</p>
            </div>
            <p className="text-sm text-slate-900">{ticket.accessories_included}</p>
          </div>
        )}

        {ticket.device_condition && (
          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">Condition on Arrival</p>
            <p className="text-sm text-slate-900 bg-slate-50 p-3 rounded-lg">{ticket.device_condition}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}