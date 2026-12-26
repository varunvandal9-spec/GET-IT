const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { categoriesData, generateProductsList } = require('./productsData');

const dbPath = path.join(__dirname, '..', 'getit.db');
const schemaPath = path.join(__dirname, '..', 'schema', 'schema.sql');

console.log('--- Initializing GET IT Database ---');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 1. Run Schema DDL
const schemaSql = fs.readFileSync(schemaPath, 'utf8');
db.exec(schemaSql);
console.log('✓ Database schema created successfully.');

// 2. Clear old demo data for clean state
db.exec(`
  DELETE FROM notifications;
  DELETE FROM delivery_assignments;
  DELETE FROM order_items;
  DELETE FROM orders;
  DELETE FROM cart_items;
  DELETE FROM carts;
  DELETE FROM products;
  DELETE FROM categories;
  DELETE FROM addresses;
  DELETE FROM users;
`);
console.log('✓ Cleared previous database records.');

// Password hashes
const salt = bcrypt.genSaltSync(10);
const managerHash = bcrypt.hashSync('manager123', salt);
const workerHash = bcrypt.hashSync('worker123', salt);
const customerHash = bcrypt.hashSync('customer123', salt);

// 3. Insert Users
const insertUser = db.prepare(`
  INSERT INTO users (name, email, phone, password_hash, role, status, avatar)
  VALUES (@name, @email, @phone, @password_hash, @role, @status, @avatar)
`);

const insertUsersTx = db.transaction(() => {
  // Manager
  insertUser.run({
    name: 'Vikram Malhotra',
    email: 'manager@getit.com',
    phone: '+91 98000 11223',
    password_hash: managerHash,
    role: 'manager',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
  });

  // Delivery Workers
  const workers = [
    { name: 'Rajesh Kumar', email: 'worker1@getit.com', phone: '+91 98765 43210' },
    { name: 'Suresh Patel', email: 'worker2@getit.com', phone: '+91 98765 43211' },
    { name: 'Amit Sharma', email: 'worker3@getit.com', phone: '+91 98765 43212' },
    { name: 'Pooja Verma', email: 'worker4@getit.com', phone: '+91 98765 43213' }
  ];
  for (const w of workers) {
    insertUser.run({
      name: w.name,
      email: w.email,
      phone: w.phone,
      password_hash: workerHash,
      role: 'delivery_worker',
      status: 'active',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
    });
  }

  // Customers
  const customers = [
    { name: 'Rahul Sharma', email: 'rahul@example.com', phone: '+91 98112 23344' },
    { name: 'Priya Nair', email: 'priya@example.com', phone: '+91 98223 34455' },
    { name: 'Varun Kapoor', email: 'varun@example.com', phone: '+91 98334 45566' },
    { name: 'Ananya Gupta', email: 'ananya@example.com', phone: '+91 98445 56677' }
  ];
  for (const c of customers) {
    insertUser.run({
      name: c.name,
      email: c.email,
      phone: c.phone,
      password_hash: customerHash,
      role: 'customer',
      status: 'active',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'
    });
  }
});
insertUsersTx();
console.log('✓ Users created (Manager, 4 Delivery Workers, 4 Customers).');

// 4. Insert Customer Addresses
const insertAddress = db.prepare(`
  INSERT INTO addresses (user_id, house_number, street, area, city, state, postal_code, country, landmark, delivery_instructions, is_default)
  VALUES (@user_id, @house_number, @street, @area, @city, @state, @postal_code, @country, @landmark, @delivery_instructions, @is_default)
`);

const customersList = db.prepare(`SELECT id, name FROM users WHERE role = 'customer'`).all();
const sampleAddresses = [
  {
    house_number: "Flat 402, Sunshine Heights",
    street: "100 Feet Road",
    area: "Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560038",
    landmark: "Opposite Metro Pillar 128",
    delivery_instructions: "Please leave package with security guard if unavailable."
  },
  {
    house_number: "Villa 12, Palm Meadows",
    street: "Airport Road",
    area: "Viman Nagar",
    city: "Pune",
    state: "Maharashtra",
    postal_code: "411014",
    landmark: "Near Symbiosis Campus",
    delivery_instructions: "Ring door bell twice. Gate code is #4092."
  },
  {
    house_number: "B-204, Royal Palms",
    street: "MG Road Extension",
    area: "Cyber City",
    city: "Gurugram",
    state: "Haryana",
    postal_code: "122002",
    landmark: "Behind DLF Phase 2",
    delivery_instructions: "Call on arrival. Elevator under maintenance."
  },
  {
    house_number: "Plot 88, Jubilee Hills",
    street: "Road Number 36",
    area: "Jubilee Hills",
    city: "Hyderabad",
    state: "Telangana",
    postal_code: "500033",
    landmark: "Next to Blue Fox Restaurant",
    delivery_instructions: "Deliver to front reception desk."
  }
];

