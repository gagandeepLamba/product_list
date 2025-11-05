const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 5001;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000'
}));
app.use(express.json());

// Initialize SQLite database
const dbPath = path.join(__dirname, 'products.db');
const db = new Database(dbPath);

// Create products table if it doesn't exist
const createTable = () => {
  // Check if the table exists and has the old schema
  const tableInfo = db.prepare("PRAGMA table_info(products)").all();

  // If table doesn't exist or has old schema, create new schema
  if (tableInfo.length === 0 || tableInfo.some(col => col.name === 'stock_status')) {
    // If old table exists, rename it
    if (tableInfo.length > 0) {
      db.exec("ALTER TABLE products RENAME TO products_old");
    }

    // Create new table with stock_quantity
    db.exec(`
      CREATE TABLE products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        category TEXT NOT NULL,
        stock_quantity INTEGER DEFAULT 0
      )
    `);

    // If old table existed, migrate data
    if (tableInfo.length > 0) {
      const oldProducts = db.prepare("SELECT * FROM products_old").all();
      const insertStmt = db.prepare(`
        INSERT INTO products (id, name, price, category, stock_quantity)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const product of oldProducts) {
        // Convert stock_status to stock_quantity
        let stockQuantity = 0;
        if (product.stock_status === 'In Stock') {
          // For demo purposes, assign a random quantity
          stockQuantity = Math.floor(Math.random() * 50) + 1;
        }

        insertStmt.run(
          product.id,
          product.name,
          product.price,
          product.category,
          stockQuantity
        );
      }

      // Drop old table
      db.exec("DROP TABLE products_old");
    }
  }
};

// Seed the database with sample products
const seedDatabase = () => {
  const count = db.prepare('SELECT COUNT(*) as count FROM products').get().count;

  if (count === 0) {
    const insertStmt = db.prepare(`
      INSERT INTO products (name, price, category, stock_quantity)
      VALUES (?, ?, ?, ?)
    `);

    const sampleProducts = [
      { name: 'Wireless Headphones', price: 99.99, category: 'Electronics', stock_quantity: 15 },
      { name: 'Running Shoes', price: 79.95, category: 'Footwear', stock_quantity: 8 },
      { name: 'Coffee Maker', price: 49.99, category: 'Home Appliances', stock_quantity: 0 },
      { name: 'Desk Lamp', price: 29.99, category: 'Home Decor', stock_quantity: 22 },
      { name: 'Water Bottle', price: 19.99, category: 'Sports', stock_quantity: 30 }
    ];

    // Insert sample products
    for (const product of sampleProducts) {
      insertStmt.run(
        product.name,
        product.price,
        product.category,
        product.stock_quantity
      );
    }

    console.log('Database seeded with sample products');
  }
};

// Basic auth middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Unauthorized: No credentials provided' });
  }

  // Expecting "Basic base64encoded(username:password)"
  const base64Credentials = authHeader.split(' ')[1];
  const credentials = Buffer.from(base64Credentials, 'base64').toString('ascii');
  const [username, password] = credentials.split(':');

  // Simple validation - in production, use proper password hashing
  if (username === 'admin' && password === 'password123') {
    next();
  } else {
    return res.status(401).json({ error: 'Unauthorized: Invalid credentials' });
  }
};

// Login endpoint for admin authentication
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  // Simple validation - in production, use proper password hashing
  if (username === 'admin' && password === 'password123') {
    // In production, you would generate a proper JWT token here
    const token = Buffer.from(`${username}:${password}`).toString('base64');
    res.json({
      message: 'Login successful',
      token: `Basic ${token}`,
      user: { username }
    });
  } else {
    res.status(401).json({ error: 'Invalid username or password' });
  }
});

// Routes

// GET /products - Return all products with pagination and filtering
app.get('/products', (req, res) => {
  try {
    // Query parameters for filtering and pagination
    const { category, page = 1, limit = 10 } = req.query;

    let query = 'SELECT * FROM products';
    const params = [];

    // Filter by category if provided
    if (category && category !== 'all') {
      query += ' WHERE category = ?';
      params.push(category);
    }

    // Add pagination
    const offset = (page - 1) * limit;
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const stmt = db.prepare(query);
    const products = stmt.all(...params);

    // Get total count for pagination info
    let countQuery = 'SELECT COUNT(*) as count FROM products';
    if (category && category !== 'all') {
      countQuery += ' WHERE category = ?';
    }
    const countStmt = db.prepare(countQuery);
    const countResult = category && category !== 'all' ?
      countStmt.get(category) :
      countStmt.get();

    res.json({
      products,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(countResult.count / limit),
        totalProducts: countResult.count,
        hasNext: page < Math.ceil(countResult.count / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /categories - Return all unique categories
app.get('/categories', (req, res) => {
  try {
    const stmt = db.prepare('SELECT DISTINCT category FROM products');
    const categories = stmt.all().map(row => row.category);
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /products - Create a new product
app.post('/products', authenticate, (req, res) => {
  try {
    const { name, price, category, stock_quantity } = req.body;

    // Validate required fields
    if (!name || !price || !category || stock_quantity === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: name, price, category, stock_quantity'
      });
    }

    // Validate price is a number
    if (isNaN(price)) {
      return res.status(400).json({ error: 'Price must be a number' });
    }

    // Validate stock_quantity is a non-negative integer
    if (!Number.isInteger(parseInt(stock_quantity)) || parseInt(stock_quantity) < 0) {
      return res.status(400).json({
        error: 'Stock quantity must be a non-negative integer'
      });
    }

    // Insert new product
    const stmt = db.prepare(`
      INSERT INTO products (name, price, category, stock_quantity)
      VALUES (?, ?, ?, ?)
    `);

    const result = stmt.run(name, price, category, parseInt(stock_quantity));

    // Return the created product
    const newProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json(newProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Initialize database and start server
const startServer = () => {
  try {
    createTable();
    seedDatabase();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
  }
};

startServer();