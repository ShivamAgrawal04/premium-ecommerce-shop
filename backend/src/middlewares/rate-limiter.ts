// src/middlewares/rate-limiter.ts

import rateLimit from 'express-rate-limit';
import { env } from '@/config/env.js';
import { ApiError } from '@/shared/errors/api-error.js';

const authWindowMs = env.AUTH_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;
const generalWindowMs = env.GENERAL_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;

// Rate limiter for sensitive authentication endpoints (login, signup, password reset, OTP)
export const authRateLimiter = rateLimit({
  windowMs: authWindowMs,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        `Too many authentication attempts. Please try again after ${env.AUTH_RATE_LIMIT_WINDOW_MINUTES} minutes.`,
      ),
    );
  },
});

// General rate limiter for API endpoints
export const generalRateLimiter = rateLimit({
  windowMs: generalWindowMs,
  max: env.GENERAL_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        `Too many requests from this IP. Please try again after ${env.GENERAL_RATE_LIMIT_WINDOW_MINUTES} minutes.`,
      ),
    );
  },
});
