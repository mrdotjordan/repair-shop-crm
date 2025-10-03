const Database = require('better-sqlite3');
const db = new Database('./server/data/app.db');

console.log('All tables:');
const tables = db.prepare('SELECT name FROM sqlite_master WHERE type="table"').all();
console.log(tables.map(t => t.name));

console.log('\nCustomers table:');
const customers = db.prepare('SELECT * FROM customers').all();
console.log('Total customers:', customers.length);
console.log(customers);

console.log('\nUsers table:');
const users = db.prepare('SELECT * FROM users').all();
console.log('Total users:', users.length);
console.log(users);

db.close();
