import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, DollarSign } from "lucide-react";
import { Settings as SettingsEntity } from "@/api/entities";

export default function LaborTracker({ ticket, onUpdate, isUpdating }) {
  const [settings, setSettings] = useState(null);
  const [laborType, setLaborType] = useState(ticket.labor_type || "flat_rate");
  const [laborHours, setLaborHours] = useState(ticket.labor_hours || 0);
  const [laborCost, setLaborCost] = useState(ticket.labor_cost || 0);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const allSettings = await SettingsEntity.list();
    if (allSettings.length > 0) {
      setSettings(allSettings[0]);
    }
  };

  const handleLaborTypeChange = (type) => {
    setLaborType(type);
    if (type === "hourly" && settings) {
      const calculatedCost = laborHours * (settings.default_hourly_rate || 0);
      setLaborCost(calculatedCost);
    } else if (type === "flat_rate" && settings) {
      setLaborCost(settings.default_flat_rate || 0);
    } else if (type === "diagnostics" && settings) {
      setLaborCost(settings.default_diagnostics_rate || 0);
    }
  };

  const handleLaborHoursChange = (hours) => {
    setLaborHours(hours);
    if (laborType === "hourly" && settings) {
      setLaborCost(hours * (settings.default_hourly_rate || 0));
    }
  };

  const handleSave = () => {
    let hourlyRate = settings?.default_hourly_rate || 0;
    let finalLaborCost = laborCost;
    
    if (laborType === "flat_rate") {
      finalLaborCost = settings?.default_flat_rate || 0;
    } else if (laborType === "diagnostics") {
      finalLaborCost = settings?.default_diagnostics_rate || 0;
    }
    
    onUpdate({
      labor_type: laborType,
      labor_hours: laborHours,
      hourly_rate: hourlyRate,
      labor_cost: finalLaborCost
    });
  };

  const displayHourlyRate = settings?.default_hourly_rate || 0;

  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Labor Tracking
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="labor_type">Billing Type</Label>
          <Select value={laborType} onValueChange={handleLaborTypeChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="flat_rate">Flat Rate</SelectItem>
              <SelectItem value="hourly">Hourly Rate</SelectItem>
              <SelectItem value="diagnostics">Diagnostics</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {laborType === "flat_rate" ? (
          <div className="space-y-2">
            <Label>Flat Rate (from Settings)</Label>
            <div className="flex items-center h-10 px-3 rounded-md border border-slate-200 bg-slate-50">
              <span className="text-slate-900 font-medium">
                ${(settings?.default_flat_rate || 0).toFixed(2)}
              </span>
            </div>
            <p className="text-xs text-slate-500">Rate is set in Settings page</p>
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-blue-900">
                  Flat Rate Cost:
                </span>
                <span className="text-lg font-bold text-blue-900">
                  ${(settings?.default_flat_rate || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ) : laborType === "diagnostics" ? (
          <div className="space-y-2">
            <Label>Diagnostics Rate (from Settings)</Label>
            <div className="flex items-center h-10 px-3 rounded-md border border-slate-200 bg-slate-50">
              <span className="text-slate-900 font-medium">
                ${(settings?.default_diagnostics_rate || 0).toFixed(2)}
              </span>
            </div>
            <p className="text-xs text-slate-500">Rate is set in Settings page</p>
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-green-900">
                  Diagnostics Cost:
                </span>
                <span className="text-lg font-bold text-green-900">
                  ${(settings?.default_diagnostics_rate || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="labor_hours">Hours Worked</Label>
              <Input
                id="labor_hours"
                type="number"
                min="0"
                step="0.25"
                value={laborHours}
                onChange={(e) => handleLaborHoursChange(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label>Hourly Rate (from Settings)</Label>
              <div className="flex items-center h-10 px-3 rounded-md border border-slate-200 bg-slate-50">
                <span className="text-slate-900 font-medium">
                  ${displayHourlyRate.toFixed(2)}/hr
                </span>
              </div>
              <p className="text-xs text-slate-500">Rate is set in Settings page</p>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-blue-900">
                  Calculated Cost:
                </span>
                <span className="text-lg font-bold text-blue-900">
                  ${laborCost.toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-blue-700 mt-1">
                {laborHours} hrs × ${displayHourlyRate.toFixed(2)}/hr
              </p>
            </div>
          </>
        )}

        <Button 
          onClick={handleSave} 
          disabled={isUpdating}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          <DollarSign className="w-4 h-4 mr-2" />
          Update Labor
        </Button>
      </CardContent>
    </Card>
  );
}