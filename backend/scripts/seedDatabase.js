const pool = require('../config/database');
const { hashPassword } = require('../utils/authUtils');

const seedData = async () => {
  try {
    console.log('🌱 Starting database seeding...\n');

    // Clear existing data
    console.log('Clearing existing data...');
    await pool.query('DELETE FROM product_images');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM verification_requests');
    await pool.query('DELETE FROM merchant_profiles');
    await pool.query('DELETE FROM login_logs');
    await pool.query('DELETE FROM users');

    // Create users
    console.log('Creating users...');
    const users = [];

    // Consumer users
    for (let i = 1; i <= 2; i++) {
      const hashedPassword = await hashPassword('TestPassword123');
      const result = await pool.query(
        `INSERT INTO users (user_email, user_password, user_name, user_role, user_status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING user_id, user_email, user_role`,
        [`consumer${i}@example.com`, hashedPassword, `Consumer User ${i}`, 'consumer', 'active']
      );
      users.push(result.rows[0]);
      console.log(`  ✓ Consumer ${i}: ${result.rows[0].user_email}`);
    }

    // Merchant users
    for (let i = 1; i <= 3; i++) {
      const hashedPassword = await hashPassword('TestPassword123');
      const result = await pool.query(
        `INSERT INTO users (user_email, user_password, user_name, user_role, user_status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING user_id, user_email, user_role`,
        [`merchant${i}@example.com`, hashedPassword, `Merchant User ${i}`, 'merchant', 'active']
      );
      users.push(result.rows[0]);
      console.log(`  ✓ Merchant ${i}: ${result.rows[0].user_email}`);
    }

    // Admin user
    const adminPassword = await hashPassword('AdminPassword123');
    const adminResult = await pool.query(
      `INSERT INTO users (user_email, user_password, user_name, user_role, user_status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING user_id, user_email, user_role`,
      ['admin@example.com', adminPassword, 'Admin User', 'admin', 'active']
    );
    users.push(adminResult.rows[0]);
    console.log(`  ✓ Admin: ${adminResult.rows[0].user_email}\n`);

    // Create merchant profiles
    console.log('Creating merchant profiles...');
    const merchants = [];
    const merchantUsers = users.filter(u => u.user_role === 'merchant');

    const merchantData = [
      { name: 'TechHub Kenya', reg: 'REG-001-TECH', phone: '+254722111111', location: 'Nairobi', desc: 'Premium electronics supplier' },
      { name: 'Fashion Forward', reg: 'REG-002-FASH', phone: '+254722222222', location: 'Mombasa', desc: 'Latest fashion trends' },
      { name: 'HomeGoods Store', reg: 'REG-003-HOME', phone: '+254722333333', location: 'Kisumu', desc: 'Home and garden products' }
    ];

    for (let i = 0; i < merchantUsers.length; i++) {
      const data = merchantData[i];
      const result = await pool.query(
        `INSERT INTO merchant_profiles 
         (merchant_user_id, merchant_business_name, merchant_business_registration, 
          merchant_phone_number, merchant_location, merchant_description, 
          merchant_verification_status, merchant_credibility_score)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING merchant_id, merchant_business_name`,
        [merchantUsers[i].user_id, data.name, data.reg, data.phone, data.location, data.desc, 'verified', 4.5]
      );
      merchants.push(result.rows[0]);
      console.log(`  ✓ ${data.name}`);

      // Create verification request
      await pool.query(
        'INSERT INTO verification_requests (verification_merchant_id, verification_status) VALUES ($1, $2)',
        [result.rows[0].merchant_id, 'approved']
      );
    }

    console.log();

    // Create products
    console.log('Creating products...');
    const products = [];

    const productData = [
      // Tech products
      { merchant: 0, name: 'iPhone 15 Pro', desc: 'Latest Apple smartphone', cat: 'electronics', price: 99999, stock: 15 },
      { merchant: 0, name: 'Samsung Galaxy S24', desc: 'Flagship Android phone', cat: 'electronics', price: 89999, stock: 20 },
      { merchant: 0, name: 'MacBook Air M3', desc: '13-inch laptop', cat: 'electronics', price: 149999, stock: 8 },
      
      // Fashion products
      { merchant: 1, name: 'Designer Handbag', desc: 'Premium leather handbag', cat: 'fashion', price: 15000, stock: 25 },
      { merchant: 1, name: 'Casual T-Shirt', desc: '100% cotton t-shirt', cat: 'fashion', price: 1500, stock: 100 },
      { merchant: 1, name: 'Running Shoes', desc: 'Comfortable sports shoes', cat: 'fashion', price: 8000, stock: 50 },
      
      // Home products
      { merchant: 2, name: 'LED Ceiling Light', desc: 'Modern ceiling lamp', cat: 'home_garden', price: 3500, stock: 30 },
      { merchant: 2, name: 'Office Chair', desc: 'Ergonomic office chair', cat: 'home_garden', price: 12000, stock: 12 },
      { merchant: 2, name: 'Kitchen Mixer', desc: 'Electric food mixer', cat: 'home_garden', price: 5000, stock: 18 }
    ];

    for (const prod of productData) {
      const result = await pool.query(
        `INSERT INTO products 
         (product_merchant_id, product_name, product_description, product_category, 
          product_price, product_stock_quantity)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING product_id, product_name, product_price`,
        [merchants[prod.merchant].merchant_id, prod.name, prod.desc, prod.cat, prod.price, prod.stock]
      );
      products.push(result.rows[0]);
      console.log(`  ✓ ${prod.name} - KES ${prod.price}`);
    }

    console.log(`\n✅ Database seeding complete!\n`);
    console.log('📝 Test Credentials:');
    console.log('  Consumer: consumer1@example.com / TestPassword123');
    console.log('  Merchant: merchant1@example.com / TestPassword123');
    console.log('  Admin: admin@example.com / AdminPassword123');
    console.log();

    process.exit(0);

  } catch (error) {
    console.error('❌ Seeding error:', error.message);
    process.exit(1);
  }
};

seedData();
