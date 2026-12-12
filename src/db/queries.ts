/**
 * Drizzle ORM query layer for Grievance Desk (Cloud SQL PostgreSQL).
 * Follows two-layer sanitized error handling so internal SQL details never leak to API responses.
 */
import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs, citizenMessages, grievances, users } from './schema.ts';
import {
  buildSyntheticSeedData,
  type ActorType,
  type AuditLogRecord,
  type CitizenMessageRecord,
  type ConsentMethod,
  type GrievanceRecord,
  type GrievanceStatus,
  type Language,
} from '../data/civicData.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

/** Seeds synthetic demo cases once if the grievances table is empty. */
export async function ensureSyntheticSeeded(): Promise<void> {
  try {
    const existing = await db.select({ id: grievances.id }).from(grievances).limit(1);
    if (existing.length > 0) return;

    const seed = buildSyntheticSeedData();
    const idMap = new Map<string, number>();

    for (const g of seed.grievances) {
      const inserted = await db
        .insert(grievances)
        .values({
          trackingId: g.trackingId,
          title: g.title,
          description: g.description,
          language: g.language,
          wardZone: g.wardZone,
          citizenName: g.citizenName,
          citizenContact: g.citizenContact || null,
          isAssisted: g.isAssisted,
          assistantName: g.assistantName || null,
          assistantId: g.assistantId || null,
          consentMethod: g.consentMethod,
          consentTimestamp: new Date(g.consentTimestamp),
          aiDepartmentId: g.aiDepartmentId,
          aiConfidence: g.aiConfidence,
          aiReason: g.aiReason,
          assignedDepartmentId: g.assignedDepartmentId,
          humanTriageRequired: g.humanTriageRequired,
          status: g.status,
          resolutionNote: g.resolutionNote || null,
          resolvedByOfficer: g.resolvedByOfficer || null,
          resolvedAt: g.resolvedAt ? new Date(g.resolvedAt) : null,
          createdAt: new Date(g.createdAt),
          updatedAt: new Date(g.updatedAt),
        })
        .onConflictDoNothing({ target: grievances.trackingId })
        .returning({ id: grievances.id, trackingId: grievances.trackingId });

      if (inserted[0]) {
        idMap.set(inserted[0].trackingId, inserted[0].id);
        for (const msg of g.messages) {
          await db.insert(citizenMessages).values({
            grievanceId: inserted[0].id,
            trackingId: g.trackingId,
            body: msg.body,
            approvedByOfficer: msg.approvedByOfficer,
            approvedAt: new Date(msg.approvedAt),
          });
        }
      }
    }

    for (const a of seed.auditLogs) {
      await db.insert(auditLogs).values({
        grievanceId: a.trackingId ? (idMap.get(a.trackingId) ?? null) : null,
        trackingId: a.trackingId,
        actorType: a.actorType,
        actorName: a.actorName,
        action: a.action,
        details: a.details,
        createdAt: new Date(a.timestamp),
      });
    }
  } catch (error) {
    console.error('Failed to seed synthetic grievances:', error);
    throw new Error('Unable to initialize civic ledger.', { cause: error });
  }
}

export async function listLedgerData(): Promise<{
  grievances: GrievanceRecord[];
  auditLogs: AuditLogRecord[];
}> {
  try {
    await ensureSyntheticSeeded();

    const [gRows, mRows, aRows] = await Promise.all([
      db.select().from(grievances).orderBy(desc(grievances.createdAt)),
      db.select().from(citizenMessages).orderBy(citizenMessages.approvedAt),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(250),
    ]);

    const messagesByTracking = new Map<string, CitizenMessageRecord[]>();
    for (const m of mRows) {
      const arr = messagesByTracking.get(m.trackingId) ?? [];
      arr.push({
        id: String(m.id),
        trackingId: m.trackingId,
        body: m.body,
        approvedByOfficer: m.approvedByOfficer,
        approvedAt: m.approvedAt.toISOString(),
      });
      messagesByTracking.set(m.trackingId, arr);
    }

    const mappedGrievances: GrievanceRecord[] = gRows.map((g) => ({
      trackingId: g.trackingId,
      title: g.title,
      description: g.description,
      language: (g.language as Language) || 'en',
      wardZone: g.wardZone,
      citizenName: g.citizenName,
      citizenContact: g.citizenContact ?? '',
      isAssisted: g.isAssisted,
      assistantName: g.assistantName ?? '',
      assistantId: g.assistantId ?? '',
      consentMethod: (g.consentMethod as ConsentMethod) || 'self',
      consentTimestamp: g.consentTimestamp.toISOString(),
      aiDepartmentId: g.aiDepartmentId,
      aiConfidence: g.aiConfidence,
      aiReason: g.aiReason,
      assignedDepartmentId: g.assignedDepartmentId,
      humanTriageRequired: g.humanTriageRequired,
      status: g.status as GrievanceStatus,
      resolutionNote: g.resolutionNote ?? '',
      resolvedByOfficer: g.resolvedByOfficer ?? '',
      resolvedAt: g.resolvedAt ? g.resolvedAt.toISOString() : null,
      syncStatus: 'synced',
      createdAt: g.createdAt.toISOString(),
      updatedAt: g.updatedAt.toISOString(),
      messages: messagesByTracking.get(g.trackingId) ?? [],
    }));

    const mappedAudits: AuditLogRecord[] = aRows.map((a) => ({
      id: String(a.id),
      trackingId: a.trackingId ?? null,
      actorType: a.actorType as ActorType,
      actorName: a.actorName,
      action: a.action,
      details: a.details,
      timestamp: a.createdAt.toISOString(),
    }));

    return { grievances: mappedGrievances, auditLogs: mappedAudits };
  } catch (error) {
    console.error('Database listLedgerData failed:', error);
    throw new Error('Unable to load grievances right now.', { cause: error });
  }
}

