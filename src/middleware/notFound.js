/**
 * @swagger
 * components:
 *   schemas:
 *     NotFoundResponse:
 *       type: object
 *       properties:
 *         error:
 *           type: string
 *           example: "Resource not found"
 *         timestamp:
 *           type: string
 *           format: date-time
 */

const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

module.exports = notFound;
