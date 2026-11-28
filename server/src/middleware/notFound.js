/**
 * 404 Not Found Middleware
 * Intercepts requests to unregistered endpoints and forwards to error handler
 */
export const notFound = (req, res, next) => {
  const error = new Error(`Resource not found: [${req.method}] ${req.originalUrl}`);
  res.status(404);
  next(error);
};

export default notFound;