export async function upsertGrievanceWithAudits(
  userId: number,
  record: GrievanceRecord,
  initialAudits: Array<{
    actorType: ActorType;
    actorName: string;
    action: string;
    details: string;
    timestamp?: string;
  }>,
): Promise<GrievanceRecord> {
  try {
    const existing = await db
      .select({ id: grievances.id })
      .from(grievances)
      .where(eq(grievances.trackingId, record.trackingId))
      .limit(1);

    let grievanceId: number;

    if (existing.length > 0) {
      grievanceId = existing[0].id;
      await db
        .update(grievances)
        .set({
          aiDepartmentId: record.aiDepartmentId,
          aiConfidence: record.aiConfidence,
          aiReason: record.aiReason,
          assignedDepartmentId: record.assignedDepartmentId,
          humanTriageRequired: record.humanTriageRequired,
          status: record.status,
          updatedAt: new Date(),
        })
        .where(eq(grievances.id, grievanceId));
    } else {
      const inserted = await db
        .insert(grievances)
        .values({
          trackingId: record.trackingId,
          userId,
          title: record.title,
          description: record.description,
          language: record.language,
          wardZone: record.wardZone,
          citizenName: record.citizenName,
          citizenContact: record.citizenContact || null,
          isAssisted: record.isAssisted,
          assistantName: record.assistantName || null,
          assistantId: record.assistantId || null,
          consentMethod: record.consentMethod,
          consentTimestamp: new Date(record.consentTimestamp || Date.now()),
          aiDepartmentId: record.aiDepartmentId,
          aiConfidence: record.aiConfidence,
          aiReason: record.aiReason,
          assignedDepartmentId: record.assignedDepartmentId,
          humanTriageRequired: record.humanTriageRequired,
          status: record.status,
          createdAt: new Date(record.createdAt || Date.now()),
          updatedAt: new Date(),
        })
        .returning({ id: grievances.id });

      grievanceId = inserted[0].id;

      for (const a of initialAudits) {
        await db.insert(auditLogs).values({
          grievanceId,
          trackingId: record.trackingId,
          actorType: a.actorType,
          actorName: a.actorName,
          action: a.action,
          details: a.details,
          createdAt: a.timestamp ? new Date(a.timestamp) : new Date(),
        });
      }
    }

    return { ...record, syncStatus: 'synced' };
  } catch (error) {
    console.error('Database upsertGrievanceWithAudits failed:', error);
    throw new Error('Unable to save grievance to cloud database.', { cause: error });
  }
}

