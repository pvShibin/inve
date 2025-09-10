const express = require('express');
const { query } = require('../database/connection');
const { authenticateToken, requireStaff, requireAdmin } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validation');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Item:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         sku:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         category_id:
 *           type: string
 *           format: uuid
 *         category_name:
 *           type: string
 *         unit_of_measure:
 *           type: string
 *         current_stock:
 *           type: integer
 *         minimum_stock:
 *           type: integer
 *         maximum_stock:
 *           type: integer
 *         cost_price:
 *           type: number
 *           format: decimal
 *         selling_price:
 *           type: number
 *           format: decimal
 *         supplier:
 *           type: string
 *         barcode:
 *           type: string
 *         location:
 *           type: string
 *         is_active:
 *           type: boolean
 *         created_by:
 *           type: string
 *           format: uuid
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *     ItemCreate:
 *       type: object
 *       required:
 *         - sku
 *         - name
 *         - category_id
 *       properties:
 *         sku:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         category_id:
 *           type: string
 *           format: uuid
 *         unit_of_measure:
 *           type: string
 *         current_stock:
 *           type: integer
 *         minimum_stock:
 *           type: integer
 *         maximum_stock:
 *           type: integer
 *         cost_price:
 *           type: number
 *         selling_price:
 *           type: number
 *         supplier:
 *           type: string
 *         barcode:
 *           type: string
 *         location:
 *           type: string
 */

