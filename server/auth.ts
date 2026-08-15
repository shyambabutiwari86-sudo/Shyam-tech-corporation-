import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db, User, Tenant } from './db.ts';

const JWT_SECRET = process.env.JWT_SECRET || 'shyam-business-ai-jwt-secret-key-2026';

export interface AuthRequest extends Request {
  user?: User;
  tenant?: Tenant;
}

export function generateToken(user: User): string {
  return jwt.sign(
    {
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please provide a valid Bearer token.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      tenantId: string;
      email: string;
      role: string;
    };

    const user = db.getUserById(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found or session invalid.' });
    }

    const tenant = db.getTenantById(user.tenantId);
    if (!tenant) {
      return res.status(401).json({ error: 'Tenant business account not found.' });
    }

    req.user = user;
    req.tenant = tenant;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(allowedRoles: Array<'admin' | 'manager' | 'cashier'>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient privileges for this action.' });
    }
    next();
  };
}
