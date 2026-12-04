import { HttpError } from '../utils/http.js';

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new HttpError(400, 'Request validation failed.', result.error.flatten()));
    }
    req.validatedBody = result.data;
    next();
  };
}

