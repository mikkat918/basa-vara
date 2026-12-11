import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { PrismaClient, Prisma } from '@prisma/client';
import { z } from 'zod';

if (!process.env.DATABASE_URL) {
  console.error('Basa Vara API cannot start: DATABASE_URL is missing. Set it in .env before starting the API.');
  process.exit(1);
}

const app = express();
const db = new PrismaClient();
const production = process.env.NODE_ENV === 'production';
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

const hash = value => createHash('sha256').update(value).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
async function withTransactionRetry(work, attempts = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await work();
    } catch (error) {
      if (error.code !== 'P2034' || attempt >= attempts) throw error;
    }
  }
}
const safeUser = ({ id, email, name, role, status }) => ({ id, email, name, role: role.toLowerCase(), status: status.toLowerCase() });
const passwordSchema = z.string().min(10).max(128).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes');

const authenticate = asyncRoute(async (req, _res, next) => {
  const token = req.cookies?.bv_session;
  if (!token) throw fail(401, 'Authentication required');
  const session = await db.userSession.findUnique({ where: { tokenHash: hash(token) }, include: { user: true } });
  if (!session || session.revokedAt || session.expiresAt <= new Date() || session.user.status !== 'ACTIVE') throw fail(401, 'Session expired');
  req.user = session.user;
  req.session = session;
  next();
});
const roles = (...allowed) => (req, _res, next) => allowed.includes(req.user.role) ? next() : next(fail(403, 'Forbidden'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.post('/api/support/contact', rateLimit({ windowMs: 60 * 60_000, limit: 5, standardHeaders: true, legacyHeaders: false }), asyncRoute(async (req, res) => {
  const input = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().max(254), message: z.string().trim().min(10).max(5000) }).parse(req.body);
  const supportMessage = await db.supportMessage.create({ data: { ...input, subject: 'Public contact message' } });
  res.status(201).json({ id: supportMessage.id, status: 'received' });
}));
app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const input = z.object({ email: z.string().trim().email().max(254), password: passwordSchema, name: z.string().trim().min(2).max(100), phone: z.string().trim().max(32).optional(), role: z.enum(['tenant', 'landlord']) }).parse(req.body);
  const email = input.email.toLowerCase();
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) throw fail(409, 'An account with this email already exists');
  let user;
  try {
    user = await db.user.create({ data: {
      email,
      passwordHash: await bcrypt.hash(input.password, 12),
      name: input.name,
      phone: input.phone,
      role: input.role.toUpperCase(),
      wallet: { create: {} },
      ...(input.role === 'landlord' ? { landlordProfile: { create: {} } } : { tenantProfile: { create: { preferredAreas: [] } } }),
    } });
  } catch (error) {
    if (error.code === 'P2002') throw fail(409, 'An account with this email already exists');
    throw error;
  }
  await issueSession(user, res);
  res.status(201).json({ user: safeUser(user) });
}));
app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const input = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long') }).parse(req.body);
  const user = await db.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user || !await bcrypt.compare(input.password, user.passwordHash)) throw fail(401, 'Invalid email or password');
  if (user.status !== 'ACTIVE') throw fail(403, 'This account is not active');
  await issueSession(user, res);
  res.json({ user: safeUser(user) });
}));
app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: safeUser(req.user) }));
app.post('/api/auth/logout', asyncRoute(async (req, res) => {
  const token = req.cookies?.bv_session;
  if (token) {
    const session = await db.userSession.findUnique({ where: { tokenHash: hash(token), revokedAt: null } });
    if (session) await db.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
  }
  res.clearCookie('bv_session', { httpOnly: true, sameSite: 'lax', secure: production, path: '/' }).status(204).end();
}));
app.post('/api/me/password', authenticate, asyncRoute(async (req, res) => {
  const input = z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().min(10).max(128) }).parse(req.body);
  const user = await db.user.findUnique({ where: { id: req.user.id } });
  if (!await bcrypt.compare(input.currentPassword, user.passwordHash)) throw fail(401, 'Current password is incorrect');
  await db.user.update({ where: { id: req.user.id }, data: { passwordHash: await bcrypt.hash(input.newPassword, 12) } });
  await db.userSession.updateMany({ where: { userId: req.user.id, id: { not: req.session.id }, revokedAt: null }, data: { revokedAt: new Date() } });
  res.json({ ok: true });
}));
async function issueSession(user, res) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 7 * 86400_000);
  await db.userSession.create({ data: { userId: user.id, tokenHash: hash(token), expiresAt } });
  res.cookie('bv_session', token, { httpOnly: true, secure: production, sameSite: 'lax', expires: expiresAt, path: '/' });
}

