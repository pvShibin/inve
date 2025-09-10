const express = require('express');
const { query } = require('../database/connection');
const { authenticateToken, requireStaff } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Alert:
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
 *         alert_type:
 *           type: string
 *           enum: [low_stock, out_of_stock, overstock, expiry]
 *         message:
 *           type: string
 *         is_read:
 *           type: boolean
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         created_at:
 *           type: string
 *           format: date-time
 *         read_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/alerts:
 *   get:
 *     summary: Get all alerts
 *     tags: [Alerts]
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
 *         name: is_read
 *         schema:
 *           type: boolean
 *         description: Filter by read status
 *       - in: query
 *         name: alert_type
 *         schema:
 *           type: string
 *           enum: [low_stock, out_of_stock, overstock, expiry]
 *         description: Filter by alert type
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filter by priority
 *     responses:
 *       200:
 *         description: Alerts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 alerts:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Alert'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get('/', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, is_read, alert_type, priority } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    let whereConditions = [];
    let queryParams = [];
    let paramCount = 0;

    if (is_read !== undefined) {
      paramCount++;
      whereConditions.push(`a.is_read = $${paramCount}`);
      queryParams.push(is_read === 'true');
    }

    if (alert_type) {
      paramCount++;
      whereConditions.push(`a.alert_type = $${paramCount}`);
      queryParams.push(alert_type);
    }

    if (priority) {
      paramCount++;
      whereConditions.push(`a.priority = $${paramCount}`);
      queryParams.push(priority);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM alerts a
      ${whereClause}
    `;
    const countResult = await query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].total);

    // Get alerts
    const alertsQuery = `
      SELECT 
        a.id, a.item_id, a.alert_type, a.message, a.is_read,
        a.priority, a.created_at, a.read_at,
        i.name as item_name, i.sku as item_sku
      FROM alerts a
      LEFT JOIN items i ON a.item_id = i.id
      ${whereClause}
      ORDER BY a.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    const alertsResult = await query(alertsQuery, [...queryParams, limit, offset]);
    const alerts = alertsResult.rows;

    res.json({
      alerts,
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
 * /api/alerts/{id}/read:
 *   patch:
 *     summary: Mark alert as read
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Alert ID
 *     responses:
 *       200:
 *         description: Alert marked as read
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 alert:
 *                   $ref: '#/components/schemas/Alert'
 *       404:
 *         description: Alert not found
 */
router.patch('/:id/read', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `UPDATE alerts 
       SET is_read = true, read_at = CURRENT_TIMESTAMP 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Alert not found',
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      message: 'Alert marked as read',
      alert: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/read-all:
 *   patch:
 *     summary: Mark all alerts as read
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All alerts marked as read
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 updated_count:
 *                   type: integer
 */
router.patch('/read-all', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE alerts 
       SET is_read = true, read_at = CURRENT_TIMESTAMP 
       WHERE is_read = false 
       RETURNING id`
    );

    res.json({
      message: 'All alerts marked as read',
      updated_count: result.rows.length
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/{id}:
 *   delete:
 *     summary: Delete an alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Alert ID
 *     responses:
 *       200:
 *         description: Alert deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Alert not found
 */
router.delete('/:id', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query('DELETE FROM alerts WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Alert not found',
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      message: 'Alert deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/stats:
 *   get:
 *     summary: Get alert statistics
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Alert statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total_alerts:
 *                   type: integer
 *                 unread_alerts:
 *                   type: integer
 *                 alerts_by_type:
 *                   type: object
 *                   additionalProperties:
 *                     type: integer
 *                 alerts_by_priority:
 *                   type: object
 *                   additionalProperties:
 *                     type: integer
 */
router.get('/stats', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    // Get total and unread counts
    const totalResult = await query('SELECT COUNT(*) as total FROM alerts');
    const unreadResult = await query('SELECT COUNT(*) as unread FROM alerts WHERE is_read = false');

    // Get alerts by type
    const typeResult = await query(`
      SELECT alert_type, COUNT(*) as count 
      FROM alerts 
      GROUP BY alert_type
    `);

    // Get alerts by priority
    const priorityResult = await query(`
      SELECT priority, COUNT(*) as count 
      FROM alerts 
      GROUP BY priority
    `);

    const alertsByType = {};
    typeResult.rows.forEach(row => {
      alertsByType[row.alert_type] = parseInt(row.count);
    });

    const alertsByPriority = {};
    priorityResult.rows.forEach(row => {
      alertsByPriority[row.priority] = parseInt(row.count);
    });

    res.json({
      total_alerts: parseInt(totalResult.rows[0].total),
      unread_alerts: parseInt(unreadResult.rows[0].unread),
      alerts_by_type: alertsByType,
      alerts_by_priority: alertsByPriority
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/generate-low-stock:
 *   post:
 *     summary: Generate alerts for low stock items
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Low stock alerts generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 alerts_generated:
 *                   type: integer
 */
router.post('/generate-low-stock', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    // Find items with low stock or out of stock
    const lowStockItems = await query(
      `SELECT id, name, sku, current_stock, minimum_stock, maximum_stock
       FROM items 
       WHERE is_active = true 
       AND (current_stock <= minimum_stock OR current_stock = 0)`
    );

    let alertsGenerated = 0;

    for (const item of lowStockItems.rows) {
      let alertType, message, priority;

      if (item.current_stock === 0) {
        alertType = 'out_of_stock';
        message = `Item "${item.name}" (${item.sku}) is out of stock. Current stock: ${item.current_stock}, Minimum required: ${item.minimum_stock}`;
        priority = 'critical';
      } else if (item.current_stock <= item.minimum_stock) {
        alertType = 'low_stock';
        message = `Item "${item.name}" (${item.sku}) is running low on stock. Current stock: ${item.current_stock}, Minimum required: ${item.minimum_stock}`;
        priority = item.current_stock <= (item.minimum_stock * 0.5) ? 'high' : 'medium';
      }

      // Check if alert already exists for this item and type
      const existingAlert = await query(
        'SELECT id FROM alerts WHERE item_id = $1 AND alert_type = $2 AND is_read = false',
        [item.id, alertType]
      );

      if (existingAlert.rows.length === 0) {
        // Create new alert
        await query(
          `INSERT INTO alerts (item_id, alert_type, message, priority) 
           VALUES ($1, $2, $3, $4)`,
          [item.id, alertType, message, priority]
        );
        alertsGenerated++;
      }
    }

    res.json({
      message: `Generated ${alertsGenerated} low stock alerts`,
      alerts_generated: alertsGenerated
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/generate-out-of-stock:
 *   post:
 *     summary: Generate alerts for out of stock items
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Out of stock alerts generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 alerts_generated:
 *                   type: integer
 */
router.post('/generate-out-of-stock', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    // Find items that are out of stock
    const outOfStockItems = await query(
      `SELECT id, name, sku, current_stock, minimum_stock
       FROM items 
       WHERE is_active = true AND current_stock = 0`
    );

    let alertsGenerated = 0;

    for (const item of outOfStockItems.rows) {
      const alertType = 'out_of_stock';
      const message = `Item "${item.name}" (${item.sku}) is out of stock. Current stock: ${item.current_stock}, Minimum required: ${item.minimum_stock}`;
      const priority = 'critical';

      // Check if alert already exists for this item and type
      const existingAlert = await query(
        'SELECT id FROM alerts WHERE item_id = $1 AND alert_type = $2 AND is_read = false',
        [item.id, alertType]
      );

      if (existingAlert.rows.length === 0) {
        // Create new alert
        await query(
          `INSERT INTO alerts (item_id, alert_type, message, priority) 
           VALUES ($1, $2, $3, $4)`,
          [item.id, alertType, message, priority]
        );
        alertsGenerated++;
      }
    }

    res.json({
      message: `Generated ${alertsGenerated} out of stock alerts`,
      alerts_generated: alertsGenerated
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/generate-overstock:
 *   post:
 *     summary: Generate alerts for overstock items
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Overstock alerts generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 alerts_generated:
 *                   type: integer
 */
router.post('/generate-overstock', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    // Find items that are overstocked (current stock > maximum stock)
    const overstockItems = await query(
      `SELECT id, name, sku, current_stock, maximum_stock
       FROM items 
       WHERE is_active = true AND current_stock > maximum_stock AND maximum_stock > 0`
    );

    let alertsGenerated = 0;

    for (const item of overstockItems.rows) {
      const alertType = 'overstock';
      const message = `Item "${item.name}" (${item.sku}) is overstocked. Current stock: ${item.current_stock}, Maximum allowed: ${item.maximum_stock}`;
      const priority = 'medium';

      // Check if alert already exists for this item and type
      const existingAlert = await query(
        'SELECT id FROM alerts WHERE item_id = $1 AND alert_type = $2 AND is_read = false',
        [item.id, alertType]
      );

      if (existingAlert.rows.length === 0) {
        // Create new alert
        await query(
          `INSERT INTO alerts (item_id, alert_type, message, priority) 
           VALUES ($1, $2, $3, $4)`,
          [item.id, alertType, message, priority]
        );
        alertsGenerated++;
      }
    }

    res.json({
      message: `Generated ${alertsGenerated} overstock alerts`,
      alerts_generated: alertsGenerated
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/alerts/generate-expiry:
 *   post:
 *     summary: Generate alerts for items approaching expiry
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Expiry alerts generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 alerts_generated:
 *                   type: integer
 */
router.post('/generate-expiry', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    // For now, we'll return 0 alerts since we don't have expiry date tracking yet
    // This is a placeholder for future implementation
    res.json({
      message: 'Generated 0 expiry alerts (expiry tracking not yet implemented)',
      alerts_generated: 0
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
