/**
 * Express server for Grievance Desk (port 3000).
 * - Serves Gemini AI classification at POST /api/classify using server-side GEMINI_API_KEY
 * - Serves Firebase-authenticated Cloud SQL PostgreSQL sync endpoints at /api/grievances and /api/audit
 * - Mounts Vite dev middleware in development and static dist assets in production
 */
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addApprovedCitizenMessage,
  getOrCreateUser,
  listLedgerData,
  recordAuditEvent,
  updateGrievanceOfficerAction,
  upsertGrievanceWithAudits,
} from './src/db/queries.ts';
import {
  CONFIDENCE_THRESHOLD,
  SYNTHETIC_DEPARTMENTS,
  type ActorType,
  type GrievanceRecord,
  type GrievanceStatus,
  type Language,
} from './src/data/civicData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const VALID_DEPT_IDS = SYNTHETIC_DEPARTMENTS.map((d) => d.id);
const VALID_STATUSES: GrievanceStatus[] = [
  'Received',
  'Routed',
  'In Progress',
  'Resolved',
];

const app = express();
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

/**
 * Synthetic Civic Registry Interoperability API (Pillar 04).
 * Verifies a citizen's synthetic Household/Civic ID via API so they never have to upload paper address proofs.
 */
const SYNTHETIC_CIVIC_REGISTRY: Record<
  string,
  { civicId: string; citizenName: string; wardZone: string; maskedContact: string; verifiedBy: string }
> = {
  'NV-1042': {
    civicId: 'NV-1042',
    citizenName: 'Asha Nair (Synthetic)',
    wardZone: 'Nava-Vihar Ward 1 (East Market)',
    maskedContact: '90000-10420',
    verifiedBy: 'Nava-Vihar Citizen Registry API (Synthetic)',
  },
  'NV-2088': {
    civicId: 'NV-2088',
    citizenName: 'Pradeep Patra (Synthetic)',
    wardZone: 'Nava-Vihar Ward 2 (Riverfront Colony)',
    maskedContact: '90000-20880',
    verifiedBy: 'Nava-Vihar Citizen Registry API (Synthetic)',
  },
  'NV-3190': {
    civicId: 'NV-3190',
    citizenName: 'Rekha Chatterjee (Synthetic)',
    wardZone: 'Nava-Vihar Ward 3 (Banyan Square)',
    maskedContact: '90000-31900',
    verifiedBy: 'Nava-Vihar Citizen Registry API (Synthetic)',
  },
  'NV-4410': {
    civicId: 'NV-4410',
    citizenName: 'Harish Swain (Synthetic)',
    wardZone: 'Nava-Vihar Ward 4 (Loom-Weavers Lane)',
    maskedContact: '90000-44100',
    verifiedBy: 'Nava-Vihar Citizen Registry API (Synthetic)',
  },
  'NV-5201': {
    civicId: 'NV-5201',
    citizenName: 'Meena Devi (Synthetic)',
    wardZone: 'Nava-Vihar Ward 5 (Hillside Block)',
    maskedContact: '90000-52010',
    verifiedBy: 'Nava-Vihar Citizen Registry API (Synthetic)',
  },
  'NV-6099': {
    civicId: 'NV-6099',
    citizenName: 'Subrata Roy (Synthetic)',
    wardZone: 'Nava-Vihar Ward 6 (Station Road)',
    maskedContact: '90000-60990',
    verifiedBy: 'Nava-Vihar Citizen Registry API (Synthetic)',
  },
};

app.get('/api/registry/verify/:civicId', (req, res) => {
  const id = String(req.params.civicId || '')
    .trim()
    .toUpperCase();
  const record = SYNTHETIC_CIVIC_REGISTRY[id];
  if (!record) {
    res.status(404).json({
      error: 'Synthetic Civic ID not found. Try NV-1042, NV-2088, or NV-3190, or fill manually.',
    });
    return;
  }
  res.json(record);
});

/**
 * Multilingual AI Grievance Classification (English, Hindi, Bengali, Odia).
 * Uses gemini-4-hydrogen with strict JSON schema output.
 * Never masks upstream API failures; returns structured HTTP error so client queues locally.
 */