app.get('/api/properties', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1), pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 20));
  const where = { status: 'APPROVED', ...(req.query.area ? { area: { contains: String(req.query.area), mode: 'insensitive' } } : {}), ...(req.query.bedrooms ? { bedrooms: Number(req.query.bedrooms) } : {}), ...(req.query.maxRent ? { rentBdt: { lte: Number(req.query.maxRent) } } : {}) };
  const [total, items] = await db.$transaction([db.property.count({ where }), db.property.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' }, include: { images: { orderBy: { position: 'asc' } } } })]);
  res.set('Cache-Control', 'no-store').json({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}));
app.get('/api/properties/:id', asyncRoute(async (req, res) => {
  const property = await db.property.findFirst({ where: { id: req.params.id, status: 'APPROVED' }, include: { images: { orderBy: { position: 'asc' } } } });
  if (!property) throw fail(404, 'Property not found');
  res.set('Cache-Control', 'no-store').json({ property });
}));
app.post('/api/properties', authenticate, roles('LANDLORD'), asyncRoute(async (req, res) => {
  const input = z.object({ title: z.string().trim().min(5).max(160), description: z.string().max(8000), address: z.string().max(300), area: z.string().min(2).max(100), rentBdt: z.number().int().positive(), bedrooms: z.number().int().min(0).max(20), bathrooms: z.number().int().min(0).max(20), sizeSqft: z.number().int().positive().optional(), amenities: z.array(z.string().max(50)).max(40).default([]) }).parse(req.body);
  const property = await db.property.create({ data: { ...input, ownerId: req.user.id } });
  res.status(201).json({ property });
}));
app.patch('/api/properties/:id', authenticate, roles('LANDLORD'), asyncRoute(async (req, res) => {
  const input = z.object({ title: z.string().trim().min(5).max(160).optional(), description: z.string().max(8000).optional(), address: z.string().max(300).optional(), area: z.string().min(2).max(100).optional(), rentBdt: z.number().int().positive().optional(), bedrooms: z.number().int().min(0).max(20).optional(), bathrooms: z.number().int().min(0).max(20).optional(), sizeSqft: z.number().int().positive().optional(), amenities: z.array(z.string().max(50)).max(40).optional() }).strict().parse(req.body);
  const result = await db.property.updateMany({ where: { id: req.params.id, ownerId: req.user.id }, data: input });
  if (!result.count) throw fail(404, 'Property not found');
  res.json({ property: await db.property.findUnique({ where: { id: req.params.id }, include: { images: true } }) });
}));
app.post('/api/properties/:id/contact/unlock', authenticate, roles('TENANT'), asyncRoute(async (req, res) => {
  const propertyId = req.params.id;
  const unlocked = await withTransactionRetry(() => db.$transaction(async tx => {
    const property = await tx.property.findFirst({ where: { id: propertyId, status: 'APPROVED' }, include: { owner: { select: { id: true, name: true, phone: true } } } });
    if (!property) throw fail(404, 'Property not found');
    if (property.ownerId === req.user.id) throw fail(403, 'Cannot unlock your own listing');
    const existing = await tx.contactUnlock.findUnique({ where: { userId_propertyId: { userId: req.user.id, propertyId } } });
    if (!existing) {
      const wallet = await tx.wallet.findUnique({ where: { userId: req.user.id } });
      if (!wallet || wallet.balance < 1) throw fail(409, 'Insufficient coin balance');
      const debit = await tx.wallet.updateMany({ where: { userId: req.user.id, balance: { gte: 1 } }, data: { balance: { decrement: 1 } } });
      if (!debit.count) throw fail(409, 'Insufficient coin balance');
      await tx.contactUnlock.create({ data: { userId: req.user.id, propertyId, coinsCharged: 1 } });
      await tx.coinTransaction.create({ data: { userId: req.user.id, kind: 'UNLOCK', delta: -1, reference: propertyId, idempotencyKey: `unlock:${req.user.id}:${propertyId}` } });
    }
    return property.owner;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }));
  res.set('Cache-Control', 'no-store, private').json({ contact: unlocked });
}));
app.get('/api/properties/:id/contact', authenticate, roles('TENANT'), asyncRoute(async (req, res) => {
  const entitlement = await db.contactUnlock.findUnique({ where: { userId_propertyId: { userId: req.user.id, propertyId: req.params.id } }, include: { property: { select: { owner: { select: { id: true, name: true, phone: true } } } } } });
  res.set('Cache-Control', 'no-store, private');
  if (!entitlement) return res.json({ unlocked: false, contact: null });
  res.json({ unlocked: true, contact: entitlement.property.owner });
}));
app.get('/api/wallet', authenticate, asyncRoute(async (req, res) => {
  const wallet = await db.wallet.findUnique({ where: { userId: req.user.id } });
  res.json({ balance: wallet?.balance ?? 0 });
}));
app.get('/api/wallet/transactions', authenticate, asyncRoute(async (req, res) => {
  const items = await db.coinTransaction.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 100 });
  res.json({ items });
}));

app.get('/api/admin/overview', authenticate, roles('ADMIN'), asyncRoute(async (_req, res) => {
  const [users, landlords, tenants, properties, pendingProperties, applications, payments, unlocks, messages] = await Promise.all([
    db.user.count(), db.user.count({ where: { role: 'LANDLORD' } }), db.user.count({ where: { role: 'TENANT' } }), db.property.count(), db.property.count({ where: { status: 'PENDING' } }), db.application.count(), db.payment.count(), db.contactUnlock.count(), db.message.count()
  ]);
  res.json({ users, landlords, tenants, properties, pendingProperties, applications, payments, unlocks, messages });
}));

app.use((err, _req, res, _next) => {
  const validationError = err instanceof z.ZodError;
  const status = err.status || (validationError ? 422 : err.code === 'P2002' ? 409 : 500);
  if (status >= 500) console.error('API request failed', err);
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : validationError ? 'Validation failed' : err.message, ...(validationError ? { details: err.issues.map(i => ({ path: i.path, message: i.message })) } : {}) });
});

const port = Number(process.env.PORT || 3000);
try {
  await db.$connect();
  await db.$queryRaw`SELECT 1 FROM "User" LIMIT 1`;
} catch {
  console.error('Basa Vara API cannot start: PostgreSQL is unreachable or the database migration has not been applied. Check DATABASE_URL and run npm run db:migrate.');
  await db.$disconnect();
  process.exit(1);
}
const server = app.listen(port, () => console.log(`Basa Vara API listening on ${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await db.$disconnect(); process.exit(0); }));