const insertAddressesTx = db.transaction(() => {
  customersList.forEach((cust, idx) => {
    const addr = sampleAddresses[idx % sampleAddresses.length];
    insertAddress.run({
      user_id: cust.id,
      house_number: addr.house_number,
      street: addr.street,
      area: addr.area,
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      country: 'India',
      landmark: addr.landmark,
      delivery_instructions: addr.delivery_instructions,
      is_default: 1
    });

    // Create a persistent cart for each customer
    db.prepare(`INSERT INTO carts (user_id) VALUES (?)`).run(cust.id);
  });
});
insertAddressesTx();
console.log('✓ Customer addresses and initial carts created.');

// 5. Insert Categories
const insertCategory = db.prepare(`
  INSERT INTO categories (name, slug, description, image, icon)
  VALUES (@name, @slug, @description, @image, @icon)
`);

const insertCategoriesTx = db.transaction(() => {
  for (const cat of categoriesData) {
    insertCategory.run(cat);
  }
});
insertCategoriesTx();
const insertedCategories = db.prepare(`SELECT id, name, slug FROM categories`).all();
console.log(`✓ Seeded ${insertedCategories.length} product categories.`);

// 6. Generate & Insert 1000+ Products
const allProducts = generateProductsList(insertedCategories);
const insertProduct = db.prepare(`
  INSERT INTO products (name, slug, description, category_id, brand, price, discount, final_price, image, stock_quantity, rating, review_count, status)
  VALUES (@name, @slug, @description, @category_id, @brand, @price, @discount, @final_price, @image, @stock_quantity, @rating, @review_count, @status)
`);

const insertProductsTx = db.transaction((prods) => {
  for (const p of prods) {
    insertProduct.run(p);
  }
});
insertProductsTx(allProducts);
const productCount = db.prepare(`SELECT COUNT(*) as count FROM products`).get().count;
console.log(`✓ Seeded ${productCount} realistic products in the database!`);

// 7. Seed Initial Sample Orders & Deliveries
const allDbProducts = db.prepare(`SELECT id, name, brand, final_price, image FROM products LIMIT 30`).all();
const workersList = db.prepare(`SELECT id, name FROM users WHERE role = 'delivery_worker'`).all();
const managerUser = db.prepare(`SELECT id FROM users WHERE role = 'manager' LIMIT 1`).get();
const addressesList = db.prepare(`SELECT * FROM addresses`).all();

const insertOrder = db.prepare(`
  INSERT INTO orders (
    order_number, customer_id, delivery_worker_id, address_id,
    shipping_name, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_postal_code, shipping_landmark, delivery_instructions,
    subtotal, discount, delivery_fee, total_amount, payment_method, payment_status, order_status, special_notes, created_at
  ) VALUES (
    @order_number, @customer_id, @delivery_worker_id, @address_id,
    @shipping_name, @shipping_phone, @shipping_address, @shipping_city, @shipping_state, @shipping_postal_code, @shipping_landmark, @delivery_instructions,
    @subtotal, @discount, @delivery_fee, @total_amount, @payment_method, @payment_status, @order_status, @special_notes, @created_at
  )
`);

const insertOrderItem = db.prepare(`
  INSERT INTO order_items (order_id, product_id, product_name, product_image, brand, price, quantity, subtotal)
  VALUES (@order_id, @product_id, @product_name, @product_image, @brand, @price, @quantity, @subtotal)
`);

const insertDeliveryAssignment = db.prepare(`
  INSERT INTO delivery_assignments (
    order_id, delivery_worker_id, assigned_by, assigned_at, picked_up_at, out_for_delivery_at, delivered_at, delivery_status
  ) VALUES (
    @order_id, @delivery_worker_id, @assigned_by, @assigned_at, @picked_up_at, @out_for_delivery_at, @delivered_at, @delivery_status
  )
`);

const insertNotification = db.prepare(`
  INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read, created_at)
  VALUES (@user_id, @role, @order_id, @title, @message, @type, @is_read, @created_at)
`);

