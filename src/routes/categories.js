const express = require('express');
const { query } = require('../database/connection');
const { authenticateToken, requireStaff, requireAdmin } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validation');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Category:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         parent_id:
 *           type: string
 *           format: uuid
 *         parent_name:
 *           type: string
 *         is_active:
 *           type: boolean
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: include_inactive
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include inactive categories
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Category'
 */
router.get('/', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { include_inactive } = req.query;
    
    let whereClause = '';
    if (include_inactive !== 'true') {
      whereClause = 'WHERE c.is_active = true';
    }

    const result = await query(
      `SELECT 
        c.id, c.name, c.description, c.parent_id,
        p.name as parent_name, c.is_active, c.created_at, c.updated_at
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      ${whereClause}
      ORDER BY c.name`,
      []
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     summary: Get category by ID
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 *       404:
 *         description: Category not found
 */
router.get('/:id', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT 
        c.id, c.name, c.description, c.parent_id,
        p.name as parent_name, c.is_active, c.created_at, c.updated_at
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Category not found',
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
 * /api/categories:
 *   post:
 *     summary: Create a new category
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               parent_id:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 *       409:
 *         description: Category name already exists
 */
router.post('/', authenticateToken, requireStaff, validate(schemas.categoryCreate), async (req, res, next) => {
  try {
    const { name, description, parent_id } = req.body;

    // Check if category name already exists
    const existingCategory = await query('SELECT id FROM categories WHERE name = $1', [name]);
    if (existingCategory.rows.length > 0) {
      return res.status(409).json({
        error: 'Category with this name already exists',
        timestamp: new Date().toISOString()
      });
    }

    // If parent_id is provided, verify it exists
    if (parent_id) {
      const parentResult = await query('SELECT id FROM categories WHERE id = $1 AND is_active = true', [parent_id]);
      if (parentResult.rows.length === 0) {
        return res.status(400).json({
          error: 'Invalid parent category ID',
          timestamp: new Date().toISOString()
        });
      }
    }

    const result = await query(
      'INSERT INTO categories (name, description, parent_id) VALUES ($1, $2, $3) RETURNING *',
      [name, description, parent_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/categories/{id}:
 *   put:
 *     summary: Update a category
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Category ID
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
 *               parent_id:
 *                 type: string
 *                 format: uuid
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Category updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 *       404:
 *         description: Category not found
 */
router.put('/:id', authenticateToken, requireStaff, validate(schemas.categoryUpdate), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if category exists
    const existingCategory = await query('SELECT id FROM categories WHERE id = $1', [id]);
    if (existingCategory.rows.length === 0) {
      return res.status(404).json({
        error: 'Category not found',
        timestamp: new Date().toISOString()
      });
    }

    // If name is being updated, check for duplicates
    if (updateData.name) {
      const duplicateResult = await query('SELECT id FROM categories WHERE name = $1 AND id != $2', [updateData.name, id]);
      if (duplicateResult.rows.length > 0) {
        return res.status(409).json({
          error: 'Category with this name already exists',
          timestamp: new Date().toISOString()
        });
      }
    }

    // If parent_id is being updated, verify it exists and is not the same as current category
    if (updateData.parent_id) {
      if (updateData.parent_id === id) {
        return res.status(400).json({
          error: 'Category cannot be its own parent',
          timestamp: new Date().toISOString()
        });
      }

      const parentResult = await query('SELECT id FROM categories WHERE id = $1 AND is_active = true', [updateData.parent_id]);
      if (parentResult.rows.length === 0) {
        return res.status(400).json({
          error: 'Invalid parent category ID',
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
      UPDATE categories 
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
 * /api/categories/{id}:
 *   delete:
 *     summary: Delete a category (soft delete)
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category deleted successfully
 *       400:
 *         description: Category has associated items
 *       404:
 *         description: Category not found
 */
router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if category exists
    const existingCategory = await query('SELECT id FROM categories WHERE id = $1', [id]);
    if (existingCategory.rows.length === 0) {
      return res.status(404).json({
        error: 'Category not found',
        timestamp: new Date().toISOString()
      });
    }

    // Check if category has associated items
    const itemsResult = await query('SELECT COUNT(*) FROM items WHERE category_id = $1 AND is_active = true', [id]);
    const itemCount = parseInt(itemsResult.rows[0].count);
    
    if (itemCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category with ${itemCount} associated items`,
        timestamp: new Date().toISOString()
      });
    }

    // Check if category has child categories
    const childrenResult = await query('SELECT COUNT(*) FROM categories WHERE parent_id = $1 AND is_active = true', [id]);
    const childrenCount = parseInt(childrenResult.rows[0].count);
    
    if (childrenCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category with ${childrenCount} child categories`,
        timestamp: new Date().toISOString()
      });
    }

    await query(
      'UPDATE categories SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    res.json({
      message: 'Category deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
