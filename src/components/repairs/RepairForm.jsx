import React, { useState, useEffect, useCallback } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PartsSelector from "./PartsSelector";
import CustomerSearchSelector from "./CustomerSearchSelector";
import { Settings as SettingsEntity } from "@/api/entities";

export default function RepairForm({ ticket, customers, users, onSubmit, onCancel, onNewCustomer }) {
  const [settings, setSettings] = useState({ default_hourly_rate: 75 });
  const [formData, setFormData] = useState(ticket || {
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    device_type: "laptop",
    device_brand: "",
    device_model: "",
    serial_number: "",
    device_password: "",
    accessories_included: "",
    device_condition: "",
    issue_description: "",
    status: "intake",
    priority: "normal",
    assigned_technician: "",
    estimated_completion: "",
    labor_type: "flat_rate",
    labor_hours: 0,
    hourly_rate: 75,
    labor_cost: 0,
    parts_used: [],
    internal_notes: ""
  });

  const loadSettings = useCallback(async () => {
    try {
      console.log('Loading settings...');
      const allSettings = await SettingsEntity.list();
      console.log('Settings loaded:', allSettings);
      if (allSettings.length > 0) {
        const currentSettings = allSettings[0];
        setSettings(currentSettings);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      // Keep default settings on error
    }
  }, []);

  useEffect(() => {
    console.log('RepairForm mounted');
    loadSettings();
  }, [loadSettings]);

  const handleCustomerChange = (customerId) => {
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      setFormData((prevFormData) => ({
        ...prevFormData,
        customer_id: customerId,
        customer_name: customer.full_name,
        customer_phone: customer.phone
      }));
    }
  };

  const handleLaborTypeChange = (type) => {
    setFormData((prevFormData) => {
      let newLaborCost = prevFormData.labor_cost;
      const hourlyRateToUse = settings?.default_hourly_rate || 75;
      const diagnosticsRateToUse = settings?.default_diagnostics_rate || 0;
      const flatRateToUse = settings?.default_flat_rate || 0;

      if (type === "hourly") {
        newLaborCost = (prevFormData.labor_hours || 0) * hourlyRateToUse;
      } else if (type === "diagnostics") {
        newLaborCost = diagnosticsRateToUse;
      } else if (type === "flat_rate") {
        newLaborCost = flatRateToUse;
      }

      return {
        ...prevFormData,
        labor_type: type,
        labor_cost: newLaborCost,
        hourly_rate: hourlyRateToUse
      };
    });
  };

  const handleLaborHoursChange = (hours) => {
    setFormData((prevFormData) => {
      const newHours = parseFloat(hours) || 0;
      const effectiveHourlyRate = settings?.default_hourly_rate || 75;
      const laborCost = newHours * effectiveHourlyRate;
      return {
        ...prevFormData,
        labor_hours: newHours,
        labor_cost: laborCost,
        hourly_rate: effectiveHourlyRate
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('RepairForm handleSubmit called with formData:', formData);
    onSubmit(formData);
  };

  const totalPartsCost = (formData.parts_used || []).reduce((sum, part) => sum + part.total_cost, 0);
  const totalCost = (formData.labor_cost || 0) + totalPartsCost;
  const displayHourlyRate = settings?.default_hourly_rate || 75;

  return (
    <Card className="mb-8 border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold">
          {ticket ? "Edit Repair Ticket" : "New Repair Ticket"}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-6">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="device">Device Details</TabsTrigger>
              <TabsTrigger value="parts">Parts Used</TabsTrigger>
              <TabsTrigger value="repair">Repair Info</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <CustomerSearchSelector
                  customers={customers}
                  selectedCustomerId={formData.customer_id}
                  onCustomerSelect={handleCustomerChange}
                  onNewCustomer={onNewCustomer}
                />

                <div className="space-y-2">
                  <Label htmlFor="customer_phone">Customer Phone</Label>
                  <Input
                    id="customer_phone"
                    value={formData.customer_phone}
                    onChange={(e) => setFormData(prev => ({...prev, customer_phone: e.target.value}))}
                    placeholder="Phone number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData(prev => ({...prev, status: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="intake">Intake</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="waiting_parts">Waiting for Parts</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData(prev => ({...prev, priority: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assigned_technician">Assigned Technician</Label>
                  <Select
                    value={formData.assigned_technician}
                    onValueChange={(value) => setFormData(prev => ({...prev, assigned_technician: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select technician" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="estimated_completion">Estimated Completion</Label>
                  <Input
                    id="estimated_completion"
                    type="date"
                    value={formData.estimated_completion}
                    onChange={(e) => setFormData(prev => ({...prev, estimated_completion: e.target.value}))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="issue_description">Issue Description</Label>
                <Textarea
                  id="issue_description"
                  value={formData.issue_description}
                  onChange={(e) => setFormData(prev => ({...prev, issue_description: e.target.value}))}
                  placeholder="Describe the issue in detail..."
                  rows={4}
                />
              </div>
            </TabsContent>

            <TabsContent value="device" className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="device_type">Device Type</Label>
                  <Select
                    value={formData.device_type}
                    onValueChange={(value) => setFormData(prev => ({...prev, device_type: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="laptop">Laptop</SelectItem>
                      <SelectItem value="desktop">Desktop</SelectItem>
                      <SelectItem value="tablet">Tablet</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="device_brand">Device Brand</Label>
                  <Input
                    id="device_brand"
                    value={formData.device_brand}
                    onChange={(e) => setFormData(prev => ({...prev, device_brand: e.target.value}))}
                    placeholder="e.g. Apple, Dell, HP"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="device_model">Device Model</Label>
                  <Input
                    id="device_model"
                    value={formData.device_model}
                    onChange={(e) => setFormData(prev => ({...prev, device_model: e.target.value}))}
                    placeholder="e.g. MacBook Pro, XPS 13"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="serial_number">Serial Number</Label>
                  <Input
                    id="serial_number"
                    value={formData.serial_number}
                    onChange={(e) => setFormData(prev => ({...prev, serial_number: e.target.value}))}
                    placeholder="Device serial number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="device_password">Device Password</Label>
                  <Input
                    id="device_password"
                    type="password"
                    value={formData.device_password}
                    onChange={(e) => setFormData(prev => ({...prev, device_password: e.target.value}))}
                    placeholder="Password if available"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accessories_included">Accessories Included</Label>
                  <Input
                    id="accessories_included"
                    value={formData.accessories_included}
                    onChange={(e) => setFormData(prev => ({...prev, accessories_included: e.target.value}))}
                    placeholder="e.g. Charger, case, stylus"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="device_condition">Device Condition on Arrival</Label>
                  <Textarea
                    id="device_condition"
                    value={formData.device_condition}
                    onChange={(e) => setFormData(prev => ({...prev, device_condition: e.target.value}))}
                    placeholder="Note any scratches, dents, existing damage..."
                    rows={3}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="parts" className="space-y-6">
              <PartsSelector
                partsUsed={formData.parts_used || []}
                onPartsChange={(parts) => setFormData(prev => ({ ...prev, parts_used: parts }))}
              />
            </TabsContent>

            <TabsContent value="repair" className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="labor_type">Labor Type</Label>
                  <Select
                    value={formData.labor_type}
                    onValueChange={handleLaborTypeChange}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flat_rate">Flat Rate</SelectItem>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="diagnostics">Diagnostics</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.labor_type === "flat_rate" ? (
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
                ) : formData.labor_type === "diagnostics" ? (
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
                      <Label htmlFor="labor_hours">Labor Hours</Label>
                      <Input
                        id="labor_hours"
                        type="number"
                        min="0"
                        step="0.25"
                        value={formData.labor_hours}
                        onChange={(e) => handleLaborHoursChange(e.target.value)}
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

                    <div className="md:col-span-2 bg-blue-50 rounded-lg p-4 border border-blue-200">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-blue-900">
                          Calculated Labor Cost ({formData.labor_hours || 0} hrs × ${displayHourlyRate.toFixed(2)}/hr):
                        </span>
                        <span className="text-lg font-bold text-blue-900">
                          ${(formData.labor_cost || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="internal_notes">Internal Notes</Label>
                <Textarea
                  id="internal_notes"
                  value={formData.internal_notes}
                  onChange={(e) => setFormData(prev => ({...prev, internal_notes: e.target.value}))}
                  placeholder="Internal notes for technicians..."
                  rows={4}
                />
              </div>

              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-900">Parts Cost:</span>
                  <span className="text-sm font-medium text-slate-900">${totalPartsCost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-900">Labor Cost:</span>
                  <span className="text-sm font-medium text-slate-900">${(formData.labor_cost || 0).toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-300 pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-slate-900">Total Cost:</span>
                    <span className="text-lg font-bold text-slate-900">${totalCost.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              {ticket ? "Update" : "Create"} Ticket
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}