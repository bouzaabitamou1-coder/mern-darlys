import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { User } from "../models/User.js";
import { TenantMember } from "../models/TenantMember.js";

export interface AuthUser {
  _id: string;
  email: string;
  roles: string[];
  password?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function signToken(userId: string) {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: "7d" });
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as { sub: string };
    const user = await User.findById(payload.sub).lean();
    if (!user) return res.status(401).json({ error: "Invalid token" });
    req.user = { _id: String(user._id), email: user.email, roles: user.roles ?? [], password: user.password };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

export async function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as { sub: string };
    const u = await User.findById(payload.sub).lean();
    req.user = u ? { _id: String(u._id), email: u.email, roles: u.roles ?? [] } : undefined;
  } catch {
    /* ignore */
  }
  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.roles?.includes("admin")) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

export async function isTenantAdmin(tenantId: string, userId: string) {
  if (!tenantId || !userId) return false;
  const m = await TenantMember.findOne({
    tenant_id: tenantId,
    user_id: userId,
    role: { $in: ["owner", "admin"] },
  });
  return !!m;
}
