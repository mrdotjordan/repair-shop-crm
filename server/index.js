import express from 'express'
import cors from 'cors'
import { randomUUID } from 'crypto'
import { db, initSchema, makeCrud } from './db.js'
import crypto from 'crypto'
import path from 'path'
import { fileURLToPath } from 'url'
import multer from 'multer'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const port = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'))
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'), false)
    }
  }
})

// Serve static files from the built frontend
app.use(express.static(path.join(__dirname, 'public')))

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// API routes

// Initialize SQLite schema and seed data
initSchema()

function sortBy(items, orderBy) {
  if (!orderBy) return items
  const desc = orderBy.startsWith('-')
  const key = desc ? orderBy.slice(1) : orderBy
  return [...items].sort((a, b) => {
    const av = a[key]
    const bv = b[key]
    if (av === bv) return 0
    if (av == null) return 1
    if (bv == null) return -1
    return desc ? (av < bv ? 1 : -1) : (av < bv ? -1 : 1)
  })
}

function paginate(items, limit) {
  if (!limit) return items
  const n = Number(limit)
  return items.slice(0, Number.isFinite(n) ? n : items.length)
}

// Helpers to create generic CRUD routes
function registerCrud(name, table) {
  const base = `/api/${name}`

  const crud = makeCrud(table)

  app.get(base, (req, res) => {
    const { orderBy, limit } = req.query
    const items = crud.list(orderBy, limit)
    
    // Special handling for repair tickets - convert parts_used JSON string back to array
    if (table === 'repair_tickets') {
      items.forEach(item => {
        if (item.parts_used) {
          try {
            item.parts_used = JSON.parse(item.parts_used)
          } catch (e) {
            item.parts_used = []
          }
        }
      })
    }
    
    // Special handling for invoices - convert JSON strings back to objects/arrays
    if (table === 'invoices') {
      items.forEach(item => {
        if (item.line_items) {
          try {
            item.line_items = JSON.parse(item.line_items)
          } catch (e) {
            item.line_items = []
          }
        }
        if (item.payment_history) {
          try {
            item.payment_history = JSON.parse(item.payment_history)
          } catch (e) {
            item.payment_history = []
          }
        }
      })
    }
    
    res.json(items)
  })

  app.get(`${base}/:id`, (req, res) => {
    const item = crud.get(req.params.id)
    if (!item) return res.status(404).json({ error: 'Not found' })
    
    // Special handling for repair tickets - convert parts_used JSON string back to array
    if (table === 'repair_tickets' && item.parts_used) {
      try {
        item.parts_used = JSON.parse(item.parts_used)
      } catch (e) {
        item.parts_used = []
      }
    }
    
    // Special handling for invoices - convert JSON strings back to objects/arrays
    if (table === 'invoices') {
      if (item.line_items) {
        try {
          item.line_items = JSON.parse(item.line_items)
        } catch (e) {
          item.line_items = []
        }
      }
      if (item.payment_history) {
        try {
          item.payment_history = JSON.parse(item.payment_history)
        } catch (e) {
          item.payment_history = []
        }
      }
    }
    
    res.json(item)
  })

  app.post(base, (req, res) => {
    const now = new Date().toISOString()
    const item = { id: randomUUID(), created_date: now, ...req.body }
    
    // Special handling for repair tickets - convert parts_used array to JSON string
    if (table === 'repair_tickets' && item.parts_used) {
      item.parts_used = JSON.stringify(item.parts_used)
    }
    
    // Special handling for invoices - convert arrays/objects to JSON strings
    if (table === 'invoices') {
      if (item.line_items) {
        item.line_items = JSON.stringify(item.line_items)
      }
      if (item.payment_history) {
        item.payment_history = JSON.stringify(item.payment_history)
      }
    }
    
    const saved = crud.create(item)
    res.status(201).json(saved)
  })

  app.put(`${base}/:id`, (req, res) => {
    const updateData = { ...req.body }
    
    // Special handling for repair tickets - convert parts_used array to JSON string
    if (table === 'repair_tickets' && updateData.parts_used) {
      updateData.parts_used = JSON.stringify(updateData.parts_used)
    }
    
    // Special handling for invoices - convert arrays/objects to JSON strings
    if (table === 'invoices') {
      if (updateData.line_items) {
        updateData.line_items = JSON.stringify(updateData.line_items)
      }
      if (updateData.payment_history) {
        updateData.payment_history = JSON.stringify(updateData.payment_history)
      }
    }
    
    const updated = crud.update(req.params.id, updateData)
    if (!updated) return res.status(404).json({ error: 'Not found' })
    res.json(updated)
  })

  app.delete(`${base}/:id`, (req, res) => {
    const removed = crud.remove(req.params.id)
    if (!removed) return res.status(404).json({ error: 'Not found' })
    res.json(removed)
  })
}