app.post('/api/classify', async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const language =
      typeof req.body?.language === 'string' ? req.body.language.trim() : 'en';

    if (!title && !description) {
      res.status(400).json({ error: 'Please provide a grievance subject or description.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Saving locally for retry.',
      });
      return;
    }

    const deptCatalog = SYNTHETIC_DEPARTMENTS.map(
      (d) => `- "${d.id}" (${d.names.en}): ${d.scope}`,
    ).join('\n');

    const prompt = `Classify the following public-service grievance into exactly one synthetic department ID from the catalog below.
The grievance may be written in English, Hindi (Devanagari or Romanized), Bengali (Bangla or Romanized), or Odia (Oriya or Romanized).

Synthetic Department Catalog:
${deptCatalog}

Rules:
1. Return an integer confidence score between 0 and 100.
2. If the complaint is vague, spans two unrelated departments, lacks enough detail, or does not clearly fit one department, set confidence BELOW 70 (for example 40 to 65) and prefer "human-triage".
3. Write a concise, plain-English one-line reason (max 140 characters) explaining why the department and confidence score were chosen.
4. Detect the primary language code: "en", "hi", "bn", or "or".

Grievance UI Language: ${language}
Subject: ${title}
Description: ${description}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'You are a careful civic grievance routing assistant. Never invent departments outside the provided IDs. Be calibrated and conservative with confidence scores when text is ambiguous or multi-department.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            departmentId: {
              type: Type.STRING,
              description: 'Exact synthetic department ID from the provided catalog.',
            },
            confidence: {
              type: Type.INTEGER,
              description: 'Calibrated confidence score from 0 to 100.',
            },
            reason: {
              type: Type.STRING,
              description: 'Concise one-line routing rationale under 140 characters.',
            },
            detectedLanguage: {
              type: Type.STRING,
              description: 'Detected language code: en, hi, bn, or or.',
            },
          },
          required: ['departmentId', 'confidence', 'reason', 'detectedLanguage'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI classifier returned an empty response.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      departmentId?: string;
      confidence?: number;
      reason?: string;
      detectedLanguage?: string;
    };

    const confidence = Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.confidence ?? 50))),
    );
    const rawDept =
      parsed.departmentId && VALID_DEPT_IDS.includes(parsed.departmentId)
        ? parsed.departmentId
        : 'human-triage';

    const departmentId = confidence < CONFIDENCE_THRESHOLD ? 'human-triage' : rawDept;
    const reason =
      typeof parsed.reason === 'string' && parsed.reason.trim().length > 0
        ? parsed.reason.trim().slice(0, 180)
        : 'Classified based on grievance description.';
    const detectedLanguage: Language =
      parsed.detectedLanguage === 'hi' ||
      parsed.detectedLanguage === 'bn' ||
      parsed.detectedLanguage === 'or'
        ? parsed.detectedLanguage
        : 'en';

    res.json({
      departmentId,
      confidence,
      reason,
      detectedLanguage,
    });
  } catch (error) {
    console.error('AI classification failed:', error);
    res.status(502).json({
      error: 'AI routing service could not be reached. Your grievance can be saved offline and retried.',
    });
  }
});

/** Fetch full cloud-synced ledger (grievances, approved messages, audit logs). */
app.get('/api/grievances', requireAuth, async (req: AuthRequest, res) => {
  try {
    await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );
    const data = await listLedgerData();
    res.json(data);
  } catch (error) {
    console.error('GET /api/grievances error:', error);
    res.status(500).json({ error: 'Unable to load cloud ledger.' });
  }
});

/** Create or sync a grievance (idempotent by trackingId for safe offline queue retries). */
app.post('/api/grievances', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userRow = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );

    const record = req.body?.grievance as GrievanceRecord | undefined;
    const initialAudits = Array.isArray(req.body?.initialAudits)
      ? req.body.initialAudits
      : [];

    if (!record || !record.trackingId || !record.title || !record.description) {
      res.status(400).json({ error: 'Incomplete grievance payload.' });
      return;
    }

    const saved = await upsertGrievanceWithAudits(userRow.id, record, initialAudits);
    res.status(201).json({ grievance: saved });
  } catch (error) {
    console.error('POST /api/grievances error:', error);
    res.status(500).json({ error: 'Unable to save grievance to cloud database.' });
  }
});

/** Officer status update, department reassignment, or explicitly approved resolution. */
app.patch('/api/grievances/:trackingId', requireAuth, async (req: AuthRequest, res) => {
  try {
    await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );

    const trackingId = String(req.params.trackingId || '').trim();
    const officerName =
      typeof req.body?.officerName === 'string' && req.body.officerName.trim()
        ? req.body.officerName.trim()
        : '';
    const status = req.body?.status as GrievanceStatus | undefined;
    const assignedDepartmentId =
      typeof req.body?.assignedDepartmentId === 'string'
        ? req.body.assignedDepartmentId
        : undefined;
    const resolutionNote =
      typeof req.body?.resolutionNote === 'string'
        ? req.body.resolutionNote.trim()
        : undefined;
    const explicitResolutionApproval = Boolean(req.body?.explicitResolutionApproval);

    if (!officerName) {
      res.status(400).json({ error: 'Officer name/ID is required for audit tracking.' });
      return;
    }
    if (status && !VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid grievance status.' });
      return;
    }
    if (assignedDepartmentId && !VALID_DEPT_IDS.includes(assignedDepartmentId)) {
      res.status(400).json({ error: 'Invalid department ID.' });
      return;
    }
    if (status === 'Resolved' && (!explicitResolutionApproval || !resolutionNote)) {
      res.status(400).json({
        error: 'Explicit officer approval and a verification note are required to resolve a grievance.',
      });
      return;
    }

    await updateGrievanceOfficerAction({
      trackingId,
      officerName,
      status,
      assignedDepartmentId,
      resolutionNote,
      explicitResolutionApproval,
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('PATCH /api/grievances/:trackingId error:', error);
    const message = error instanceof Error ? error.message : 'Unable to update grievance.';
    res.status(500).json({ error: message });
  }
});

/** Send an explicitly officer-approved message to the citizen. */
app.post(
  '/api/grievances/:trackingId/messages',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? '',
        req.user!.name ?? null,
      );

      const trackingId = String(req.params.trackingId || '').trim();
      const officerName =
        typeof req.body?.officerName === 'string' ? req.body.officerName.trim() : '';
      const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
      const explicitOfficerApproval = Boolean(req.body?.explicitOfficerApproval);

      if (!officerName || !body) {
        res.status(400).json({ error: 'Officer name and message body are required.' });
        return;
      }
      if (!explicitOfficerApproval) {
        res.status(400).json({
          error: 'Explicit officer approval is required before sending any message to a citizen.',
        });
        return;
      }

      const saved = await addApprovedCitizenMessage({
        trackingId,
        officerName,
        body,
        explicitOfficerApproval,
      });

      res.status(201).json({ message: saved });
    } catch (error) {
      console.error('POST /api/grievances/:trackingId/messages error:', error);
      res.status(500).json({ error: 'Unable to send approved message.' });
    }
  },
);

/** Persist standalone audit events (e.g., consent recorded or withdrawn). */
app.post('/api/audit', requireAuth, async (req: AuthRequest, res) => {
  try {
    await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );

    const trackingId =
      typeof req.body?.trackingId === 'string' ? req.body.trackingId : null;
    const actorType = (req.body?.actorType as ActorType) || 'Citizen';
    const actorName =
      typeof req.body?.actorName === 'string' && req.body.actorName.trim()
        ? req.body.actorName.trim()
        : 'Portal User';
    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    const details = typeof req.body?.details === 'string' ? req.body.details.trim() : '';

    if (!action || !details) {
      res.status(400).json({ error: 'Action and details are required.' });
      return;
    }

    const entry = await recordAuditEvent({
      trackingId,
      actorType,
      actorName,
      action,
      details,
    });

    res.status(201).json({ audit: entry });
  } catch (error) {
    console.error('POST /api/audit error:', error);
    res.status(500).json({ error: 'Unable to record audit event.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grievance Desk server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