const sampleOrdersConfig = [
  {
    order_number: 'GET-20260816-00101',
    customerIdx: 0,
    workerIdx: 0,
    status: 'Delivered',
    payment_method: 'online',
    payment_status: 'completed',
    created_at: '2026-08-15 10:30:00',
    itemCount: 2
  },
  {
    order_number: 'GET-20260816-00102',
    customerIdx: 1,
    workerIdx: 1,
    status: 'Out for Delivery',
    payment_method: 'cod',
    payment_status: 'pending',
    created_at: '2026-08-16 09:15:00',
    itemCount: 1
  },
  {
    order_number: 'GET-20260816-00103',
    customerIdx: 2,
    workerIdx: 0,
    status: 'Assigned to Delivery Worker',
    payment_method: 'online',
    payment_status: 'completed',
    created_at: '2026-08-16 14:00:00',
    itemCount: 3
  },
  {
    order_number: 'GET-20260816-00104',
    customerIdx: 3,
    workerIdx: null,
    status: 'Order Placed',
    payment_method: 'cod',
    payment_status: 'pending',
    created_at: '2026-08-16 18:45:00',
    itemCount: 1
  }
];

const seedOrdersTx = db.transaction(() => {
  sampleOrdersConfig.forEach((cfg, idx) => {
    const cust = customersList[cfg.customerIdx];
    const addr = addressesList[cfg.customerIdx];
    const worker = cfg.workerIdx !== null ? workersList[cfg.workerIdx] : null;

    let subtotal = 0;
    const selectedProds = allDbProducts.slice(idx * 2, idx * 2 + cfg.itemCount);
    selectedProds.forEach(p => {
      subtotal += p.final_price;
    });

    const discount = Math.round(subtotal * 0.05);
    const deliveryFee = subtotal > 1000 ? 0 : 50;
    const totalAmount = subtotal - discount + deliveryFee;

    const res = insertOrder.run({
      order_number: cfg.order_number,
      customer_id: cust.id,
      delivery_worker_id: worker ? worker.id : null,
      address_id: addr.id,
      shipping_name: cust.name,
      shipping_phone: cust.phone || '+91 98000 00000',
      shipping_address: `${addr.house_number}, ${addr.street}, ${addr.area}`,
      shipping_city: addr.city,
      shipping_state: addr.state,
      shipping_postal_code: addr.postal_code,
      shipping_landmark: addr.landmark,
      delivery_instructions: addr.delivery_instructions,
      subtotal,
      discount,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      payment_method: cfg.payment_method,
      payment_status: cfg.payment_status,
      order_status: cfg.status,
      special_notes: 'Priority dispatch requested.',
      created_at: cfg.created_at
    });

    const orderId = res.lastInsertRowid;

    // Order items
    selectedProds.forEach(p => {
      insertOrderItem.run({
        order_id: orderId,
        product_id: p.id,
        product_name: p.name,
        product_image: p.image,
        brand: p.brand,
        price: p.final_price,
        quantity: 1,
        subtotal: p.final_price
      });
    });

    // Delivery assignment
    if (worker) {
      insertDeliveryAssignment.run({
        order_id: orderId,
        delivery_worker_id: worker.id,
        assigned_by: managerUser.id,
        assigned_at: cfg.created_at,
        picked_up_at: cfg.status === 'Out for Delivery' || cfg.status === 'Delivered' ? cfg.created_at : null,
        out_for_delivery_at: cfg.status === 'Out for Delivery' || cfg.status === 'Delivered' ? cfg.created_at : null,
        delivered_at: cfg.status === 'Delivered' ? '2026-08-15 16:30:00' : null,
        delivery_status: cfg.status
      });

      // Notification to worker
      insertNotification.run({
        user_id: worker.id,
        role: 'delivery_worker',
        order_id: orderId,
        title: 'New Delivery Assigned',
        message: `You have been assigned Order ${cfg.order_number} for delivery to ${cust.name}.`,
        type: 'order_assigned',
        is_read: 0,
        created_at: cfg.created_at
      });
    }

    // Notification to Customer
    insertNotification.run({
      user_id: cust.id,
      role: 'customer',
      order_id: orderId,
      title: `Order Status: ${cfg.status}`,
      message: `Your order ${cfg.order_number} is currently ${cfg.status}.`,
      type: 'order_status',
      is_read: 0,
      created_at: cfg.created_at
    });

    // Notification to Manager
    insertNotification.run({
      user_id: managerUser.id,
      role: 'manager',
      order_id: orderId,
      title: 'Order Received',
      message: `Order ${cfg.order_number} was placed by ${cust.name} for ₹${totalAmount.toLocaleString('en-IN')}.`,
      type: 'order_placed',
      is_read: 0,
      created_at: cfg.created_at
    });
  });
});
seedOrdersTx();
console.log('✓ Initial orders, delivery assignments, and notifications seeded.');

console.log('======================================================');
console.log('  GET IT DATABASE SEEDED SUCCESSFULLY!');
console.log('======================================================');
console.log('Demo Credentials:');
console.log('  Company Manager: manager@getit.com / manager123');
console.log('  Delivery Worker: worker1@getit.com / worker123');
console.log('  Customer:        rahul@example.com / customer123');
console.log('======================================================');

db.close();
