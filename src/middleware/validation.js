const Joi = require('joi');

/**
 * Validation schemas for different endpoints
 */
const schemas = {
  // User validation schemas
  userRegistration: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    first_name: Joi.string().min(2).max(50).required(),
    last_name: Joi.string().min(2).max(50).required(),
    role: Joi.string().valid('admin', 'user').default('user')
  }),

  userLogin: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required()
  }),

  userUpdate: Joi.object({
    username: Joi.string().alphanum().min(3).max(30),
    email: Joi.string().email(),
    first_name: Joi.string().min(2).max(50),
    last_name: Joi.string().min(2).max(50),
    role: Joi.string().valid('admin', 'user'),
    is_active: Joi.boolean(),
    password: Joi.string().min(6).allow('')
  }),

  userSearch: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    search: Joi.string().max(100).allow(''),
    role: Joi.string().valid('admin', 'user').allow(''),
    is_active: Joi.string().valid('true', 'false', '').allow('')
  }),

  // Item validation schemas
  itemCreate: Joi.object({
    sku: Joi.string().min(3).max(100).required(),
    name: Joi.string().min(2).max(200).required(),
    description: Joi.string().max(1000),
    category_id: Joi.string().uuid().required(),
    unit_of_measure: Joi.string().max(20).default('pieces'),
    current_stock: Joi.number().integer().min(0).default(0),
    minimum_stock: Joi.number().integer().min(0).default(0),
    maximum_stock: Joi.number().integer().min(0).default(1000),
    cost_price: Joi.number().precision(2).min(0),
    selling_price: Joi.number().precision(2).min(0),
    supplier: Joi.string().max(100),
    barcode: Joi.string().max(50),
    location: Joi.string().max(100)
  }),

  itemUpdate: Joi.object({
    name: Joi.string().min(2).max(200),
    description: Joi.string().max(1000),
    category_id: Joi.string().uuid(),
    unit_of_measure: Joi.string().max(20),
    current_stock: Joi.number().integer().min(0),
    minimum_stock: Joi.number().integer().min(0),
    maximum_stock: Joi.number().integer().min(0),
    cost_price: Joi.number().precision(2).min(0),
    selling_price: Joi.number().precision(2).min(0),
    supplier: Joi.string().max(100),
    barcode: Joi.string().max(50),
    location: Joi.string().max(100),
    is_active: Joi.boolean()
  }),

  // Category validation schemas
  categoryCreate: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(500),
    parent_id: Joi.string().uuid()
  }),

  categoryUpdate: Joi.object({
    name: Joi.string().min(2).max(100),
    description: Joi.string().max(500),
    parent_id: Joi.string().uuid(),
    is_active: Joi.boolean()
  }),

  // Stock movement validation schemas
  stockAdjustment: Joi.object({
    item_id: Joi.string().uuid().required(),
    quantity: Joi.number().integer().required(),
    movement_type: Joi.string().valid('in', 'out', 'adjustment').required(),
    reason: Joi.string().max(200).allow(''),
    reference_number: Joi.string().max(100).allow(''),
    notes: Joi.string().max(500).allow('')
  }),

  // Query parameter validation schemas
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sort: Joi.string().valid('name', 'sku', 'current_stock', 'created_at', 'updated_at'),
    order: Joi.string().valid('asc', 'desc').default('asc')
  }),

  itemSearch: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    search: Joi.string().max(100),
    category_id: Joi.string().uuid(),
    supplier: Joi.string().max(100),
    stock_status: Joi.string().valid('in_stock', 'low_stock', 'out_of_stock'),
    sort: Joi.string().valid('name', 'sku', 'current_stock', 'created_at', 'updated_at'),
    order: Joi.string().valid('asc', 'desc').default('asc')
  }),

  stockMovementsSearch: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    search: Joi.string().max(100),
    item_id: Joi.string().uuid(),
    movement_type: Joi.string().valid('in', 'out', 'adjustment', 'transfer'),
    date_from: Joi.string().isoDate(),
    date_to: Joi.string().isoDate(),
    sort: Joi.string().valid('created_at', 'quantity', 'movement_type'),
    order: Joi.string().valid('asc', 'desc').default('desc')
  })
};

/**
 * Generic validation middleware factory
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({
        error: 'Validation error',
        details: errorMessage,
        timestamp: new Date().toISOString()
      });
    }

    // Replace the original property with the validated and sanitized value
    req[property] = value;
    next();
  };
};

module.exports = {
  schemas,
  validate
};
