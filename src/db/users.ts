import { db } from './index.ts';
import { users } from './schema.ts';
import { eq } from 'drizzle-orm';
import { isComplimentaryProEmail } from '../lib/billing';

export async function getOrCreateUser(
  uid: string,
  email: string,
  extra?: {
    grade?: string;
    studentName?: string;
    studentAvatar?: string;
    isEmailVerified?: boolean;
  }
) {
  const safeEmail = (email || '').trim().toLowerCase().slice(0, 254);
  const isComplimentary = isComplimentaryProEmail(safeEmail);
  const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

  if (existing.length > 0) {
    const safeGrade = extra?.grade ? String(extra.grade).trim().slice(0, 40) : undefined;
    const safeName = extra?.studentName ? String(extra.studentName).trim().slice(0, 100) : undefined;
    const safeAvatar = extra?.studentAvatar ? String(extra.studentAvatar).trim().slice(0, 16) : undefined;

    const updates: Record<string, any> = { updatedAt: new Date() };
    if (safeGrade) updates.grade = safeGrade;
    if (safeName) updates.studentName = safeName;
    if (safeAvatar) updates.studentAvatar = safeAvatar;
    if (extra?.isEmailVerified !== undefined) updates.isEmailVerified = Boolean(extra.isEmailVerified);
    // Security: NEVER allow client-supplied planTier escalation on sync.
    if (isComplimentary) {
      updates.planTier = 'pro';
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, uid))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(users)
    .values({
      uid,
      email: safeEmail || `${uid}@neonova.local`,
      grade: extra?.grade ? String(extra.grade).trim().slice(0, 40) : 'Grade 10',
      studentName: extra?.studentName ? String(extra.studentName).trim().slice(0, 100) : 'NeoNova Student',
      studentAvatar: extra?.studentAvatar ? String(extra.studentAvatar).trim().slice(0, 16) : '🎓',
      // Security: Always start new users strictly on 'starter' (except allowlisted complimentary email)
      planTier: isComplimentary ? 'pro' : 'starter',
      isEmailVerified: Boolean(extra?.isEmailVerified),
    })
    .returning();

  return created;
}

export async function deleteUserByUid(uid: string): Promise<boolean> {
  const result = await db.delete(users).where(eq(users.uid, uid)).returning();
  return result.length > 0;
}