export async function updateGrievanceOfficerAction(params: {
  trackingId: string;
  officerName: string;
  status?: GrievanceStatus;
  assignedDepartmentId?: string;
  resolutionNote?: string;
  explicitResolutionApproval?: boolean;
}) {
  try {
    const found = await db
      .select()
      .from(grievances)
      .where(eq(grievances.trackingId, params.trackingId))
      .limit(1);

    if (found.length === 0) {
      throw new Error('Grievance not found.');
    }
    const row = found[0];

    if (params.status === 'Resolved' && !params.explicitResolutionApproval) {
      throw new Error('Explicit officer approval is required to resolve a grievance.');
    }

    const nextStatus = params.status ?? (row.status as GrievanceStatus);
    const nextDept = params.assignedDepartmentId ?? row.assignedDepartmentId;
    const isResolving = params.status === 'Resolved';

    await db
      .update(grievances)
      .set({
        status: nextStatus,
        assignedDepartmentId: nextDept,
        humanTriageRequired:
          nextDept === 'human-triage' ? row.humanTriageRequired : false,
        resolutionNote: isResolving
          ? (params.resolutionNote ?? row.resolutionNote)
          : row.resolutionNote,
        resolvedByOfficer: isResolving ? params.officerName : row.resolvedByOfficer,
        resolvedAt: isResolving ? new Date() : row.resolvedAt,
        updatedAt: new Date(),
      })
      .where(eq(grievances.id, row.id));

    const actionLabel = isResolving
      ? 'Resolution Approved'
      : params.assignedDepartmentId &&
          params.assignedDepartmentId !== row.assignedDepartmentId
        ? 'Department Reassigned'
        : 'Status Updated';

    const detailParts: string[] = [];
    if (params.assignedDepartmentId && params.assignedDepartmentId !== row.assignedDepartmentId) {
      detailParts.push(`Reassigned department to ${params.assignedDepartmentId}.`);
    }
    if (params.status && params.status !== row.status) {
      detailParts.push(`Status changed from ${row.status} to ${params.status}.`);
    }
    if (isResolving && params.resolutionNote) {
      detailParts.push(`Explicit officer approval granted: ${params.resolutionNote}`);
    }

    await db.insert(auditLogs).values({
      grievanceId: row.id,
      trackingId: row.trackingId,
      actorType: 'Officer',
      actorName: params.officerName,
      action: actionLabel,
      details: detailParts.join(' ') || 'Officer updated grievance record.',
    });

    return { ok: true };
  } catch (error) {
    console.error('Database updateGrievanceOfficerAction failed:', error);
    if (error instanceof Error && error.message.includes('Explicit officer approval')) {
      throw error;
    }
    throw new Error('Unable to update grievance.', { cause: error });
  }
}

export async function addApprovedCitizenMessage(params: {
  trackingId: string;
  officerName: string;
  body: string;
  explicitOfficerApproval: boolean;
}): Promise<CitizenMessageRecord> {
  if (!params.explicitOfficerApproval) {
    throw new Error('Explicit officer approval is required before sending any message.');
  }

  try {
    const found = await db
      .select({ id: grievances.id, trackingId: grievances.trackingId })
      .from(grievances)
      .where(eq(grievances.trackingId, params.trackingId))
      .limit(1);

    if (found.length === 0) {
      throw new Error('Grievance not found.');
    }

    const row = found[0];
    const inserted = await db
      .insert(citizenMessages)
      .values({
        grievanceId: row.id,
        trackingId: row.trackingId,
        body: params.body,
        approvedByOfficer: params.officerName,
      })
      .returning();

    await db.insert(auditLogs).values({
      grievanceId: row.id,
      trackingId: row.trackingId,
      actorType: 'Officer',
      actorName: params.officerName,
      action: 'Message Approved & Sent',
      details: `Explicit officer approval granted. Sent citizen update: "${params.body.slice(0, 140)}"`,
    });

    return {
      id: String(inserted[0].id),
      trackingId: inserted[0].trackingId,
      body: inserted[0].body,
      approvedByOfficer: inserted[0].approvedByOfficer,
      approvedAt: inserted[0].approvedAt.toISOString(),
    };
  } catch (error) {
    console.error('Database addApprovedCitizenMessage failed:', error);
    throw new Error('Unable to send citizen message.', { cause: error });
  }
}

export async function recordAuditEvent(params: {
  trackingId: string | null;
  actorType: ActorType;
  actorName: string;
  action: string;
  details: string;
}) {
  try {
    let grievanceId: number | null = null;
    if (params.trackingId) {
      const found = await db
        .select({ id: grievances.id })
        .from(grievances)
        .where(eq(grievances.trackingId, params.trackingId))
        .limit(1);
      grievanceId = found[0]?.id ?? null;
    }

    const inserted = await db
      .insert(auditLogs)
      .values({
        grievanceId,
        trackingId: params.trackingId,
        actorType: params.actorType,
        actorName: params.actorName,
        action: params.action,
        details: params.details,
      })
      .returning();

    return {
      id: String(inserted[0].id),
      trackingId: inserted[0].trackingId ?? null,
      actorType: inserted[0].actorType as ActorType,
      actorName: inserted[0].actorName,
      action: inserted[0].action,
      details: inserted[0].details,
      timestamp: inserted[0].createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Database recordAuditEvent failed:', error);
    throw new Error('Unable to write audit log entry.', { cause: error });
  }
}
