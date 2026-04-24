import { ZodError } from "zod";

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Validation failed",
      issues: error.flatten(),
    });
  }

  const status = error.status || 500;
  return res.status(status).json({
    message: error.message || "Internal server error",
  });
}
