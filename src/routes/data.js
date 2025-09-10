const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs');
const path = require('path');
const { query } = require('../database/connection');
const { authenticateToken, requireStaff } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

/**
 * @swagger
 * /api/data/export:
 *   get:
 *     summary: Export inventory data to CSV
 *     tags: [Data Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [items, categories, stock_movements]
 *           default: items
 *         description: Type of data to export
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter items by category
 *     responses:
 *       200:
 *         description: CSV file generated successfully
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: Invalid export type
 */
router.get('/export', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { type = 'items', category_id } = req.query;

    let data = [];
    let filename = '';
    let headers = [];

    switch (type) {
      case 'items':
        filename = 'inventory_items.csv';
        headers = [
          { id: 'sku', title: 'SKU' },
          { id: 'name', title: 'Name' },
          { id: 'description', title: 'Description' },
          { id: 'category_name', title: 'Category' },
          { id: 'unit_of_measure', title: 'Unit of Measure' },
          { id: 'current_stock', title: 'Current Stock' },
          { id: 'minimum_stock', title: 'Minimum Stock' },
          { id: 'maximum_stock', title: 'Maximum Stock' },
          { id: 'cost_price', title: 'Cost Price' },
          { id: 'selling_price', title: 'Selling Price' },
          { id: 'supplier', title: 'Supplier' },
          { id: 'barcode', title: 'Barcode' },
          { id: 'location', title: 'Location' },
          { id: 'created_at', title: 'Created At' }
        ];

        let whereClause = 'WHERE i.is_active = true';
        let queryParams = [];

        if (category_id) {
          whereClause += ' AND i.category_id = $1';
          queryParams.push(category_id);
        }

        const itemsResult = await query(
          `SELECT 
            i.sku, i.name, i.description, c.name as category_name,
            i.unit_of_measure, i.current_stock, i.minimum_stock, i.maximum_stock,
            i.cost_price, i.selling_price, i.supplier, i.barcode, i.location, i.created_at
          FROM items i
          LEFT JOIN categories c ON i.category_id = c.id
          ${whereClause}
          ORDER BY i.name`,
          queryParams
        );
        data = itemsResult.rows;
        break;

      case 'categories':
        filename = 'categories.csv';
        headers = [
          { id: 'name', title: 'Name' },
          { id: 'description', title: 'Description' },
          { id: 'parent_name', title: 'Parent Category' },
          { id: 'created_at', title: 'Created At' }
        ];

        const categoriesResult = await query(
          `SELECT 
            c.name, c.description, p.name as parent_name, c.created_at
          FROM categories c
          LEFT JOIN categories p ON c.parent_id = p.id
          WHERE c.is_active = true
          ORDER BY c.name`,
          []
        );
        data = categoriesResult.rows;
        break;

      case 'stock_movements':
        filename = 'stock_movements.csv';
        headers = [
          { id: 'item_sku', title: 'Item SKU' },
          { id: 'item_name', title: 'Item Name' },
          { id: 'movement_type', title: 'Movement Type' },
          { id: 'quantity', title: 'Quantity' },
          { id: 'previous_stock', title: 'Previous Stock' },
          { id: 'new_stock', title: 'New Stock' },
          { id: 'reason', title: 'Reason' },
          { id: 'reference_number', title: 'Reference Number' },
          { id: 'created_by_name', title: 'Created By' },
          { id: 'created_at', title: 'Created At' }
        ];

        const movementsResult = await query(
          `SELECT 
            i.sku as item_sku, i.name as item_name, sm.movement_type,
            sm.quantity, sm.previous_stock, sm.new_stock, sm.reason,
            sm.reference_number, u.first_name || ' ' || u.last_name as created_by_name,
            sm.created_at
          FROM stock_movements sm
          JOIN items i ON sm.item_id = i.id
          JOIN users u ON sm.created_by = u.id
          ORDER BY sm.created_at DESC`,
          []
        );
        data = movementsResult.rows;
        break;

      default:
        return res.status(400).json({
          error: 'Invalid export type',
          timestamp: new Date().toISOString()
        });
    }

    // Create CSV writer
    const csvWriter = createCsvWriter({
      path: filename,
      header: headers
    });

    // Write CSV file
    await csvWriter.writeRecords(data);

    // Set response headers
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Send file
    res.download(filename, (err) => {
      if (err) {
        console.error('Error downloading file:', err);
      }
      // Clean up file after download
      fs.unlink(filename, (unlinkErr) => {
        if (unlinkErr) console.error('Error deleting file:', unlinkErr);
      });
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/data/import:
 *   post:
 *     summary: Import inventory data from CSV
 *     tags: [Data Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               type:
 *                 type: string
 *                 enum: [items, categories]
 *                 default: items
 *     responses:
 *       200:
 *         description: Data imported successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 imported_count:
 *                   type: integer
 *                 errors:
 *                   type: array
 *                   items:
 *                     type: string
 *       400:
 *         description: Invalid file or import type
 */
router.post('/import', authenticateToken, requireStaff, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        timestamp: new Date().toISOString()
      });
    }

    const { type = 'items' } = req.body;
    const filePath = req.file.path;
    const results = [];
    const errors = [];

    // Parse CSV file
    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
          results.push(row);
        })
        .on('end', resolve)
        .on('error', reject);
    });

    let importedCount = 0;

    switch (type) {
      case 'items':
        for (const row of results) {
          try {
            // Validate required fields
            if (!row.sku || !row.name) {
              errors.push(`Row ${results.indexOf(row) + 1}: SKU and Name are required`);
              continue;
            }

            // Check if SKU already exists
            const existingItem = await query('SELECT id FROM items WHERE sku = $1', [row.sku]);
            if (existingItem.rows.length > 0) {
              errors.push(`Row ${results.indexOf(row) + 1}: SKU ${row.sku} already exists`);
              continue;
            }

            // Get category ID if category name is provided
            let categoryId = null;
            if (row.category) {
              const categoryResult = await query('SELECT id FROM categories WHERE name = $1 AND is_active = true', [row.category]);
              if (categoryResult.rows.length > 0) {
                categoryId = categoryResult.rows[0].id;
              } else {
                errors.push(`Row ${results.indexOf(row) + 1}: Category '${row.category}' not found`);
                continue;
              }
            }

            // Insert item
            await query(
              `INSERT INTO items (
                sku, name, description, category_id, unit_of_measure,
                current_stock, minimum_stock, maximum_stock,
                cost_price, selling_price, supplier, barcode, location, created_by
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
              [
                row.sku, row.name, row.description || null, categoryId,
                row.unit_of_measure || 'pieces',
                parseInt(row.current_stock) || 0,
                parseInt(row.minimum_stock) || 0,
                parseInt(row.maximum_stock) || 1000,
                parseFloat(row.cost_price) || null,
                parseFloat(row.selling_price) || null,
                row.supplier || null,
                row.barcode || null,
                row.location || null,
                req.user.id
              ]
            );

            importedCount++;
          } catch (error) {
            errors.push(`Row ${results.indexOf(row) + 1}: ${error.message}`);
          }
        }
        break;

      case 'categories':
        for (const row of results) {
          try {
            // Validate required fields
            if (!row.name) {
              errors.push(`Row ${results.indexOf(row) + 1}: Name is required`);
              continue;
            }

            // Check if category already exists
            const existingCategory = await query('SELECT id FROM categories WHERE name = $1', [row.name]);
            if (existingCategory.rows.length > 0) {
              errors.push(`Row ${results.indexOf(row) + 1}: Category '${row.name}' already exists`);
              continue;
            }

            // Get parent category ID if parent name is provided
            let parentId = null;
            if (row.parent_category) {
              const parentResult = await query('SELECT id FROM categories WHERE name = $1 AND is_active = true', [row.parent_category]);
              if (parentResult.rows.length > 0) {
                parentId = parentResult.rows[0].id;
              } else {
                errors.push(`Row ${results.indexOf(row) + 1}: Parent category '${row.parent_category}' not found`);
                continue;
              }
            }

            // Insert category
            await query(
              'INSERT INTO categories (name, description, parent_id) VALUES ($1, $2, $3)',
              [row.name, row.description || null, parentId]
            );

            importedCount++;
          } catch (error) {
            errors.push(`Row ${results.indexOf(row) + 1}: ${error.message}`);
          }
        }
        break;

      default:
        return res.status(400).json({
          error: 'Invalid import type',
          timestamp: new Date().toISOString()
        });
    }

    // Clean up uploaded file
    fs.unlink(filePath, (err) => {
      if (err) console.error('Error deleting uploaded file:', err);
    });

    res.json({
      message: 'Import completed',
      imported_count: importedCount,
      errors: errors
    });

  } catch (error) {
    // Clean up uploaded file on error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting uploaded file:', err);
      });
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/data/template:
 *   get:
 *     summary: Download CSV template for data import
 *     tags: [Data Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [items, categories]
 *           default: items
 *         description: Type of template to download
 *     responses:
 *       200:
 *         description: CSV template downloaded successfully
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 */
router.get('/template', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { type = 'items' } = req.query;
    let filename = '';
    let headers = [];
    let sampleData = [];

    switch (type) {
      case 'items':
        filename = 'items_template.csv';
        headers = [
          { id: 'sku', title: 'SKU' },
          { id: 'name', title: 'Name' },
          { id: 'description', title: 'Description' },
          { id: 'category', title: 'Category' },
          { id: 'unit_of_measure', title: 'Unit of Measure' },
          { id: 'current_stock', title: 'Current Stock' },
          { id: 'minimum_stock', title: 'Minimum Stock' },
          { id: 'maximum_stock', title: 'Maximum Stock' },
          { id: 'cost_price', title: 'Cost Price' },
          { id: 'selling_price', title: 'Selling Price' },
          { id: 'supplier', title: 'Supplier' },
          { id: 'barcode', title: 'Barcode' },
          { id: 'location', title: 'Location' }
        ];
        sampleData = [
          {
            sku: 'SAMPLE-001',
            name: 'Sample Item',
            description: 'This is a sample item',
            category: 'Electronics',
            unit_of_measure: 'pieces',
            current_stock: '10',
            minimum_stock: '5',
            maximum_stock: '100',
            cost_price: '15.99',
            selling_price: '29.99',
            supplier: 'Sample Supplier',
            barcode: '1234567890123',
            location: 'A1-B2'
          }
        ];
        break;

      case 'categories':
        filename = 'categories_template.csv';
        headers = [
          { id: 'name', title: 'Name' },
          { id: 'description', title: 'Description' },
          { id: 'parent_category', title: 'Parent Category' }
        ];
        sampleData = [
          {
            name: 'Sample Category',
            description: 'This is a sample category',
            parent_category: ''
          }
        ];
        break;

      default:
        return res.status(400).json({
          error: 'Invalid template type',
          timestamp: new Date().toISOString()
        });
    }

    // Create CSV writer
    const csvWriter = createCsvWriter({
      path: filename,
      header: headers
    });

    // Write template file
    await csvWriter.writeRecords(sampleData);

    // Set response headers
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Send file
    res.download(filename, (err) => {
      if (err) {
        console.error('Error downloading template:', err);
      }
      // Clean up file after download
      fs.unlink(filename, (unlinkErr) => {
        if (unlinkErr) console.error('Error deleting template file:', unlinkErr);
      });
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
