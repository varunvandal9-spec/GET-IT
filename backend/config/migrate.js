const db = require('./db');

function hasColumn(table, col) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  return cols.some((c) => c.name === col);
}

function getTableSql(table) {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name=?").get(table);
  return row ? row.sql : '';
}

function runMigrations() {
  db.pragma('foreign_keys = OFF');

  try {
    // 1. Rebuild users table if email is NOT NULL or missing verification columns
    const usersSql = getTableSql('users');
    const needsUsersRebuild =
      usersSql &&
      (!hasColumn('users', 'phone_verified') ||
        !hasColumn('users', 'email_verified') ||
        !hasColumn('users', 'firebase_uid') ||
        /email\s+TEXT\s+UNIQUE\s+NOT\s+NULL/i.test(usersSql));

    if (needsUsersRebuild) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE users_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE,
            phone TEXT UNIQUE,
            password_hash TEXT,
            role TEXT CHECK(role IN ('customer', 'manager', 'delivery_worker')) NOT NULL DEFAULT 'customer',
            status TEXT CHECK(status IN ('active', 'inactive')) NOT NULL DEFAULT 'active',
            avatar TEXT,
            email_verified INTEGER NOT NULL DEFAULT 0,
            phone_verified INTEGER NOT NULL DEFAULT 0,
            firebase_uid TEXT UNIQUE,
            last_login_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
        `);

        // Copy existing users cleanly; deduplicate any colliding phones by nulling secondary duplicates
        const existing = db.prepare('SELECT * FROM users ORDER BY id ASC').all();
        const seenPhones = new Set();
        const insertUser = db.prepare(`
          INSERT INTO users_new (
            id, name, email, phone, password_hash, role, status, avatar,
            email_verified, phone_verified, firebase_uid, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, ?, ?)
        `);

        for (const u of existing) {
          let cleanPhone = u.phone ? u.phone.trim() : null;
          if (cleanPhone && seenPhones.has(cleanPhone)) {
            cleanPhone = null;
          }
          if (cleanPhone) seenPhones.add(cleanPhone);

          insertUser.run(
            u.id,
            u.name,
            u.email ? u.email.toLowerCase().trim() : null,
            cleanPhone,
            u.password_hash || null,
            u.role,
            u.status,
            u.avatar || null,
            u.created_at,
            u.updated_at
          );
        }

        db.exec('DROP TABLE users;');
        db.exec('ALTER TABLE users_new RENAME TO users;');
      })();
    }

    // 2. Rebuild orders table if payment_status doesn't allow 'awaiting_payment' or missing Razorpay/coupon cols
    const ordersSql = getTableSql('orders');
    const needsOrdersRebuild =
      ordersSql &&
      (!ordersSql.includes('awaiting_payment') ||
        !hasColumn('orders', 'coupon_code') ||
        !hasColumn('orders', 'coupon_discount') ||
        !hasColumn('orders', 'razorpay_order_id') ||
        !hasColumn('orders', 'razorpay_payment_id'));

    if (needsOrdersRebuild) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE orders_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number TEXT UNIQUE NOT NULL,
            customer_id INTEGER NOT NULL,
            delivery_worker_id INTEGER,
            address_id INTEGER,
            shipping_name TEXT,
            shipping_phone TEXT,
            shipping_address TEXT,
            shipping_city TEXT,
            shipping_state TEXT,
            shipping_postal_code TEXT,
            shipping_landmark TEXT,
            delivery_instructions TEXT,
            subtotal REAL NOT NULL,
            discount REAL DEFAULT 0,
            coupon_code TEXT,
            coupon_discount REAL DEFAULT 0,
            delivery_fee REAL DEFAULT 0,
            total_amount REAL NOT NULL,
            payment_method TEXT CHECK(payment_method IN ('cod', 'online')) NOT NULL DEFAULT 'cod',
            payment_status TEXT CHECK(payment_status IN ('awaiting_payment', 'pending', 'completed', 'failed', 'refunded')) NOT NULL DEFAULT 'pending',
            razorpay_order_id TEXT,
            razorpay_payment_id TEXT,
            order_status TEXT CHECK(order_status IN (
              'Order Placed',
              'Order Confirmed',
              'Assigned to Delivery Worker',
              'Picked Up',
              'Out for Delivery',
              'Delivered',
              'Cancelled',
              'Failed Delivery'
            )) NOT NULL DEFAULT 'Order Placed',
            special_notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (customer_id) REFERENCES users(id),
            FOREIGN KEY (delivery_worker_id) REFERENCES users(id),
            FOREIGN KEY (address_id) REFERENCES addresses(id)
          );
        `);

        const cols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
        const common = [
          'id', 'order_number', 'customer_id', 'delivery_worker_id', 'address_id',
          'shipping_name', 'shipping_phone', 'shipping_address', 'shipping_city',
          'shipping_state', 'shipping_postal_code', 'shipping_landmark', 'delivery_instructions',
          'subtotal', 'discount', 'delivery_fee', 'total_amount',
          'payment_method', 'payment_status', 'order_status', 'special_notes',
          'created_at', 'updated_at'
        ].filter((c) => cols.includes(c));

        db.exec(`INSERT INTO orders_new (${common.join(',')}) SELECT ${common.join(',')} FROM orders;`);
        db.exec('DROP TABLE orders;');
        db.exec('ALTER TABLE orders_new RENAME TO orders;');
      })();
    }

    // 3. Create new production tables idempotently
    db.exec(`
      CREATE TABLE IF NOT EXISTS auth_sessions (
        jti TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        expires_at DATETIME NOT NULL,
        revoked_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS otp_verifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        channel TEXT CHECK(channel IN ('sms', 'email')) NOT NULL,
        target TEXT NOT NULL,
        purpose TEXT CHECK(purpose IN ('login', 'register', 'link', 'reset_password')) NOT NULL DEFAULT 'login',
        user_id INTEGER,
        otp_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 5,
        verified_at DATETIME,
        consumed_at DATETIME,
        ip_address TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0,
        window_start INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wishlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        UNIQUE(user_id, product_id)
      );

      CREATE TABLE IF NOT EXISTS product_images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        image_url TEXT NOT NULL,
        alt_text TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_primary INTEGER NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS coupons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        description TEXT,
        discount_type TEXT CHECK(discount_type IN ('percent', 'flat')) NOT NULL,
        discount_value REAL NOT NULL,
        min_order_amount REAL NOT NULL DEFAULT 0,
        max_discount_amount REAL,
        usage_limit INTEGER,
        per_user_limit INTEGER NOT NULL DEFAULT 1,
        used_count INTEGER NOT NULL DEFAULT 0,
        valid_from DATETIME,
        valid_until DATETIME,
        status TEXT CHECK(status IN ('active', 'inactive')) NOT NULL DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS coupon_redemptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        coupon_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        order_id INTEGER NOT NULL,
        discount_applied REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        provider TEXT CHECK(provider IN ('razorpay', 'cod')) NOT NULL,
        provider_order_id TEXT UNIQUE,
        provider_payment_id TEXT UNIQUE,
        provider_signature TEXT,
        amount REAL NOT NULL,
        amount_paise INTEGER,
        currency TEXT NOT NULL DEFAULT 'INR',
        method TEXT,
        status TEXT CHECK(status IN ('created', 'authorized', 'captured', 'failed', 'refunded')) NOT NULL DEFAULT 'created',
        failure_code TEXT,
        failure_description TEXT,
        raw_payload TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tracking_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        status TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        actor_id INTEGER,
        actor_role TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
      CREATE INDEX IF NOT EXISTS idx_products_price ON products(final_price);
      CREATE INDEX IF NOT EXISTS idx_products_rating ON products(rating);
      CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
      CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_worker ON orders(delivery_worker_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
      CREATE INDEX IF NOT EXISTS idx_otp_target ON otp_verifications(channel, target, purpose);
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON auth_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_wishlists_user ON wishlists(user_id);
      CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
      CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
      CREATE INDEX IF NOT EXISTS idx_tracking_order ON tracking_events(order_id);
    `);

    // 3b. Upgrade otp_verifications CHECK constraint to include 'register' if created before this migration
    const otpSql = getTableSql('otp_verifications');
    if (otpSql && !otpSql.includes("'register'")) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE otp_verifications_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            channel TEXT CHECK(channel IN ('sms', 'email')) NOT NULL,
            target TEXT NOT NULL,
            purpose TEXT CHECK(purpose IN ('login', 'register', 'link', 'reset_password')) NOT NULL DEFAULT 'login',
            user_id INTEGER,
            otp_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            expires_at DATETIME NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0,
            max_attempts INTEGER NOT NULL DEFAULT 5,
            verified_at DATETIME,
            consumed_at DATETIME,
            ip_address TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
          INSERT INTO otp_verifications_new (
            id, channel, target, purpose, user_id, otp_hash, salt,
            expires_at, attempts, max_attempts, verified_at, consumed_at, ip_address, created_at
          )
          SELECT
            id, channel, target, purpose, user_id, otp_hash, salt,
            expires_at, attempts, max_attempts, verified_at, consumed_at, ip_address, created_at
          FROM otp_verifications;
          DROP TABLE otp_verifications;
          ALTER TABLE otp_verifications_new RENAME TO otp_verifications;
        `);
      })();
    }

    const usersSqlAfter = getTableSql('users');
    if (usersSqlAfter && (!usersSqlAfter.includes("'pending'") || !usersSqlAfter.includes("'deleted'"))) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE users_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE,
            phone TEXT UNIQUE,
            password_hash TEXT,
            role TEXT CHECK(role IN ('customer', 'manager', 'delivery_worker')) NOT NULL DEFAULT 'customer',
            status TEXT CHECK(status IN ('active', 'inactive', 'pending', 'deleted')) NOT NULL DEFAULT 'active',
            avatar TEXT,
            email_verified INTEGER NOT NULL DEFAULT 0,
            phone_verified INTEGER NOT NULL DEFAULT 0,
            firebase_uid TEXT UNIQUE,
            last_login_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
          INSERT INTO users_v2 (
            id, name, email, phone, password_hash, role, status, avatar,
            email_verified, phone_verified, firebase_uid, last_login_at, created_at, updated_at
          )
          SELECT
            id, name, email, phone, password_hash, role, status, avatar,
            email_verified, phone_verified, firebase_uid, last_login_at, created_at, updated_at
          FROM users;
          DROP TABLE users;
          ALTER TABLE users_v2 RENAME TO users;
        `);
      })();
    }

    const otpSqlAfter = getTableSql('otp_verifications');
    if (otpSqlAfter && !otpSqlAfter.includes("'delete_account'")) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE otp_verifications_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            channel TEXT CHECK(channel IN ('sms', 'email')) NOT NULL,
            target TEXT NOT NULL,
            purpose TEXT CHECK(purpose IN ('login', 'register', 'link', 'reset_password', 'delete_account')) NOT NULL DEFAULT 'login',
            user_id INTEGER,
            otp_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            expires_at DATETIME NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0,
            max_attempts INTEGER NOT NULL DEFAULT 5,
            verified_at DATETIME,
            consumed_at DATETIME,
            ip_address TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
          INSERT INTO otp_verifications_v2 (
            id, channel, target, purpose, user_id, otp_hash, salt,
            expires_at, attempts, max_attempts, verified_at, consumed_at, ip_address, created_at
          )
          SELECT
            id, channel, target, purpose, user_id, otp_hash, salt,
            expires_at, attempts, max_attempts, verified_at, consumed_at, ip_address, created_at
          FROM otp_verifications;
          DROP TABLE otp_verifications;
          ALTER TABLE otp_verifications_v2 RENAME TO otp_verifications;
          CREATE INDEX IF NOT EXISTS idx_otp_target ON otp_verifications(channel, target, purpose);
        `);
      })();
    }

    // Add real-catalog, variant, 360-view & return-policy columns on products idempotently
    const productNewCols = [
      ['data_source', "TEXT NOT NULL DEFAULT 'unverified_seed'"],
      ['is_verified_data', 'INTEGER NOT NULL DEFAULT 0'],
      ['mrp', 'REAL'],
      ['specifications', 'TEXT'],
      ['colors', 'TEXT'],
      ['sizes', 'TEXT'],
      ['return_eligible', 'INTEGER NOT NULL DEFAULT 1'],
      ['return_window_days', 'INTEGER NOT NULL DEFAULT 7'],
      ['return_policy_note', 'TEXT'],
      ['model_360_images', 'TEXT'],
      ['delivery_days', 'INTEGER NOT NULL DEFAULT 7']
    ];
    for (const [col, def] of productNewCols) {
      if (!hasColumn('products', col)) {
        db.exec(`ALTER TABLE products ADD COLUMN ${col} ${def};`);
      }
    }

    // Add 7-day estimated delivery date & actual delivered timestamp on orders
    if (!hasColumn('orders', 'estimated_delivery_date')) {
      db.exec('ALTER TABLE orders ADD COLUMN estimated_delivery_date DATETIME;');
      db.exec("UPDATE orders SET estimated_delivery_date = DATETIME(created_at, '+7 days') WHERE estimated_delivery_date IS NULL;");
    }
    if (!hasColumn('orders', 'delivered_at')) {
      db.exec('ALTER TABLE orders ADD COLUMN delivered_at DATETIME;');
      db.exec(`
        UPDATE orders SET delivered_at = COALESCE(
          (SELECT da.delivered_at FROM delivery_assignments da WHERE da.order_id = orders.id AND da.delivered_at IS NOT NULL),
          updated_at
        ) WHERE order_status = 'Delivered' AND delivered_at IS NULL;
      `);
    }

    // 7-day Return & Exchange requests table
    db.exec(`
      CREATE TABLE IF NOT EXISTS return_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_number TEXT UNIQUE NOT NULL,
        order_id INTEGER NOT NULL,
        order_item_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        request_type TEXT CHECK(request_type IN ('return', 'exchange')) NOT NULL,
        reason TEXT NOT NULL,
        comments TEXT,
        photos TEXT,
        replacement_variant TEXT,
        status TEXT CHECK(status IN (
          'Requested',
          'Approved',
          'Rejected',
          'Pickup Scheduled',
          'Picked Up',
          'Received',
          'Replacement Shipped',
          'Refund Initiated',
          'Refund Completed',
          'Completed'
        )) NOT NULL DEFAULT 'Requested',
        admin_note TEXT,
        pickup_status TEXT DEFAULT 'pending',
        refund_status TEXT CHECK(refund_status IN ('not_applicable', 'pending', 'initiated', 'completed', 'failed')) NOT NULL DEFAULT 'pending',
        refund_reference_id TEXT,
        refund_amount REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );
      CREATE INDEX IF NOT EXISTS idx_returns_order ON return_requests(order_id);
      CREATE INDEX IF NOT EXISTS idx_returns_user ON return_requests(user_id);
      CREATE INDEX IF NOT EXISTS idx_returns_status ON return_requests(status);
    `);

    // 4. Backfill product_images for existing products that don't have entries yet
    db.exec(`
      INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
      SELECT p.id, p.image, p.name, 0, 1
      FROM products p
      WHERE NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id);
    `);

    // 5. Backfill tracking_events for existing orders that don't have entries yet
    db.exec(`
      INSERT INTO tracking_events (order_id, status, title, description, actor_role, created_at)
      SELECT o.id, o.order_status, o.order_status, 'Order record synced to tracking timeline.', 'system', o.created_at
      FROM orders o
      WHERE NOT EXISTS (SELECT 1 FROM tracking_events te WHERE te.order_id = o.id);
    `);
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

module.exports = { runMigrations };
