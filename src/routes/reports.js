const express = require('express');
const { query } = require('../database/connection');
const { authenticateToken, requireStaff } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/reports/inventory-summary:
 *   get:
 *     summary: Get inventory summary report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by category
 *     responses:
 *       200:
 *         description: Inventory summary retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total_items:
 *                   type: integer
 *                 total_value:
 *                   type: number
 *                 low_stock_items:
 *                   type: integer
 *                 out_of_stock_items:
 *                   type: integer
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       category_name:
 *                         type: string
 *                       item_count:
 *                         type: integer
 *                       total_value:
 *                         type: number
 */
router.get('/inventory-summary', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { category_id } = req.query;

    let whereClause = 'WHERE i.is_active = true';
    let queryParams = [];

    if (category_id) {
      whereClause += ' AND i.category_id = $1';
      queryParams.push(category_id);
    }

    // Get overall summary
    const summaryQuery = `
      SELECT 
        COUNT(*) as total_items,
        SUM(i.current_stock * COALESCE(i.cost_price, 0)) as total_value,
        COUNT(CASE WHEN i.current_stock <= i.minimum_stock AND i.current_stock > 0 THEN 1 END) as low_stock_items,
        COUNT(CASE WHEN i.current_stock = 0 THEN 1 END) as out_of_stock_items
      FROM items i
      ${whereClause}
    `;

    const summaryResult = await query(summaryQuery, queryParams);
    const summary = summaryResult.rows[0];

    // Get category breakdown
    const categoryQuery = `
      SELECT 
        c.name as category_name,
        COUNT(i.id) as item_count,
        SUM(i.current_stock * COALESCE(i.cost_price, 0)) as total_value
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id AND i.is_active = true ${category_id ? 'AND i.category_id = $1' : ''}
      WHERE c.is_active = true
      GROUP BY c.id, c.name
      ORDER BY c.name
    `;

    const categoryResult = await query(categoryQuery, queryParams);
    const categories = categoryResult.rows;

    res.json({
      total_items: parseInt(summary.total_items),
      total_value: parseFloat(summary.total_value || 0),
      low_stock_items: parseInt(summary.low_stock_items),
      out_of_stock_items: parseInt(summary.out_of_stock_items),
      categories: categories.map(cat => ({
        category_name: cat.category_name,
        item_count: parseInt(cat.item_count),
        total_value: parseFloat(cat.total_value || 0)
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/reports/stock-movements:
 *   get:
 *     summary: Get stock movement report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date_from
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date
 *       - in: query
 *         name: date_to
 *         schema:
 *           type: string
 *           format: date
 *         description: End date
 *       - in: query
 *         name: item_id
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by item
 *       - in: query
 *         name: movement_type
 *         schema:
 *           type: string
 *           enum: [in, out, adjustment, transfer]
 *         description: Filter by movement type
 *     responses:
 *       200:
 *         description: Stock movement report retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 movements:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         format: uuid
 *                       item_name:
 *                         type: string
 *                       item_sku:
 *                         type: string
 *                       movement_type:
 *                         type: string
 *                       quantity:
 *                         type: integer
 *                       reason:
 *                         type: string
 *                       created_by_name:
 *                         type: string
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *                 summary:
 *                   type: object
 *                   properties:
 *                     total_movements:
 *                       type: integer
 *                     total_in:
 *                       type: integer
 *                     total_out:
 *                       type: integer
 *                     total_adjustments:
 *                       type: integer
 */
router.get('/stock-movements', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { date_from, date_to, item_id, movement_type } = req.query;

    // Build WHERE clause
    let whereConditions = [];
    let queryParams = [];
    let paramCount = 0;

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

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get movements
    const movementsQuery = `
      SELECT 
        sm.id, sm.movement_type, sm.quantity, sm.reason, sm.created_at,
        i.name as item_name, i.sku as item_sku,
        u.first_name || ' ' || u.last_name as created_by_name
      FROM stock_movements sm
      JOIN items i ON sm.item_id = i.id
      JOIN users u ON sm.created_by = u.id
      ${whereClause}
      ORDER BY sm.created_at DESC
    `;

    const movementsResult = await query(movementsQuery, queryParams);
    const movements = movementsResult.rows;

    // Get summary
    const summaryQuery = `
      SELECT 
        COUNT(*) as total_movements,
        SUM(CASE WHEN movement_type = 'in' THEN quantity ELSE 0 END) as total_in,
        SUM(CASE WHEN movement_type = 'out' THEN quantity ELSE 0 END) as total_out,
        SUM(CASE WHEN movement_type = 'adjustment' THEN ABS(quantity) ELSE 0 END) as total_adjustments
      FROM stock_movements sm
      ${whereClause}
    `;

    const summaryResult = await query(summaryQuery, queryParams);
    const summary = summaryResult.rows[0];

    res.json({
      movements: movements.map(movement => ({
        id: movement.id,
        item_name: movement.item_name,
        item_sku: movement.item_sku,
        movement_type: movement.movement_type,
        quantity: movement.quantity,
        reason: movement.reason,
        created_by_name: movement.created_by_name,
        created_at: movement.created_at
      })),
      summary: {
        total_movements: parseInt(summary.total_movements),
        total_in: parseInt(summary.total_in || 0),
        total_out: parseInt(summary.total_out || 0),
        total_adjustments: parseInt(summary.total_adjustments || 0)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/reports/low-stock:
 *   get:
 *     summary: Get low stock report
 *     tags: [Reports]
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
 *         description: Low stock report retrieved successfully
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
 *                   cost_price:
 *                     type: number
 *                   days_remaining:
 *                     type: integer
 */
router.get('/low-stock', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { threshold } = req.query;
    const lowStockThreshold = threshold ? parseInt(threshold) : 10;

    const result = await query(
      `SELECT 
        i.id, i.sku, i.name, i.current_stock, i.minimum_stock,
        c.name as category_name, i.supplier, i.cost_price
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.is_active = true 
        AND i.current_stock <= $1
        AND i.current_stock > 0
      ORDER BY i.current_stock ASC, i.name`,
      [lowStockThreshold]
    );

    const items = result.rows.map(item => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      current_stock: item.current_stock,
      minimum_stock: item.minimum_stock,
      category_name: item.category_name,
      supplier: item.supplier,
      cost_price: parseFloat(item.cost_price || 0),
      days_remaining: item.current_stock > 0 ? Math.floor(item.current_stock / (item.minimum_stock || 1)) : 0
    }));

    res.json(items);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/reports/top-items:
 *   get:
 *     summary: Get top items by stock value
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 50
 *         description: Number of top items to return
 *     responses:
 *       200:
 *         description: Top items report retrieved successfully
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
 *                   cost_price:
 *                     type: number
 *                   total_value:
 *                     type: number
 *                   category_name:
 *                     type: string
 */
router.get('/top-items', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const limitNum = Math.min(parseInt(limit), 50);

    const result = await query(
      `SELECT 
        i.id, i.sku, i.name, i.current_stock, i.cost_price,
        (i.current_stock * COALESCE(i.cost_price, 0)) as total_value,
        c.name as category_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.is_active = true AND i.current_stock > 0
      ORDER BY total_value DESC
      LIMIT $1`,
      [limitNum]
    );

    const items = result.rows.map(item => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      current_stock: item.current_stock,
      cost_price: parseFloat(item.cost_price || 0),
      total_value: parseFloat(item.total_value || 0),
      category_name: item.category_name
    }));

    res.json(items);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/reports/recent-activity:
 *   get:
 *     summary: Get recent activity for dashboard
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of recent activities to return
 *     responses:
 *       200:
 *         description: Recent activity retrieved successfully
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
 *                   type:
 *                     type: string
 *                     enum: [item_created, item_updated, stock_adjusted, category_created, category_updated]
 *                   message:
 *                     type: string
 *                   icon:
 *                     type: string
 *                   timestamp:
 *                     type: string
 *                     format: date-time
 *                   user_name:
 *                     type: string
 */
router.get('/recent-activity', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const limitNum = Math.min(parseInt(limit), 50);

    // Get recent stock movements
    const stockMovements = await query(
      `SELECT 
        sm.id, sm.created_at, sm.movement_type, sm.quantity,
        i.name as item_name, i.sku as item_sku,
        u.first_name || ' ' || u.last_name as user_name
      FROM stock_movements sm
      JOIN items i ON sm.item_id = i.id
      JOIN users u ON sm.created_by = u.id
      ORDER BY sm.created_at DESC
      LIMIT $1`,
      [limitNum]
    );

    // Get recent item updates
    const itemUpdates = await query(
      `SELECT 
        i.id, i.updated_at, i.name, i.sku,
        u.first_name || ' ' || u.last_name as user_name
      FROM items i
      JOIN users u ON i.created_by = u.id
      WHERE i.updated_at > i.created_at
      ORDER BY i.updated_at DESC
      LIMIT $1`,
      [limitNum]
    );

    // Get recent item creations
    const itemCreations = await query(
      `SELECT 
        i.id, i.created_at, i.name, i.sku,
        u.first_name || ' ' || u.last_name as user_name
      FROM items i
      JOIN users u ON i.created_by = u.id
      ORDER BY i.created_at DESC
      LIMIT $1`,
      [limitNum]
    );

    // Get recent category updates
    const categoryUpdates = await query(
      `SELECT 
        c.id, c.updated_at, c.name
      FROM categories c
      WHERE c.updated_at > c.created_at
      ORDER BY c.updated_at DESC
      LIMIT $1`,
      [limitNum]
    );

    // Combine all activities
    const activities = [];

    // Add stock movements
    stockMovements.rows.forEach(movement => {
      const icons = {
        'in': '📦',
        'out': '📤',
        'adjustment': '🔄',
        'transfer': '↔️'
      };
      
      activities.push({
        id: `stock_${movement.id}`,
        type: 'stock_adjusted',
        message: `Stock ${movement.movement_type === 'in' ? 'added to' : movement.movement_type === 'out' ? 'removed from' : 'adjusted for'} "${movement.item_name}" (${movement.quantity} units)`,
        icon: icons[movement.movement_type] || '📊',
        timestamp: movement.created_at,
        user_name: movement.user_name
      });
    });

    // Add item updates
    itemUpdates.rows.forEach(item => {
      activities.push({
        id: `item_update_${item.id}`,
        type: 'item_updated',
        message: `Item "${item.name}" (${item.sku}) was updated`,
        icon: '✏️',
        timestamp: item.updated_at,
        user_name: item.user_name
      });
    });

    // Add item creations
    itemCreations.rows.forEach(item => {
      activities.push({
        id: `item_create_${item.id}`,
        type: 'item_created',
        message: `New item "${item.name}" (${item.sku}) was created`,
        icon: '➕',
        timestamp: item.created_at,
        user_name: item.user_name
      });
    });

    // Add category updates
    categoryUpdates.rows.forEach(category => {
      activities.push({
        id: `category_update_${category.id}`,
        type: 'category_updated',
        message: `Category "${category.name}" was updated`,
        icon: '📁',
        timestamp: category.updated_at,
        user_name: 'System'
      });
    });

    // Sort by timestamp and limit
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const recentActivities = activities.slice(0, limitNum);

    res.json(recentActivities);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/reports/monthly:
 *   get:
 *     summary: Get monthly inventory report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           default: 2024
 *         description: Year for the report
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *           default: 1
 *         description: Month for the report (1-12)
 *     responses:
 *       200:
 *         description: Monthly report retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 period:
 *                   type: string
 *                 summary:
 *                   type: object
 *                   properties:
 *                     total_items:
 *                       type: integer
 *                     total_value:
 *                       type: number
 *                     stock_movements:
 *                       type: integer
 *                     stock_in:
 *                       type: integer
 *                     stock_out:
 *                       type: integer
 *                     new_items:
 *                       type: integer
 *                     low_stock_alerts:
 *                       type: integer
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       category_name:
 *                         type: string
 *                       item_count:
 *                         type: integer
 *                       total_value:
 *                         type: number
 *                       stock_movements:
 *                         type: integer
 *                 top_movements:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       item_name:
 *                         type: string
 *                       item_sku:
 *                         type: string
 *                       total_movements:
 *                         type: integer
 *                       net_change:
 *                         type: integer
 *                 trends:
 *                   type: object
 *                   properties:
 *                     stock_growth:
 *                       type: number
 *                     value_growth:
 *                       type: number
 *                     movement_trend:
 *                       type: string
 */
router.get('/monthly', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { year = new Date().getFullYear(), month = new Date().getMonth() + 1 } = req.query;
    const yearNum = parseInt(year);
    const monthNum = parseInt(month);
    
    // Validate month
    if (monthNum < 1 || monthNum > 12) {
      return res.status(400).json({ message: 'Month must be between 1 and 12' });
    }
    
    // Calculate date range for the month
    const startDate = new Date(yearNum, monthNum - 1, 1);
    const endDate = new Date(yearNum, monthNum, 0, 23, 59, 59);
    
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    // Get overall summary for the month
    const summaryQuery = `
      SELECT 
        COUNT(DISTINCT i.id) as total_items,
        SUM(i.current_stock * COALESCE(i.cost_price, 0)) as total_value,
        COUNT(sm.id) as stock_movements,
        SUM(CASE WHEN sm.movement_type = 'in' THEN sm.quantity ELSE 0 END) as stock_in,
        SUM(CASE WHEN sm.movement_type = 'out' THEN sm.quantity ELSE 0 END) as stock_out,
        COUNT(CASE WHEN i.created_at >= $1 AND i.created_at <= $2 THEN 1 END) as new_items,
        COUNT(CASE WHEN i.current_stock <= i.minimum_stock AND i.current_stock > 0 THEN 1 END) as low_stock_alerts
      FROM items i
      LEFT JOIN stock_movements sm ON i.id = sm.item_id 
        AND sm.created_at >= $1 AND sm.created_at <= $2
      WHERE i.is_active = true
    `;
    
    const summaryResult = await query(summaryQuery, [startDateStr, endDateStr]);
    const summary = summaryResult.rows[0];
    
    // Get category breakdown for the month
    const categoryQuery = `
      SELECT 
        c.name as category_name,
        COUNT(DISTINCT i.id) as item_count,
        SUM(i.current_stock * COALESCE(i.cost_price, 0)) as total_value,
        COUNT(sm.id) as stock_movements
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id AND i.is_active = true
      LEFT JOIN stock_movements sm ON i.id = sm.item_id 
        AND sm.created_at >= $1 AND sm.created_at <= $2
      WHERE c.is_active = true
      GROUP BY c.id, c.name
      ORDER BY c.name
    `;
    
    const categoryResult = await query(categoryQuery, [startDateStr, endDateStr]);
    const categories = categoryResult.rows;
    
    // Get top items by movement activity
    const topMovementsQuery = `
      SELECT 
        i.name as item_name,
        i.sku as item_sku,
        COUNT(sm.id) as total_movements,
        SUM(CASE WHEN sm.movement_type = 'in' THEN sm.quantity ELSE 0 END) - 
        SUM(CASE WHEN sm.movement_type = 'out' THEN sm.quantity ELSE 0 END) as net_change
      FROM items i
      LEFT JOIN stock_movements sm ON i.id = sm.item_id 
        AND sm.created_at >= $1 AND sm.created_at <= $2
      WHERE i.is_active = true
      GROUP BY i.id, i.name, i.sku
      HAVING COUNT(sm.id) > 0
      ORDER BY total_movements DESC, net_change DESC
      LIMIT 10
    `;
    
    const topMovementsResult = await query(topMovementsQuery, [startDateStr, endDateStr]);
    const topMovements = topMovementsResult.rows;
    
    // Calculate trends (simplified - comparing with previous month)
    const prevMonth = new Date(yearNum, monthNum - 2, 1);
    const prevMonthEnd = new Date(yearNum, monthNum - 1, 0, 23, 59, 59);
    const prevStartDateStr = prevMonth.toISOString().split('T')[0];
    const prevEndDateStr = prevMonthEnd.toISOString().split('T')[0];
    
    const prevSummaryQuery = `
      SELECT 
        COUNT(DISTINCT i.id) as prev_total_items,
        SUM(i.current_stock * COALESCE(i.cost_price, 0)) as prev_total_value
      FROM items i
      WHERE i.is_active = true
    `;
    
    const prevSummaryResult = await query(prevSummaryQuery);
    const prevSummary = prevSummaryResult.rows[0];
    
    const stockGrowth = prevSummary.prev_total_items > 0 
      ? ((summary.total_items - prevSummary.prev_total_items) / prevSummary.prev_total_items) * 100 
      : 0;
    
    const valueGrowth = prevSummary.prev_total_value > 0 
      ? ((summary.total_value - prevSummary.prev_total_value) / prevSummary.prev_total_value) * 100 
      : 0;
    
    const movementTrend = summary.stock_in > summary.stock_out ? 'increasing' : 
                         summary.stock_in < summary.stock_out ? 'decreasing' : 'stable';
    
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    res.json({
      period: `${monthNames[monthNum - 1]} ${yearNum}`,
      summary: {
        total_items: parseInt(summary.total_items),
        total_value: parseFloat(summary.total_value || 0),
        stock_movements: parseInt(summary.stock_movements),
        stock_in: parseInt(summary.stock_in || 0),
        stock_out: parseInt(summary.stock_out || 0),
        new_items: parseInt(summary.new_items),
        low_stock_alerts: parseInt(summary.low_stock_alerts)
      },
      categories: categories.map(cat => ({
        category_name: cat.category_name,
        item_count: parseInt(cat.item_count),
        total_value: parseFloat(cat.total_value || 0),
        stock_movements: parseInt(cat.stock_movements)
      })),
      top_movements: topMovements.map(movement => ({
        item_name: movement.item_name,
        item_sku: movement.item_sku,
        total_movements: parseInt(movement.total_movements),
        net_change: parseInt(movement.net_change || 0)
      })),
      trends: {
        stock_growth: parseFloat(stockGrowth.toFixed(2)),
        value_growth: parseFloat(valueGrowth.toFixed(2)),
        movement_trend: movementTrend
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
