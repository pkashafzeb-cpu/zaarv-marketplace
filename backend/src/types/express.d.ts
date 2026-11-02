import { Request, Response, NextFunction } from 'express';

// Extend Express Request to properly type params and user
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
      };
    }
  }
}

// Override ParamsDictionary to always return string
declare module 'express-serve-static-core' {
  interface ParamsDictionary {
    [key: string]: string;
  }
}

export {};
