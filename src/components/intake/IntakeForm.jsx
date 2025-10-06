import React, { useState, useEffect } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Clock, 
  User, 
  Smartphone, 
  Laptop, 
  Monitor, 
  Tablet, 
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Phone,
  Mail,
  MapPin
} from "lucide-react";
import CustomerSearchSelector from "../repairs/CustomerSearchSelector";

export default function IntakeForm({ customers = [], users = [], onSubmit, onCancel, onNewCustomer }) {
  const [formData, setFormData] = useState({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    device_type: "laptop",
    device_brand: "",
    device_model: "",
    serial_number: "",
    device_password: "",
    accessories_included: "",
    device_condition: "",
    issue_description: "",
    priority: "normal",
    assigned_technician: "unassigned",
    estimated_completion: "",
    internal_notes: ""
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const deviceTypes = [
    { value: "laptop", label: "Laptop", icon: Laptop },
    { value: "desktop", label: "Desktop", icon: Monitor },
    { value: "tablet", label: "Tablet", icon: Tablet },
    { value: "phone", label: "Phone", icon: Smartphone },
    { value: "other", label: "Other", icon: Smartphone }
  ];

  const priorityOptions = [
    { value: "low", label: "Low", color: "bg-green-100 text-green-700" },
    { value: "normal", label: "Normal", color: "bg-blue-100 text-blue-700" },
    { value: "high", label: "High", color: "bg-amber-100 text-amber-700" },
    { value: "urgent", label: "Urgent", color: "bg-red-100 text-red-700" }
  ];

  const commonIssues = [
    "Screen cracked/broken",
    "Won't turn on",
    "Slow performance",
    "Battery not charging",
    "Water damage",
    "Software issues",
    "Hardware failure",
    "Data recovery needed",
    "Virus/malware",
    "Other"
  ];

  const handleCustomerChange = (customerId) => {
    if (!customers || customers.length === 0) return;
    
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      setFormData(prev => ({
        ...prev,
        customer_id: customerId,
        customer_name: customer.full_name || "",
        customer_phone: customer.phone || "",
        customer_email: customer.email || ""
      }));
    }
  };

  const handleQuickIssueSelect = (issue) => {
    setFormData(prev => ({
      ...prev,
      issue_description: issue === "Other" ? "" : issue
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Prepare the ticket data
      const ticketData = {
        ...formData,
        status: "intake",
        created_date: new Date().toISOString(),
        // Add any additional processing for quick actions
      };
      
      // Remove customer_email since it's not in the database schema
      delete ticketData.customer_email;
      
      console.log('Intake form submitted:', ticketData);
      await onSubmit(ticketData);
      
      // Reset form after successful submission
      setFormData({
        customer_id: "",
        customer_name: "",
        customer_phone: "",
        customer_email: "",
        device_type: "laptop",
        device_brand: "",
        device_model: "",
        serial_number: "",
        device_password: "",
        accessories_included: "",
        device_condition: "",
        issue_description: "",
        priority: "normal",
        assigned_technician: "unassigned",
        estimated_completion: "",
        internal_notes: ""
      });
      setCurrentStep(1);
    } catch (error) {
      console.error('Error submitting intake:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => {
    if (currentStep < 3) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const getEstimatedCompletion = () => {
    const today = new Date();
    const daysToAdd = formData.priority === "urgent" ? 1 : 
                     formData.priority === "high" ? 2 : 
                     formData.priority === "normal" ? 3 : 5;
    today.setDate(today.getDate() + daysToAdd);
    return today.toISOString().split('T')[0];
  };

  const isStepValid = (step) => {
    switch (step) {
      case 1:
        return formData.customer_id && formData.device_type && formData.device_brand;
      case 2:
        return !!formData.issue_description && formData.issue_description.trim().length > 0;
      case 3:
        return true; // Optional step
      default:
        return false;
    }
  };

  return (
    <Card className="mb-8 border-none shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Quick Intake
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Step {currentStep} of 3
            </Badge>
          </div>
        </div>
        
        {/* Progress indicator */}
        <div className="flex items-center gap-2 mt-4">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`flex-1 h-2 rounded-full ${
                step <= currentStep ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Customer & Device Info */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Customer *
                  </Label>
                  <CustomerSearchSelector
                    customers={customers}
                    selectedCustomerId={formData.customer_id}
                    onCustomerSelect={handleCustomerChange}
                    onNewCustomer={onNewCustomer}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone
                  </Label>
                  <Input
                    value={formData.customer_phone}
                    onChange={(e) => setFormData(prev => ({...prev, customer_phone: e.target.value}))}
                    placeholder="Customer phone number"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    Device Type *
                  </Label>
                  <Select
                    value={formData.device_type}
                    onValueChange={(value) => setFormData(prev => ({...prev, device_type: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {deviceTypes.map((type) => {
                        const IconComponent = type.icon;
                        return (
                          <SelectItem key={type.value} value={type.value}>
                            <div className="flex items-center gap-2">
                              <IconComponent className="w-4 h-4" />
                              {type.label}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Brand *</Label>
                  <Input
                    value={formData.device_brand}
                    onChange={(e) => setFormData(prev => ({...prev, device_brand: e.target.value}))}
                    placeholder="e.g. Apple, Dell, HP"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Model</Label>
                  <Input
                    value={formData.device_model}
                    onChange={(e) => setFormData(prev => ({...prev, device_model: e.target.value}))}
                    placeholder="e.g. MacBook Pro, XPS 13"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Serial Number</Label>
                  <Input
                    value={formData.serial_number}
                    onChange={(e) => setFormData(prev => ({...prev, serial_number: e.target.value}))}
                    placeholder="Device serial number"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Accessories</Label>
                  <Input
                    value={formData.accessories_included}
                    onChange={(e) => setFormData(prev => ({...prev, accessories_included: e.target.value}))}
                    placeholder="e.g. Charger, case, stylus"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Issue & Priority */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Issue Description *
                </Label>
                <Textarea
                  value={formData.issue_description}
                  onChange={(e) => setFormData(prev => ({...prev, issue_description: e.target.value}))}
                  placeholder="Describe the problem in detail..."
                  rows={4}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Quick Issue Selection</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {commonIssues.map((issue) => (
                    <Button
                      key={issue}
                      type="button"
                      variant={formData.issue_description === issue ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleQuickIssueSelect(issue)}
                      className="text-xs"
                    >
                      {issue}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData(prev => ({...prev, priority: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {priorityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Badge className={option.color}>
                              {option.label}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Estimated Completion
                  </Label>
                  <Input
                    type="date"
                    value={formData.estimated_completion || getEstimatedCompletion()}
                    onChange={(e) => setFormData(prev => ({...prev, estimated_completion: e.target.value}))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Device Condition</Label>
                <Textarea
                  value={formData.device_condition}
                  onChange={(e) => setFormData(prev => ({...prev, device_condition: e.target.value}))}
                  placeholder="Note any scratches, dents, existing damage..."
                  rows={2}
                />
              </div>
            </div>
          )}

          {/* Step 3: Assignment & Actions */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Assign Technician</Label>
                <Select
                  value={formData.assigned_technician}
                  onValueChange={(value) => setFormData(prev => ({...prev, assigned_technician: value}))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select technician (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {users && users.length > 0 ? users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name || user.email || user.id}
                      </SelectItem>
                    )) : (
                      <SelectItem value="no-technicians" disabled>No technicians available</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Internal Notes</Label>
                <Textarea
                  value={formData.internal_notes}
                  onChange={(e) => setFormData(prev => ({...prev, internal_notes: e.target.value}))}
                  placeholder="Internal notes for technicians..."
                  rows={3}
                />
              </div>

            </div>
          )}

          {/* Navigation and Submit */}
          <div className="flex justify-between items-center pt-6 border-t border-slate-100">
            <div className="flex gap-3">
              {currentStep > 1 && (
                <Button type="button" variant="outline" onClick={prevStep}>
                  Previous
                </Button>
              )}
              {currentStep < 3 && (
                <Button 
                  type="button" 
                  onClick={nextStep}
                  disabled={!isStepValid(currentStep)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Next
                </Button>
              )}
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              {currentStep === 3 && (
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isSubmitting ? "Creating..." : "Create Ticket"}
                </Button>
              )}
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

