import { base44 } from './base44Client';


export const Customer = base44.entities.Customer;

export const RepairTicket = base44.entities.RepairTicket;

export const InventoryItem = base44.entities.InventoryItem;

export const RepairLog = base44.entities.RepairLog;

export const Invoice = base44.entities.Invoice;

export const Settings = base44.entities.Settings;
export const SettingsEntity = base44.entities.Settings;

export const PurchaseOrder = base44.entities.PurchaseOrder;

export const ReassignmentRequest = base44.entities.ReassignmentRequest;

export const ShopAsset = base44.entities.ShopAsset;



// auth shim:
export const User = base44.auth;