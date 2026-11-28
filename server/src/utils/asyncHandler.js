/**
 * Async handler utility to wrap asynchronous express route handlers
 * and catch unhandled promise rejections without try/catch boilerplate
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
