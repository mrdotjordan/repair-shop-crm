
import React, { useState, useEffect } from "react";
import { Settings as SettingsEntity } from "@/api/entities";
import { User } from "@/api/entities";
import { UploadFile } from "@/api/integrations"; // Added UploadFile import
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
// Added Upload and X icons
import { Building2, DollarSign, Save, AlertCircle, Receipt, Upload, X } from "lucide-react"; 

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false); // Added uploading state
  const [formData, setFormData] = useState({
    company_name: "",
    company_address: "",
    company_phone: "",
    company_email: "",
    company_logo_url: "", // Added company_logo_url
    default_hourly_rate: 0,
    default_tax_rate: 0,
    default_invoice_due_days: 30,
    invoice_terms: "",
    default_flat_rate: 0,
    default_diagnostics_rate: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const user = await User.me();
    setCurrentUser(user);
    
    if (user.role !== 'admin') {
      setLoading(false);
      return;
    }

    const allSettings = await SettingsEntity.list();
    if (allSettings.length > 0) {
      const currentSettings = allSettings[0];
      setSettings(currentSettings);
      // Ensure all formData fields are present, using defaults for new ones if not existing in fetched settings
      setFormData({
        company_name: currentSettings.company_name || "",
        company_address: currentSettings.company_address || "",
        company_phone: currentSettings.company_phone || "",
        company_email: currentSettings.company_email || "",
        company_logo_url: currentSettings.company_logo_url || "", // Safely set new field
        default_hourly_rate: currentSettings.default_hourly_rate || 0,
        default_tax_rate: currentSettings.default_tax_rate || 0,
        default_invoice_due_days: currentSettings.default_invoice_due_days || 30,
        invoice_terms: currentSettings.invoice_terms || "",
        default_flat_rate: currentSettings.default_flat_rate || 0,
        default_diagnostics_rate: currentSettings.default_diagnostics_rate || 0
      });
    }
    setLoading(false);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await UploadFile({ file });
      if (result && result.file_url) {
        setFormData({...formData, company_logo_url: result.file_url});
      } else {
        throw new Error("File upload failed, no URL returned.");
      }
    } catch (error) {
      console.error("Error uploading logo:", error);
      alert("Failed to upload logo. Please try again.");
    } finally {
      setUploading(false);
      // Reset file input to allow re-uploading the same file if needed
      e.target.value = null; 
    }
  };

  const handleRemoveLogo = () => {
    setFormData({...formData, company_logo_url: ""});
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await SettingsEntity.update(formData);
      await loadData();
      alert("Settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (currentUser?.role !== 'admin') {
    return (
      <div className="p-6 md:p-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Settings</h1>
          <p className="text-slate-600">Configure your shop settings</p>
        </div>

        <Card className="border-none shadow-sm border-2 border-red-200">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Access Denied</h3>
            <p className="text-slate-600 mb-6">Only administrators can access settings</p>
            <p className="text-sm text-slate-500">Contact your system administrator if you need access</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Settings</h1>
          <p className="text-slate-600">Configure your shop settings</p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={saving || uploading} // Disable save button during upload
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Save className="w-4 h-4 mr-2" />
          Save Settings
        </Button>
      </div>

      <div className="space-y-6">
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Company Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="logo_upload">Company Logo</Label>
              <div className="flex items-start gap-4">
                {formData.company_logo_url ? (
                  <div className="relative">
                    <img 
                      src={formData.company_logo_url} 
                      alt="Company Logo" 
                      className="h-24 w-auto object-contain border border-slate-200 rounded-lg p-2"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                      onClick={handleRemoveLogo}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="h-24 w-24 border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center bg-slate-50">
                    <Upload className="w-8 h-8 text-slate-400" />
                  </div>
                )}
                <div className="flex-1">
                  <Input
                    id="logo_upload"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={uploading}
                    className="mb-2"
                  />
                  <p className="text-xs text-slate-500">
                    {uploading ? "Uploading..." : "Upload a logo to display on invoices (PNG, JPG recommended)"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="company_name">Company Name</Label>
                <Input
                  id="company_name"
                  value={formData.company_name}
                  onChange={(e) => setFormData({...formData, company_name: e.target.value})}
                  placeholder="Your Company Name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company_phone">Phone Number</Label>
                <Input
                  id="company_phone"
                  value={formData.company_phone}
                  onChange={(e) => setFormData({...formData, company_phone: e.target.value})}
                  placeholder="(555) 123-4567"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="company_email">Email Address</Label>
                <Input
                  id="company_email"
                  type="email"
                  value={formData.company_email}
                  onChange={(e) => setFormData({...formData, company_email: e.target.value})}
                  placeholder="contact@yourcompany.com"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="company_address">Address</Label>
                <Textarea
                  id="company_address"
                  value={formData.company_address}
                  onChange={(e) => setFormData({...formData, company_address: e.target.value})}
                  placeholder="123 Main St, City, State ZIP"
                  rows={3}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Default Rates
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="default_hourly_rate">Default Hourly Rate ($)</Label>
                <Input
                  id="default_hourly_rate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.default_hourly_rate}
                  onChange={(e) => setFormData({...formData, default_hourly_rate: parseFloat(e.target.value) || 0})}
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500">This will be the default rate when creating new repair tickets</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="default_tax_rate">Default Tax Rate (%)</Label>
                <Input
                  id="default_tax_rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.default_tax_rate}
                  onChange={(e) => setFormData({...formData, default_tax_rate: parseFloat(e.target.value) || 0})}
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500">Sales tax percentage for invoices</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="default_flat_rate">Default Flat Rate ($)</Label>
                <Input
                  id="default_flat_rate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.default_flat_rate}
                  onChange={(e) => setFormData({...formData, default_flat_rate: parseFloat(e.target.value) || 0})}
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500">Default flat rate for repair services</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="default_diagnostics_rate">Diagnostics Rate ($)</Label>
                <Input
                  id="default_diagnostics_rate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.default_diagnostics_rate}
                  onChange={(e) => setFormData({...formData, default_diagnostics_rate: parseFloat(e.target.value) || 0})}
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500">Rate for diagnostic services</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Receipt className="w-5 h-5" />
              Invoice Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="default_invoice_due_days">Default Payment Due (Days)</Label>
              <Input
                id="default_invoice_due_days"
                type="number"
                min="0"
                value={formData.default_invoice_due_days}
                onChange={(e) => setFormData({...formData, default_invoice_due_days: parseInt(e.target.value) || 0})}
                placeholder="30"
              />
              <p className="text-xs text-slate-500">Number of days from invoice date until payment is due (e.g., 30 for "Net 30")</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="invoice_terms">Payment Terms & Conditions</Label>
              <Textarea
                id="invoice_terms"
                value={formData.invoice_terms}
                onChange={(e) => setFormData({...formData, invoice_terms: e.target.value})}
                placeholder="Payment is due within 30 days. Late payments may incur additional fees..."
                rows={6}
              />
              <p className="text-xs text-slate-500">These terms will appear at the bottom of all invoices</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
