import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import z from 'zod';

import * as schemas from './schemas';
import { insertUserSchema, updateUserSchema } from './schemas.zod';

export type DrizzleDB = NodePgDatabase<typeof schemas>;

export type User = typeof schemas.users.$inferSelect;
export type RefreshToken = typeof schemas.refreshTokens.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
