const express = require('express');
const { query } = require('../database/connection');
const { authenticateToken, requireStaff } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validation');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     StockMovement:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         item_id:
 *           type: string
 *           format: uuid
 *         item_name:
 *           type: string
 *         item_sku:
 *           type: string
 *         movement_type:
 *           type: string
 *           enum: [in, out, adjustment, transfer]
 *         quantity:
 *           type: integer
 *         previous_stock:
 *           type: integer
 *         new_stock:
 *           type: integer
 *         reason:
 *           type: string
 *         reference_number:
 *           type: string
 *         notes:
 *           type: string
 *         created_by:
 *           type: string
 *           format: uuid
 *         created_by_name:
 *           type: string
 *         created_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/stock/adjust:
 *   post:
 *     summary: Adjust stock levels for an item
 *     tags: [Stock Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - item_id
 *               - quantity
 *               - movement_type
 *             properties:
 *               item_id:
 *                 type: string
 *                 format: uuid
 *               quantity:
 *                 type: integer
 *               movement_type:
 *                 type: string
 *                 enum: [in, out, adjustment]
 *               reason:
 *                 type: string
 *               reference_number:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Stock adjusted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 movement:
 *                   $ref: '#/components/schemas/StockMovement'
 *                 new_stock:
 *                   type: integer
 *       400:
 *         description: Invalid request or insufficient stock
 *       404:
 *         description: Item not found
 */
router.post('/adjust', authenticateToken, requireStaff, validate(schemas.stockAdjustment), async (req, res, next) => {
  try {
    const { item_id, quantity, movement_type, reason, reference_number, notes } = req.body;

    // Get current item details
    const itemResult = await query(
      'SELECT id, name, sku, current_stock FROM items WHERE id = $1 AND is_active = true',
      [item_id]
    );

    if (itemResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Item not found',
        timestamp: new Date().toISOString()
      });
    }

    const item = itemResult.rows[0];
    const previousStock = item.current_stock;
    let newStock;

    // Calculate new stock based on movement type
    switch (movement_type) {
      case 'in':
        newStock = previousStock + quantity;
        break;
      case 'out':
        if (previousStock < quantity) {
          return res.status(400).json({
            error: 'Insufficient stock',
            details: `Current stock: ${previousStock}, Requested: ${quantity}`,
            timestamp: new Date().toISOString()
          });
        }
        newStock = previousStock - quantity;
        break;
      case 'adjustment':
        newStock = quantity;
        break;
      default:
        return res.status(400).json({
          error: 'Invalid movement type',
          timestamp: new Date().toISOString()
        });
    }

    // Ensure stock doesn't go negative
    if (newStock < 0) {
      return res.status(400).json({
        error: 'Stock cannot be negative',
        details: `Resulting stock would be: ${newStock}`,
        timestamp: new Date().toISOString()
      });
    }

    // Start transaction
    const result = await query(
      `WITH updated_item AS (
        UPDATE items 
        SET current_stock = $1, updated_at = CURRENT_TIMESTAMP 
        WHERE id = $2 
        RETURNING *
      ),
      new_movement AS (
        INSERT INTO stock_movements (
          item_id, movement_type, quantity, previous_stock, new_stock, 
          reason, reference_number, notes, created_by
        ) VALUES ($2, $3, $4, $5, $1, $6, $7, $8, $9)
        RETURNING *
      )
      SELECT 
        nm.*,
        i.name as item_name,
        i.sku as item_sku,
        u.first_name || ' ' || u.last_name as created_by_name
      FROM new_movement nm
      JOIN updated_item i ON nm.item_id = i.id
      JOIN users u ON nm.created_by = u.id`,
      [newStock, item_id, movement_type, quantity, previousStock, reason, reference_number, notes, req.user.id]
    );

    const movement = result.rows[0];

    res.json({
      message: 'Stock adjusted successfully',
      movement: {
        id: movement.id,
        item_id: movement.item_id,
        item_name: movement.item_name,
        item_sku: movement.item_sku,
        movement_type: movement.movement_type,
        quantity: movement.quantity,
        previous_stock: movement.previous_stock,
        new_stock: movement.new_stock,
        reason: movement.reason,
        reference_number: movement.reference_number,
        notes: movement.notes,
        created_by: movement.created_by,
        created_by_name: movement.created_by_name,
        created_at: movement.created_at
      },
      new_stock: newStock
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/stock/movements:
 *   get:
 *     summary: Get stock movement history
 *     tags: [Stock Management]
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
 *         name: item_id
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by item ID
 *       - in: query
 *         name: movement_type
 *         schema:
 *           type: string
 *           enum: [in, out, adjustment, transfer]
 *         description: Filter by movement type
 *       - in: query
 *         name: date_from
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter from date
 *       - in: query
 *         name: date_to
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter to date
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by item name or SKU
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [created_at, quantity, movement_type]
 *           default: created_at
 *         description: Sort field
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Stock movements retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 movements:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/StockMovement'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get('/movements', authenticateToken, requireStaff, validate(schemas.stockMovementsSearch, 'query'), async (req, res, next) => {
  try {
    const { page, limit, item_id, movement_type, date_from, date_to, search, sort = 'created_at', order = 'desc' } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    let whereConditions = [];
    let queryParams = [];
    let paramCount = 0;

    if (item_id) {
      paramCount++;
      whereConditions.push(`sm.item_id = $${paramCount}`);
      queryParams.push(item_id);
    }

    if (movement_type) {
      paramCount++;
      whereConditions.push(`sm.movement_type = $${paramCount}`);
      queryParams.push(movement_type);
    }

    if (date_from) {
      paramCount++;
      whereConditions.push(`sm.created_at >= $${paramCount}`);
      queryParams.push(date_from);
    }

    if (date_to) {
      paramCount++;
      whereConditions.push(`sm.created_at <= $${paramCount}`);
      queryParams.push(date_to);
    }

    if (search) {
      paramCount++;
      whereConditions.push(`(i.name ILIKE $${paramCount} OR i.sku ILIKE $${paramCount})`);
      queryParams.push(`%${search}%`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM stock_movements sm
      JOIN items i ON sm.item_id = i.id
      ${whereClause}
    `;
    const countResult = await query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].total);

    // Get movements
    const movementsQuery = `
      SELECT 
        sm.id, sm.item_id, sm.movement_type, sm.quantity,
        sm.previous_stock, sm.new_stock, sm.reason, sm.reference_number,
        sm.notes, sm.created_by, sm.created_at,
        i.name as item_name, i.sku as item_sku,
        u.first_name || ' ' || u.last_name as created_by_name
      FROM stock_movements sm
      JOIN items i ON sm.item_id = i.id
      JOIN users u ON sm.created_by = u.id
      ${whereClause}
      ORDER BY sm.${sort} ${order.toUpperCase()}
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    const movementsResult = await query(movementsQuery, [...queryParams, limit, offset]);
    const movements = movementsResult.rows;

    res.json({
      movements,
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
 * /api/stock/low-stock:
 *   get:
 *     summary: Get items with low stock
 *     tags: [Stock Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: threshold
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Low stock threshold
 *     responses:
 *       200:
 *         description: Low stock items retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     format: uuid
 *                   sku:
 *                     type: string
 *                   name:
 *                     type: string
 *                   current_stock:
 *                     type: integer
 *                   minimum_stock:
 *                     type: integer
 *                   category_name:
 *                     type: string
 *                   supplier:
 *                     type: string
 */
router.get('/low-stock', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { threshold } = req.query;
    const lowStockThreshold = threshold ? parseInt(threshold) : 10;

    const result = await query(
      `SELECT 
        i.id, i.sku, i.name, i.current_stock, i.minimum_stock,
        c.name as category_name, i.supplier
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.is_active = true 
        AND i.current_stock <= $1
        AND i.current_stock > 0
      ORDER BY i.current_stock ASC, i.name`,
      [lowStockThreshold]
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/stock/out-of-stock:
 *   get:
 *     summary: Get out of stock items
 *     tags: [Stock Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Out of stock items retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     format: uuid
 *                   sku:
 *                     type: string
 *                   name:
 *                     type: string
 *                   current_stock:
 *                     type: integer
 *                   minimum_stock:
 *                     type: integer
 *                   category_name:
 *                     type: string
 *                   supplier:
 *                     type: string
 */
router.get('/out-of-stock', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT 
        i.id, i.sku, i.name, i.current_stock, i.minimum_stock,
        c.name as category_name, i.supplier
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.is_active = true AND i.current_stock = 0
      ORDER BY i.name`,
      []
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