// Register entity routes
registerCrud('customers', 'customers')
registerCrud('repair-tickets', 'repair_tickets')
registerCrud('repair-logs', 'repair_logs')
registerCrud('inventory-items', 'inventory_items')
registerCrud('invoices', 'invoices')
registerCrud('purchase-orders', 'purchase_orders')
registerCrud('reassignment-requests', 'reassignment_requests')
registerCrud('shop-assets', 'shop_assets')

// Settings (single resource row id=1)
app.get('/api/settings', (_req, res) => {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get()
  // Return as array for list() compatibility
  res.json(row ? [row] : [{ 
    hourly_rate: 75,
    company_name: "",
    company_address: "",
    company_phone: "",
    company_email: "",
    company_logo_url: "",
    default_hourly_rate: 75,
    default_tax_rate: 0,
    default_invoice_due_days: 30,
    invoice_terms: ""
  }])
})
app.put('/api/settings', (req, res) => {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get()
  if (!row) {
    // Insert new settings with all fields
    const {
      hourly_rate = 75,
      company_name = "",
      company_address = "",
      company_phone = "",
      company_email = "",
      company_logo_url = "",
      default_hourly_rate = 75,
      default_tax_rate = 0,
      default_invoice_due_days = 30,
      invoice_terms = ""
    } = req.body
    
    db.prepare(`
      INSERT INTO settings (
        id, hourly_rate, company_name, company_address, company_phone, 
        company_email, company_logo_url, default_hourly_rate, 
        default_tax_rate, default_invoice_due_days, invoice_terms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1, hourly_rate, company_name, company_address, company_phone,
      company_email, company_logo_url, default_hourly_rate,
      default_tax_rate, default_invoice_due_days, invoice_terms
    )
  } else {
    // Update existing settings
    const updates = { ...req.body }
    const keys = Object.keys(updates)
    if (keys.length > 0) {
      const sets = keys.map(k => `${k} = ?`).join(', ')
      db.prepare(`UPDATE settings SET ${sets} WHERE id = 1`).run(...keys.map(k => updates[k]))
    }
  }
  const updated = db.prepare('SELECT * FROM settings WHERE id = 1').get()
  res.json(updated)
})

// File upload endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }
    
    const fileUrl = `/uploads/${req.file.filename}`
    res.json({ 
      success: true, 
      file_url: fileUrl,
      filename: req.file.filename,
      originalname: req.file.originalname,
      size: req.file.size
    })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ error: 'Upload failed: ' + error.message })
  }
})

// Users
app.get('/api/users', (_req, res) => {
  const rows = db.prepare('SELECT * FROM users').all()
  const normalized = rows.map(u => ({
    ...u,
    permissions: u.permissions ? JSON.parse(u.permissions) : undefined,
  }))
  res.json(normalized)
})
app.get('/api/users/me', (req, res) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No auth token provided' })
  }
  
  try {
    const token = authHeader.substring(7) // Remove 'Bearer ' prefix
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString())
    const userId = decoded.userId
    
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
    if (!row) return res.status(404).json({ error: 'User not found' })
    
    const normalized = { ...row, permissions: row.permissions ? JSON.parse(row.permissions) : undefined }
    res.json(normalized)
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' })
  }
})
app.post('/api/users', (req, res) => {
  const id = randomUUID()
  const now = new Date().toISOString()
  const { email, full_name, role = 'user', permissions, password } = req.body
  const perms = permissions ? JSON.stringify(permissions) : JSON.stringify(["Dashboard","MyWork"])
  // hash password if provided
  let password_hash = null
  if (password) {
    const salt = crypto.randomBytes(16).toString('hex')
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
    password_hash = `pbkdf2$sha512$100000$${salt}$${hash}`
  }
  db.prepare('INSERT INTO users (id, created_date, email, full_name, role, password_hash, permissions) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, now, email ?? '', full_name ?? '', role, password_hash ?? 'seeded:simple:password', perms)
  const saved = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  const { password_hash: _ph, ...rest } = saved
  const normalized = { ...rest, permissions: saved.permissions ? JSON.parse(saved.permissions) : undefined }
  res.status(201).json(normalized)
})
app.put('/api/users/:id', (req, res) => {
  const id = req.params.id
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ error: 'Not found' })
  const updates = { ...req.body }
  if (updates.permissions) {
    updates.permissions = JSON.stringify(updates.permissions)
  }
  if (updates.password) {
    const salt = crypto.randomBytes(16).toString('hex')
    const hash = crypto.pbkdf2Sync(updates.password, salt, 100000, 64, 'sha512').toString('hex')
    updates.password_hash = `pbkdf2$sha512$100000$${salt}$${hash}`
    delete updates.password
  }
  const keys = Object.keys(updates)
  if (keys.length > 0) {
    const sets = keys.map(k => `${k} = ?`).join(', ')
    db.prepare(`UPDATE users SET ${sets} WHERE id = ?`).run(...keys.map(k => updates[k]), id)
  }
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  const { password_hash: _ph2, ...rest } = updated
  const normalized = { ...rest, permissions: updated.permissions ? JSON.parse(updated.permissions) : undefined }
  res.json(normalized)
})
app.delete('/api/users/:id', (req, res) => {
  const id = req.params.id
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ error: 'Not found' })
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
  res.json({ id })
})

// Auth - login (by full_name) with password
app.post('/api/login', (req, res) => {
  const { username, password } = req.body
  console.log('Login attempt:', { username, password: password ? '***' : 'missing' })
  if (!username || !password) return res.status(400).json({ error: 'Missing credentials' })
  const name = String(username).trim()
  console.log('Looking for user with name:', name)
  let user = db.prepare('SELECT * FROM users WHERE lower(full_name) = lower(?)').get(name)
  console.log('Found user by name:', user ? user.full_name : 'none')
  if (!user && name.toLowerCase() === 'admin') {
    user = db.prepare("SELECT * FROM users WHERE role = 'admin' ORDER BY created_date ASC LIMIT 1").get()
    console.log('Found admin user:', user ? user.full_name : 'none')
  }
  if (!user || !user.password_hash) {
    console.log('No user or password hash found')
    return res.status(401).json({ error: 'Invalid credentials' })
  }
  console.log('User password_hash:', user.password_hash)
  console.log('Hash length:', user.password_hash.length)
  
  // Handle simple seeded password
  if (user.password_hash === 'seeded:simple:password' && password === 'password') {
    console.log('Simple password match')
  } else {
    const parts = user.password_hash.split('$')
    console.log('Hash parts count:', parts.length)
    if (parts.length !== 5 || parts[0] !== 'pbkdf2') {
      console.log('Invalid hash format')
      return res.status(401).json({ error: 'Invalid credentials' })
    }
    const [, algo, iterStr, salt, storedHash] = parts
    const iterations = parseInt(iterStr, 10)
    const calc = crypto.pbkdf2Sync(password, salt, iterations, 64, algo).toString('hex')
    console.log('Password match:', calc === storedHash)
    if (calc !== storedHash) return res.status(401).json({ error: 'Invalid credentials' })
  }
  const { password_hash: _ph, ...safe } = user
  console.log('Login successful for:', safe.full_name)
  // Create a simple token that includes the user ID
  const token = Buffer.from(JSON.stringify({ userId: user.id, role: user.role })).toString('base64')
  res.json({ user: safe, token })
})

// Catch-all handler: send back React's index.html file for client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'public/index.html'))
})

app.listen(port, () => {
  console.log(`[local-api] listening on http://localhost:${port}`)
})


