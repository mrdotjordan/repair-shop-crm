// Invoice Auto-Update Service
// This service handles automatic synchronization between repair tickets and invoices

import { Invoice, RepairTicket, InventoryItem, Settings as SettingsEntity } from '@/api/entities';

export class InvoiceAutoUpdateService {
  
  /**
   * Automatically update an invoice based on its linked repair ticket
   * @param {string} invoiceId - The invoice ID to update
   * @param {boolean} forceUpdate - Force update even if no changes detected
   */
  static async updateInvoiceFromRepairTicket(invoiceId, forceUpdate = false) {
    try {
      console.log(`[InvoiceAutoUpdate] Starting update for invoice ${invoiceId}`);
      
      // Get the invoice
      const invoice = await Invoice.get(invoiceId);
      if (!invoice) {
        throw new Error(`Invoice ${invoiceId} not found`);
      }

      // Get the linked repair ticket
      if (!invoice.repair_ticket_id) {
        console.log(`[InvoiceAutoUpdate] Invoice ${invoiceId} has no linked repair ticket`);
        return invoice;
      }

      const repairTicket = await RepairTicket.get(invoice.repair_ticket_id);
      if (!repairTicket) {
        console.log(`[InvoiceAutoUpdate] Repair ticket ${invoice.repair_ticket_id} not found`);
        return invoice;
      }

      // Get settings for default values
      const allSettings = await SettingsEntity.list();
      const settings = allSettings.length > 0 ? allSettings[0] : null;

      // Check if update is needed
      const needsUpdate = forceUpdate || this.checkIfUpdateNeeded(invoice, repairTicket);
      if (!needsUpdate) {
        console.log(`[InvoiceAutoUpdate] No updates needed for invoice ${invoiceId}`);
        return invoice;
      }

      console.log(`[InvoiceAutoUpdate] Updating invoice ${invoiceId} from repair ticket ${repairTicket.id}`);

      // Build new line items
      const newLineItems = await this.buildLineItemsFromRepairTicket(repairTicket);
      
      // Calculate totals
      const subtotal = newLineItems.reduce((sum, item) => sum + (item.total || 0), 0);
      const taxRate = invoice.tax_rate !== undefined && invoice.tax_rate !== null 
        ? invoice.tax_rate 
        : (settings?.default_tax_rate || 0);
      const taxAmount = subtotal * (taxRate / 100);
      const totalAmount = subtotal + taxAmount;

      // Update the invoice
      const updatedInvoice = await Invoice.update(invoiceId, {
        line_items: newLineItems,
        subtotal: subtotal,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        tax_rate: taxRate,
        // Update customer info if it changed
        customer_name: repairTicket.customer_name,
        customer_address: repairTicket.customer_address || invoice.customer_address,
        // Update status if needed
        status: this.determineInvoiceStatus(invoice, totalAmount)
      });

      console.log(`[InvoiceAutoUpdate] Successfully updated invoice ${invoiceId}`);
      return updatedInvoice;

    } catch (error) {
      console.error(`[InvoiceAutoUpdate] Error updating invoice ${invoiceId}:`, error);
      throw error;
    }
  }

  /**
   * Build line items from repair ticket data
   */
  static async buildLineItemsFromRepairTicket(repairTicket) {
    const lineItems = [];

    // Handle multiple labor entries if available, otherwise fall back to single labor
    if (repairTicket.labor_entries && Array.isArray(repairTicket.labor_entries)) {
      // Multiple labor entries
      for (const laborEntry of repairTicket.labor_entries) {
        if (laborEntry.labor_cost && laborEntry.labor_cost > 0) {
          if (laborEntry.labor_type === 'hourly' && laborEntry.labor_hours && laborEntry.hourly_rate) {
            lineItems.push({
              description: `Labor Hourly`,
              quantity: laborEntry.labor_hours,
              unit_price: laborEntry.hourly_rate,
              total: laborEntry.labor_cost
            });
          } else if (laborEntry.labor_type === 'diagnostics') {
            lineItems.push({
              description: `Labor Diagnostics`,
              quantity: 1,
              unit_price: laborEntry.labor_cost,
              total: laborEntry.labor_cost
            });
          } else if (laborEntry.labor_type === 'flat_rate') {
            lineItems.push({
              description: `Labor Flat Rate`,
              quantity: 1,
              unit_price: laborEntry.labor_cost,
              total: laborEntry.labor_cost
            });
          }
        }
      }
    } else if (repairTicket.labor_cost && repairTicket.labor_cost > 0) {
      // Single labor entry (legacy support)
      if (repairTicket.labor_hours && repairTicket.hourly_rate && repairTicket.labor_type === 'hourly') {
        lineItems.push({
          description: `Labor Hourly`,
          quantity: repairTicket.labor_hours,
          unit_price: repairTicket.hourly_rate,
          total: repairTicket.labor_cost
        });
      } else if (repairTicket.labor_type === 'diagnostics') {
        lineItems.push({
          description: `Labor Diagnostics`,
          quantity: 1,
          unit_price: repairTicket.labor_cost,
          total: repairTicket.labor_cost
        });
      } else {
        lineItems.push({
          description: `Labor Flat Rate`,
          quantity: 1,
          unit_price: repairTicket.labor_cost,
          total: repairTicket.labor_cost
        });
      }
    }

    // Add each part used
    if (repairTicket.parts_used && repairTicket.parts_used.length > 0) {
      for (const part of repairTicket.parts_used) {
        // Get current inventory item to ensure we have latest pricing
        try {
          const inventoryItem = await InventoryItem.get(part.inventory_item_id);
          const unitPrice = inventoryItem?.sale_price || part.cost_per_unit || 0;
          const totalCost = part.quantity * unitPrice;

          lineItems.push({
            description: `Part: ${part.part_name}`,
            quantity: part.quantity,
            unit_price: unitPrice,
            total: totalCost
          });
        } catch (error) {
          console.warn(`[InvoiceAutoUpdate] Could not fetch inventory item ${part.inventory_item_id}:`, error);
          // Fallback to stored values
          lineItems.push({
            description: `Part: ${part.part_name}`,
            quantity: part.quantity,
            unit_price: part.cost_per_unit,
            total: part.total_cost
          });
        }
      }
    }

    return lineItems;
  }