/**
 * @swagger
 * /api/items:
 *   get:
 *     summary: Get all items with pagination and filtering
 *     tags: [Items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name, SKU, or description
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by category
 *       - in: query
 *         name: supplier
 *         schema:
 *           type: string
 *         description: Filter by supplier
 *       - in: query
 *         name: stock_status
 *         schema:
 *           type: string
 *           enum: [in_stock, low_stock, out_of_stock]
 *         description: Filter by stock status
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [name, sku, current_stock, created_at, updated_at]
 *           default: name
 *         description: Sort field
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Items retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Item'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', authenticateToken, requireStaff, validate(schemas.itemSearch, 'query'), async (req, res, next) => {
  try {
    const { page, limit, search, category_id, supplier, stock_status, sort = 'name', order = 'asc' } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    let whereConditions = ['i.is_active = true'];
    let queryParams = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      whereConditions.push(`(i.name ILIKE $${paramCount} OR i.sku ILIKE $${paramCount} OR i.description ILIKE $${paramCount})`);
      queryParams.push(`%${search}%`);
    }

    if (category_id) {
      paramCount++;
      whereConditions.push(`i.category_id = $${paramCount}`);
      queryParams.push(category_id);
    }

    if (supplier) {
      paramCount++;
      whereConditions.push(`i.supplier ILIKE $${paramCount}`);
      queryParams.push(`%${supplier}%`);
    }

    if (stock_status) {
      switch (stock_status) {
        case 'out_of_stock':
          whereConditions.push('i.current_stock = 0');
          break;
        case 'low_stock':
          whereConditions.push('i.current_stock > 0 AND i.current_stock <= i.minimum_stock');
          break;
        case 'in_stock':
          whereConditions.push('i.current_stock > i.minimum_stock');
          break;
      }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      ${whereClause}
    `;
    const countResult = await query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].total);

    // Get items
    const itemsQuery = `
      SELECT 
        i.id, i.sku, i.name, i.description, i.category_id,
        c.name as category_name,
        i.unit_of_measure, i.current_stock, i.minimum_stock, i.maximum_stock,
        i.cost_price, i.selling_price, i.supplier, i.barcode, i.location,
        i.is_active, i.created_by, i.created_at, i.updated_at
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      ${whereClause}
      ORDER BY i.${sort} ${order.toUpperCase()}
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    const itemsResult = await query(itemsQuery, [...queryParams, limit, offset]);
    const items = itemsResult.rows;

    res.json({
      items,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/items/{id}:
 *   get:
 *     summary: Get item by ID
 *     tags: [Items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Item ID
 *     responses:
 *       200:
 *         description: Item retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Item'
 *       404:
 *         description: Item not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:id', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT 
        i.id, i.sku, i.name, i.description, i.category_id,
        c.name as category_name,
        i.unit_of_measure, i.current_stock, i.minimum_stock, i.maximum_stock,
        i.cost_price, i.selling_price, i.supplier, i.barcode, i.location,
        i.is_active, i.created_by, i.created_at, i.updated_at
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.id = $1 AND i.is_active = true`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Item not found',
        timestamp: new Date().toISOString()
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/items:
 *   post:
 *     summary: Create a new item
 *     tags: [Items]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ItemCreate'
 *     responses:
 *       201:
 *         description: Item created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Item'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: SKU already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', authenticateToken, requireStaff, validate(schemas.itemCreate), async (req, res, next) => {
  try {
    const {
      sku, name, description, category_id, unit_of_measure,
      current_stock, minimum_stock, maximum_stock,
      cost_price, selling_price, supplier, barcode, location
    } = req.body;

    // Check if SKU already exists
    const existingItem = await query('SELECT id FROM items WHERE sku = $1', [sku]);
    if (existingItem.rows.length > 0) {
      return res.status(409).json({
        error: 'Item with this SKU already exists',
        timestamp: new Date().toISOString()
      });
    }

    // Verify category exists
    const categoryResult = await query('SELECT id FROM categories WHERE id = $1 AND is_active = true', [category_id]);
    if (categoryResult.rows.length === 0) {
      return res.status(400).json({
        error: 'Invalid category ID',
        timestamp: new Date().toISOString()
      });
    }

    // Create item
    const result = await query(
      `INSERT INTO items (
        sku, name, description, category_id, unit_of_measure,
        current_stock, minimum_stock, maximum_stock,
        cost_price, selling_price, supplier, barcode, location, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *`,
      [
        sku, name, description, category_id, unit_of_measure,
        current_stock, minimum_stock, maximum_stock,
        cost_price, selling_price, supplier, barcode, location, req.user.id
      ]
    );

    const item = result.rows[0];

    // Create initial stock movement if current_stock > 0
    if (current_stock > 0) {
      await query(
        `INSERT INTO stock_movements (item_id, movement_type, quantity, previous_stock, new_stock, reason, created_by)
         VALUES ($1, 'in', $2, 0, $3, 'Initial stock', $4)`,
        [item.id, current_stock, current_stock, req.user.id]
      );
    }

    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/items/{id}:
 *   put:
 *     summary: Update an item
 *     tags: [Items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Item ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               category_id:
 *                 type: string
 *                 format: uuid
 *               unit_of_measure:
 *                 type: string
 *               minimum_stock:
 *                 type: integer
 *               maximum_stock:
 *                 type: integer
 *               cost_price:
 *                 type: number
 *               selling_price:
 *                 type: number
 *               supplier:
 *                 type: string
 *               barcode:
 *                 type: string
 *               location:
 *                 type: string
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Item updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Item'
 *       404:
 *         description: Item not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/:id', authenticateToken, requireStaff, validate(schemas.itemUpdate), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if item exists
    const existingItem = await query('SELECT id FROM items WHERE id = $1', [id]);
    if (existingItem.rows.length === 0) {
      return res.status(404).json({
        error: 'Item not found',
        timestamp: new Date().toISOString()
      });
    }

    // If category_id is being updated, verify it exists
    if (updateData.category_id) {
      const categoryResult = await query('SELECT id FROM categories WHERE id = $1 AND is_active = true', [updateData.category_id]);
      if (categoryResult.rows.length === 0) {
        return res.status(400).json({
          error: 'Invalid category ID',
          timestamp: new Date().toISOString()
        });
      }
    }

    // Build update query dynamically
    const updateFields = [];
    const values = [];
    let paramCount = 0;

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        paramCount++;
        updateFields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No valid fields to update',
        timestamp: new Date().toISOString()
      });
    }

    values.push(id);
    const updateQuery = `
      UPDATE items 
      SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount + 1}
      RETURNING *
    `;

    const result = await query(updateQuery, values);
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/items/{id}:
 *   delete:
 *     summary: Delete an item (soft delete)
 *     tags: [Items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Item ID
 *     responses:
 *       200:
 *         description: Item deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Item not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      'UPDATE items SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Item not found',
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      message: 'Item deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
