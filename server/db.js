import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const dataDir = path.join(process.cwd(), 'data')
const dbFile = path.join(dataDir, 'app.db')

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

export const db = new Database(dbFile)
db.pragma('journal_mode = WAL')

function run(sql) {
  db.exec(sql)
}

export function initSchema() {
  run(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      full_name TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS repair_tickets (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      customer_id TEXT,
      customer_name TEXT,
      customer_phone TEXT,
      device_type TEXT,
      device_brand TEXT,
      device_model TEXT,
      serial_number TEXT,
      device_password TEXT,
      accessories_included TEXT,
      device_condition TEXT,
      issue_description TEXT,
      status TEXT,
      priority TEXT,
      assigned_technician TEXT,
      estimated_completion TEXT,
      labor_type TEXT,
      labor_hours REAL,
      hourly_rate REAL,
      labor_cost REAL,
      labor_entries TEXT,
      parts_used TEXT,
      invoice_id TEXT,
      internal_notes TEXT
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      part_name TEXT,
      part_number TEXT,
      category TEXT,
      quantity INTEGER,
      min_quantity INTEGER,
      location TEXT,
      supplier TEXT,
      cost_per_unit REAL,
      sale_price REAL,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      invoice_number TEXT,
      repair_ticket_id TEXT,
      customer_id TEXT,
      customer_name TEXT,
      customer_address TEXT,
      issue_date TEXT,
      due_date TEXT,
      line_items TEXT,
      subtotal REAL,
      tax_rate REAL,
      tax_amount REAL,
      total_amount REAL,
      amount_paid REAL,
      payment_history TEXT,
      status TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS purchase_orders (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      vendor TEXT,
      status TEXT
    );

    CREATE TABLE IF NOT EXISTS reassignment_requests (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      ticket_id TEXT,
      from_user TEXT,
      to_user TEXT,
      reason TEXT,
      status TEXT
    );

    CREATE TABLE IF NOT EXISTS shop_assets (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      asset_name TEXT,
      barcode TEXT,
      category TEXT,
      brand TEXT,
      model TEXT,
      serial_number TEXT,
      purchase_date TEXT,
      purchase_price REAL,
      current_value REAL,
      condition TEXT,
      location TEXT,
      assigned_to TEXT,
      status TEXT,
      last_maintenance TEXT,
      next_maintenance TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      email TEXT,
      full_name TEXT,
      role TEXT,
      password_hash TEXT,
      permissions TEXT
    );

    CREATE TABLE IF NOT EXISTS repair_logs (
      id TEXT PRIMARY KEY,
      created_date TEXT,
      repair_ticket_id TEXT,
      action_type TEXT,
      description TEXT,
      technician_name TEXT,
      technician_email TEXT,
      old_status TEXT,
      new_status TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      hourly_rate REAL,
      company_name TEXT,
      company_address TEXT,
      company_phone TEXT,
      company_email TEXT,
      company_logo_url TEXT,
      default_hourly_rate REAL,
      default_tax_rate REAL,
      default_invoice_due_days INTEGER,
      invoice_terms TEXT
    );
  `)

  // ensure users table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(users)').all()
    const colNames = new Set(cols.map(c => c.name))
    if (!colNames.has('created_date')) {
      db.prepare('ALTER TABLE users ADD COLUMN created_date TEXT').run()
    }
    if (!colNames.has('permissions')) {
      db.prepare('ALTER TABLE users ADD COLUMN permissions TEXT').run()
    }
    if (!colNames.has('password_hash')) {
      db.prepare('ALTER TABLE users ADD COLUMN password_hash TEXT').run()
    }
  } catch (e) {
    // ignore migration errors
  }

  // ensure shop_assets table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(shop_assets)').all()
    const colNames = new Set(cols.map(c => c.name))
    const newColumns = [
      'asset_name', 'barcode', 'category', 'brand', 'model', 'serial_number',
      'purchase_date', 'purchase_price', 'current_value', 'condition',
      'location', 'assigned_to', 'status', 'last_maintenance', 'next_maintenance', 'notes'
    ]
    for (const colName of newColumns) {
      if (!colNames.has(colName)) {
        const colType = colName.includes('price') || colName.includes('value') ? 'REAL' : 'TEXT'
        db.prepare(`ALTER TABLE shop_assets ADD COLUMN ${colName} ${colType}`).run()
      }
    }
  } catch (e) {
    // ignore migration errors
  }
  
  // ensure customers table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(customers)').all()
    const colNames = new Set(cols.map(c => c.name))
    const newColumns = ['notes']
    for (const colName of newColumns) {
      if (!colNames.has(colName)) {
        db.prepare(`ALTER TABLE customers ADD COLUMN ${colName} TEXT`).run()
      }
    }
  } catch (e) {
    // ignore migration errors
  }
  
  // ensure inventory_items table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(inventory_items)').all()
    const colNames = new Set(cols.map(c => c.name))
    const newColumns = [
      'part_name', 'part_number', 'category', 'location', 'supplier', 
      'cost_per_unit', 'sale_price', 'notes'
    ]
    for (const colName of newColumns) {
      if (!colNames.has(colName)) {
        const colType = colName.includes('price') || colName.includes('cost') ? 'REAL' : 'TEXT'
        db.prepare(`ALTER TABLE inventory_items ADD COLUMN ${colName} ${colType}`).run()
      }
    }
    // Handle legacy name/sku columns
    if (colNames.has('name') && !colNames.has('part_name')) {
      db.prepare('ALTER TABLE inventory_items ADD COLUMN part_name TEXT').run()
      db.prepare('UPDATE inventory_items SET part_name = name').run()
    }
    if (colNames.has('sku') && !colNames.has('part_number')) {
      db.prepare('ALTER TABLE inventory_items ADD COLUMN part_number TEXT').run()
      db.prepare('UPDATE inventory_items SET part_number = sku').run()
    }
    if (colNames.has('price') && !colNames.has('sale_price')) {
      db.prepare('ALTER TABLE inventory_items ADD COLUMN sale_price REAL').run()
      db.prepare('UPDATE inventory_items SET sale_price = price').run()
    }
  } catch (e) {
    // ignore migration errors
  }

  // ensure repair_tickets table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(repair_tickets)').all()
    const colNames = new Set(cols.map(c => c.name))
    if (!colNames.has('parts_used')) {
      db.prepare('ALTER TABLE repair_tickets ADD COLUMN parts_used TEXT').run()
    }
    if (!colNames.has('invoice_id')) {
      db.prepare('ALTER TABLE repair_tickets ADD COLUMN invoice_id TEXT').run()
    }
    if (!colNames.has('labor_entries')) {
      db.prepare('ALTER TABLE repair_tickets ADD COLUMN labor_entries TEXT').run()
    }
    if (!colNames.has('customer_email')) {
      db.prepare('ALTER TABLE repair_tickets ADD COLUMN customer_email TEXT').run()
    }
  } catch (e) {
    // ignore migration errors
  }

  // ensure invoices table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(invoices)').all()
    const colNames = new Set(cols.map(c => c.name))
    const newColumns = [
      'invoice_number', 'repair_ticket_id', 'customer_id', 'customer_name', 
      'customer_address', 'issue_date', 'due_date', 'line_items', 'subtotal',
      'tax_rate', 'tax_amount', 'total_amount', 'amount_paid', 'payment_history', 'notes'
    ]
    for (const colName of newColumns) {
      if (!colNames.has(colName)) {
        const colType = colName.includes('amount') || colName.includes('rate') || colName.includes('subtotal') || colName.includes('total') ? 'REAL' : 'TEXT'
        db.prepare(`ALTER TABLE invoices ADD COLUMN ${colName} ${colType}`).run()
      }
    }
  } catch (e) {
    // ignore migration errors
  }

  // backfill missing values
  try {
    const now = new Date().toISOString()
    db.prepare("UPDATE users SET created_date = COALESCE(created_date, ?) ").run(now)
    // normalize legacy role 'tech' -> 'user'
    db.prepare("UPDATE users SET role = 'user' WHERE role = 'tech'").run()
    // default permissions if null
    db.prepare("UPDATE users SET permissions = COALESCE(permissions, ?) ").run(JSON.stringify(["Dashboard","MyWork"]))
    // default password if missing (hash of 'password')
    const rows = db.prepare('SELECT id, password_hash FROM users').all()
    for (const r of rows) {
      if (!r.password_hash) {
        // lightweight seeded placeholder, real hashing done in API
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run('seeded:simple:password', r.id)
      }
    }
    // ensure at least one admin has password '1234'
    const admin = db.prepare("SELECT id, password_hash FROM users WHERE role = 'admin' ORDER BY created_date ASC LIMIT 1").get()
    if (admin) {
      const salt = crypto.randomBytes(16).toString('hex')
      const hash = crypto.pbkdf2Sync('1234', salt, 100000, 64, 'sha512').toString('hex')
      const ph = `pbkdf2$sha512$100000$${salt}$${hash}`
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(ph, admin.id)
    }
  } catch (e) {
    // ignore backfill errors
  }

  // ensure settings table has expected columns (backfill for older DBs)
  try {
    const cols = db.prepare('PRAGMA table_info(settings)').all()
    const colNames = new Set(cols.map(c => c.name))
    const newColumns = [
      'company_name', 'company_address', 'company_phone', 'company_email', 
      'company_logo_url', 'default_hourly_rate', 'default_tax_rate', 
      'default_invoice_due_days', 'invoice_terms', 'default_flat_rate', 
      'default_diagnostics_rate'
    ]
    for (const colName of newColumns) {
      if (!colNames.has(colName)) {
        const colType = colName.includes('rate') || colName.includes('days') ? 
          (colName.includes('days') ? 'INTEGER' : 'REAL') : 'TEXT'
        db.prepare(`ALTER TABLE settings ADD COLUMN ${colName} ${colType}`).run()
      }
    }
  } catch (e) {
    // ignore migration errors
  }

  // seed minimal data if empty
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  if (userCount === 0) {
    const now = new Date().toISOString()
    const saltAdmin = crypto.randomBytes(16).toString('hex')
    const hashAdmin = crypto.pbkdf2Sync('1234', saltAdmin, 100000, 64, 'sha512').toString('hex')
    const adminPH = `pbkdf2$sha512$100000$${saltAdmin}$${hashAdmin}`
    db.prepare('INSERT INTO users (id, created_date, email, full_name, role, password_hash, permissions) VALUES (?, ?, ?, ?, ?, ?, ?)').run('u-1', now, '', 'Tech User', 'user', 'seeded:simple:password', JSON.stringify(["Dashboard","MyWork"]))
    db.prepare('INSERT INTO users (id, created_date, email, full_name, role, password_hash, permissions) VALUES (?, ?, ?, ?, ?, ?, ?)').run('u-2', now, '', 'Admin User', 'admin', adminPH, JSON.stringify(["Dashboard","MyWork","Repairs","Customers","Inventory","Invoices","Users","Settings"]))
  }
  const settingsCount = db.prepare('SELECT COUNT(*) AS c FROM settings').get().c
  if (settingsCount === 0) {
    db.prepare('INSERT INTO settings (id, hourly_rate) VALUES (1, ?)').run(75)
  }
}

export function makeCrud(table) {
  const list = (orderBy, limit) => {
    let sql = `SELECT * FROM ${table}`
    if (orderBy) {
      const desc = orderBy.startsWith('-')
      const key = desc ? orderBy.slice(1) : orderBy
      sql += ` ORDER BY ${key} ${desc ? 'DESC' : 'ASC'}`
    }
    if (limit) {
      sql += ` LIMIT ${Number(limit)}`
    }
    return db.prepare(sql).all()
  }
  const get = (id) => db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id)
  const create = (item) => {
    const keys = Object.keys(item)
    const cols = keys.join(',')
    const placeholders = keys.map(() => '?').join(',')
    const stmt = db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${placeholders})`)
    stmt.run(...keys.map(k => item[k]))
    return item
  }
  const update = (id, partial) => {
    const keys = Object.keys(partial)
    if (keys.length === 0) return get(id)
    const sets = keys.map(k => `${k} = ?`).join(', ')
    const stmt = db.prepare(`UPDATE ${table} SET ${sets} WHERE id = ?`)
    stmt.run(...keys.map(k => partial[k]), id)
    return get(id)
  }
  const remove = (id) => {
    const item = get(id)
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id)
    return item
  }
  return { list, get, create, update, remove }
}