  /**
   * Check if invoice needs updating based on repair ticket changes
   */
  static checkIfUpdateNeeded(invoice, repairTicket) {
    // Check if labor cost changed - handle both single and multiple labor entries
    let currentLaborCost = 0;
    let newLaborCost = 0;
    
    // Calculate current labor cost from invoice
    const laborItems = invoice.line_items?.filter(item => 
      item.description.includes('Labor Hourly') || 
      item.description.includes('Labor Flat Rate') || 
      item.description.includes('Labor Diagnostics')
    ) || [];
    currentLaborCost = laborItems.reduce((sum, item) => sum + (item.total || 0), 0);
    
    // Calculate new labor cost from repair ticket
    if (repairTicket.labor_entries && Array.isArray(repairTicket.labor_entries)) {
      // Multiple labor entries
      newLaborCost = repairTicket.labor_entries.reduce((sum, entry) => sum + (entry.labor_cost || 0), 0);
    } else {
      // Single labor entry (legacy)
      newLaborCost = repairTicket.labor_cost || 0;
    }
    
    if (Math.abs(currentLaborCost - newLaborCost) > 0.01) {
      console.log(`[InvoiceAutoUpdate] Labor cost changed: ${currentLaborCost} -> ${newLaborCost}`);
      return true;
    }

    // Check if parts changed
    const currentPartsItems = invoice.line_items?.filter(item => 
      item.description.includes('Part:')
    ) || [];

    const repairPartsUsed = repairTicket.parts_used || [];
    
    // Check if number of parts changed
    if (currentPartsItems.length !== repairPartsUsed.length) {
      console.log(`[InvoiceAutoUpdate] Number of parts changed: ${currentPartsItems.length} -> ${repairPartsUsed.length}`);
      return true;
    }

    // Check if individual parts changed
    for (let i = 0; i < repairPartsUsed.length; i++) {
      const repairPart = repairPartsUsed[i];
      const currentPart = currentPartsItems[i];
      
      if (!currentPart) {
        console.log(`[InvoiceAutoUpdate] New part added: ${repairPart.part_name}`);
        return true;
      }

      if (currentPart.description !== `Part: ${repairPart.part_name}` ||
          currentPart.quantity !== repairPart.quantity ||
          Math.abs(currentPart.unit_price - repairPart.cost_per_unit) > 0.01) {
        console.log(`[InvoiceAutoUpdate] Part changed: ${repairPart.part_name}`);
        return true;
      }
    }

    return false;
  }

  /**
   * Determine appropriate invoice status based on payment history
   */
  static determineInvoiceStatus(invoice, totalAmount) {
    const amountPaid = invoice.amount_paid || 0;
    
    if (amountPaid >= totalAmount && totalAmount > 0) {
      return 'paid';
    } else if (amountPaid > 0 && amountPaid < totalAmount) {
      return 'partial';
    } else if (invoice.status === 'draft') {
      return 'draft';
    } else {
      return 'sent';
    }
  }

  /**
   * Update all invoices linked to a specific repair ticket
   */
  static async updateInvoicesForRepairTicket(repairTicketId) {
    try {
      console.log(`[InvoiceAutoUpdate] Updating invoices for repair ticket ${repairTicketId}`);
      
      // Find all invoices linked to this repair ticket
      const allInvoices = await Invoice.list();
      const linkedInvoices = allInvoices.filter(invoice => 
        invoice.repair_ticket_id === repairTicketId
      );

      console.log(`[InvoiceAutoUpdate] Found ${linkedInvoices.length} invoices linked to repair ticket ${repairTicketId}`);

      // Update each linked invoice
      const updatePromises = linkedInvoices.map(invoice => 
        this.updateInvoiceFromRepairTicket(invoice.id, true)
      );

      const updatedInvoices = await Promise.all(updatePromises);
      console.log(`[InvoiceAutoUpdate] Successfully updated ${updatedInvoices.length} invoices`);
      
      return updatedInvoices;
    } catch (error) {
      console.error(`[InvoiceAutoUpdate] Error updating invoices for repair ticket ${repairTicketId}:`, error);
      throw error;
    }
  }

  /**
   * Auto-update all invoices that might need updating
   */
  static async updateAllInvoices() {
    try {
      console.log(`[InvoiceAutoUpdate] Starting bulk update of all invoices`);
      
      const allInvoices = await Invoice.list();
      const invoicesWithRepairTickets = allInvoices.filter(invoice => 
        invoice.repair_ticket_id
      );

      console.log(`[InvoiceAutoUpdate] Found ${invoicesWithRepairTickets.length} invoices with linked repair tickets`);

      const updatePromises = invoicesWithRepairTickets.map(invoice => 
        this.updateInvoiceFromRepairTicket(invoice.id, false)
      );

      const updatedInvoices = await Promise.all(updatePromises);
      console.log(`[InvoiceAutoUpdate] Bulk update completed for ${updatedInvoices.length} invoices`);
      
      return updatedInvoices;
    } catch (error) {
      console.error(`[InvoiceAutoUpdate] Error in bulk update:`, error);
      throw error;
    }
  }
}

export default InvoiceAutoUpdateService;
