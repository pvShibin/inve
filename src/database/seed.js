const { query } = require('./connection');

// Seed data for development and testing
const seedData = async () => {
  try {
    console.log('Seeding database with initial data...');

    // Check if data already exists
    const existingItems = await query('SELECT COUNT(*) FROM items');
    if (parseInt(existingItems.rows[0].count) > 0) {
      console.log('Database already contains data, skipping seed');
      return;
    }

    // Get category IDs
    const categories = await query('SELECT id, name FROM categories');
    const categoryMap = {};
    categories.rows.forEach(cat => {
      categoryMap[cat.name.toLowerCase()] = cat.id;
    });

    // Get admin user ID
    const adminUser = await query('SELECT id FROM users WHERE username = $1', ['admin']);
    const adminUserId = adminUser.rows[0].id;

    // Insert sample items
    const sampleItems = [
      {
        sku: 'ELEC-001',
        name: 'Wireless Mouse',
        description: 'Ergonomic wireless mouse with USB receiver',
        category: 'electronics',
        unit_of_measure: 'pieces',
        current_stock: 25,
        minimum_stock: 5,
        maximum_stock: 100,
        cost_price: 15.99,
        selling_price: 29.99,
        supplier: 'TechCorp Inc',
        barcode: '1234567890123',
        location: 'A1-B2'
      },
      {
        sku: 'CLOTH-001',
        name: 'Cotton T-Shirt',
        description: '100% cotton crew neck t-shirt',
        category: 'clothing',
        unit_of_measure: 'pieces',
        current_stock: 50,
        minimum_stock: 10,
        maximum_stock: 200,
        cost_price: 8.50,
        selling_price: 19.99,
        supplier: 'Fashion Plus',
        barcode: '2345678901234',
        location: 'C1-D3'
      },
      {
        sku: 'BOOK-001',
        name: 'JavaScript Guide',
        description: 'Complete guide to modern JavaScript programming',
        category: 'books',
        unit_of_measure: 'pieces',
        current_stock: 12,
        minimum_stock: 3,
        maximum_stock: 50,
        cost_price: 25.00,
        selling_price: 49.99,
        supplier: 'TechBooks Ltd',
        barcode: '3456789012345',
        location: 'E1-F2'
      },
      {
        sku: 'HOME-001',
        name: 'Garden Hose',
        description: '50ft expandable garden hose with spray nozzle',
        category: 'home & garden',
        unit_of_measure: 'pieces',
        current_stock: 8,
        minimum_stock: 2,
        maximum_stock: 30,
        cost_price: 22.99,
        selling_price: 39.99,
        supplier: 'Garden Pro',
        barcode: '4567890123456',
        location: 'G1-H1'
      },
      {
        sku: 'SPORT-001',
        name: 'Yoga Mat',
        description: 'Non-slip yoga mat with carrying strap',
        category: 'sports',
        unit_of_measure: 'pieces',
        current_stock: 15,
        minimum_stock: 5,
        maximum_stock: 50,
        cost_price: 18.99,
        selling_price: 34.99,
        supplier: 'FitLife Sports',
        barcode: '5678901234567',
        location: 'I1-J2'
      },
      {
        sku: 'FOOD-001',
        name: 'Organic Coffee Beans',
        description: 'Premium organic coffee beans, 1lb bag',
        category: 'food & beverages',
        unit_of_measure: 'bags',
        current_stock: 30,
        minimum_stock: 5,
        maximum_stock: 100,
        cost_price: 12.99,
        selling_price: 24.99,
        supplier: 'Coffee Masters',
        barcode: '6789012345678',
        location: 'K1-L1'
      },
      {
        sku: 'HEALTH-001',
        name: 'Vitamin C Supplements',
        description: '1000mg Vitamin C tablets, 60 count bottle',
        category: 'health & beauty',
        unit_of_measure: 'bottles',
        current_stock: 20,
        minimum_stock: 5,
        maximum_stock: 80,
        cost_price: 9.99,
        selling_price: 19.99,
        supplier: 'Health Plus',
        barcode: '7890123456789',
        location: 'M1-N1'
      },
      {
        sku: 'OFFICE-001',
        name: 'Ballpoint Pen Set',
        description: 'Set of 12 blue ballpoint pens',
        category: 'office supplies',
        unit_of_measure: 'sets',
        current_stock: 40,
        minimum_stock: 10,
        maximum_stock: 150,
        cost_price: 4.99,
        selling_price: 9.99,
        supplier: 'Office Depot',
        barcode: '8901234567890',
        location: 'O1-P1'
      }
    ];

    // Insert items
    for (const item of sampleItems) {
      const categoryId = categoryMap[item.category];
      
      await query(`
        INSERT INTO items (
          sku, name, description, category_id, unit_of_measure,
          current_stock, minimum_stock, maximum_stock,
          cost_price, selling_price, supplier, barcode, location, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      `, [
        item.sku, item.name, item.description, categoryId, item.unit_of_measure,
        item.current_stock, item.minimum_stock, item.maximum_stock,
        item.cost_price, item.selling_price, item.supplier, item.barcode, item.location, adminUserId
      ]);
    }

    // Create some sample stock movements
    const items = await query('SELECT id, sku, current_stock FROM items');
    
    for (const item of items.rows) {
      // Add initial stock movement
      await query(`
        INSERT INTO stock_movements (
          item_id, movement_type, quantity, previous_stock, new_stock, reason, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        item.id, 'in', item.current_stock, 0, item.current_stock, 'Initial stock', adminUserId
      ]);
    }

    // Create some sample alerts for low stock items
    const lowStockItems = await query(`
      SELECT id, name, current_stock, minimum_stock 
      FROM items 
      WHERE current_stock <= minimum_stock AND current_stock > 0
    `);

    for (const item of lowStockItems.rows) {
      await query(`
        INSERT INTO alerts (item_id, alert_type, message, priority)
        VALUES ($1, $2, $3, $4)
      `, [
        item.id, 'low_stock', 
        `Low stock alert: ${item.name} has ${item.current_stock} units remaining (minimum: ${item.minimum_stock})`,
        'medium'
      ]);
    }

    console.log('Database seeded successfully with sample data');
    console.log(`Created ${sampleItems.length} sample items`);
    console.log(`Created ${items.rows.length} stock movements`);
    console.log(`Created ${lowStockItems.rows.length} alerts`);

  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  }
};

// Main execution
if (require.main === module) {
  seedData().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = { seedData };
