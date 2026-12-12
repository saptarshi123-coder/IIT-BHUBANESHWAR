/**
 * Grievance Desk — Main Application Orchestrator
 * - Enforces mandatory Consent Gate before any data entry
 * - Supports 4 languages (English, Hindi, Bengali, Odia)
 * - Routes via Role Selector + simple Officer PIN Gate
 * - Calls server-side Gemini AI classifier (/api/classify) with <70% Human Triage fallback
 * - Persists locally in localStorage + syncs to Cloud SQL PostgreSQL when authenticated via Firebase Auth
 * - Automatically retries offline/failed filings when connectivity returns
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Cloud, RefreshCw, WifiOff } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import {
  CONFIDENCE_THRESHOLD,
  LANGUAGE_META,
  TRANSLATIONS,
  buildSyntheticSeedData,
  generateTrackingId,
  getDepartmentName,
  localizeDigits,
  type AuditLogRecord,
  type ClassificationResult,
  type GrievanceRecord,
  type GrievanceStatus,
  type Language,
} from './data/civicData.ts';
import {
  CaseTracker,
  ConsentGate,
  FilingWorkflow,
  RoleSelector,
  type FilingDraftPayload,
} from './components/ConsentAndFiling.tsx';
import {
  AuditLogView,
  ConsentSettingsView,
  OfficerDashboard,
  OfficerPinGate,
} from './components/OfficerAndAudit.tsx';

type ViewMode =
  | 'role_selector'
  | 'citizen_file'
  | 'assisted_file'
  | 'officer_pin'
  | 'officer_dashboard'
  | 'track'
  | 'audit'
  | 'settings';

const STORAGE_KEYS = {
  lang: 'gd_lang_v1',
  consent: 'gd_consent_v1',
  grievances: 'gd_grievances_v1',
  audits: 'gd_audits_v1',
  draft: 'grievance_desk_draft_v1',
};

interface StoredConsent {
  accepted: boolean;
  timestamp: string;
}

function loadInitialLedger(): {
  grievances: GrievanceRecord[];
  auditLogs: AuditLogRecord[];
} {
  try {
    const rawG = localStorage.getItem(STORAGE_KEYS.grievances);
    const rawA = localStorage.getItem(STORAGE_KEYS.audits);
    if (rawG && rawA) {
      const parsedG = JSON.parse(rawG) as GrievanceRecord[];
      const parsedA = JSON.parse(rawA) as AuditLogRecord[];
      if (Array.isArray(parsedG) && parsedG.length > 0) {
        return { grievances: parsedG, auditLogs: Array.isArray(parsedA) ? parsedA : [] };
      }
    }
  } catch {
    // Fallback to synthetic seed data
  }
  return buildSyntheticSeedData();
}

function loadStoredConsent(): StoredConsent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.consent);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredConsent;
    return parsed && parsed.accepted ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang);
      if (saved === 'en' || saved === 'hi' || saved === 'bn' || saved === 'or') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'en';
  });

  const [consent, setConsent] = useState<StoredConsent | null>(() => loadStoredConsent());
  const [view, setView] = useState<ViewMode>('role_selector');
  const [officerName, setOfficerName] = useState<string>('');
  const [trackTargetId, setTrackTargetId] = useState<string>('');

  const initialLedger = useMemo(() => loadInitialLedger(), []);
  const [grievances, setGrievances] = useState<GrievanceRecord[]>(initialLedger.grievances);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>(initialLedger.auditLogs);

  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gd_large_text_v1') === '1';
    } catch {
      return false;
    }
  });
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = largeText ? '116%' : '';
    try {
      localStorage.setItem('gd_large_text_v1', largeText ? '1' : '0');
    } catch {
      // ignore
    }
  }, [largeText]);

  const isEffectivelyOffline = !browserOnline || simulateOffline;
  const t = TRANSLATIONS[lang];

  // Persist language & ledger locally so offline/low-bandwidth sessions never lose state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.grievances, JSON.stringify(grievances));
    } catch {
      // ignore
    }
  }, [grievances]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.audits, JSON.stringify(auditLogs));
    } catch {
      // ignore
    }
  }, [auditLogs]);

  // Listen for browser connectivity changes
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Firebase Authentication listener for Cloud SQL PostgreSQL sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
    });
    return () => unsub();
  }, []);

  const appendLocalAudit = useCallback(
    (entry: Omit<AuditLogRecord, 'id' | 'timestamp'> & { timestamp?: string }) => {
      const full: AuditLogRecord = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        trackingId: entry.trackingId,
        actorType: entry.actorType,
        actorName: entry.actorName,
        action: entry.action,
        details: entry.details,
        timestamp: entry.timestamp ?? new Date().toISOString(),
      };
      setAuditLogs((prev) => [full, ...prev]);
      return full;
    },
    [],
  );

  // Pull cloud ledger from Cloud SQL PostgreSQL whenever user signs in and is online
  const refreshFromCloud = useCallback(async () => {
    if (!cloudUser || isEffectivelyOffline) return;
    try {
      const res = await authFetch('/api/grievances');
      if (!res.ok) return;
      const data = (await res.json()) as {
        grievances: GrievanceRecord[];
        auditLogs: AuditLogRecord[];
      };
      if (Array.isArray(data.grievances) && data.grievances.length > 0) {
        setGrievances((localPrev) => {
          const pendingLocals = localPrev.filter((g) => g.syncStatus === 'pending_sync');
          const cloudIds = new Set(data.grievances.map((c) => c.trackingId));
          const merged = [
            ...pendingLocals.filter((p) => !cloudIds.has(p.trackingId)),
            ...data.grievances,
          ];
          return merged;
        });
      }
      if (Array.isArray(data.auditLogs) && data.auditLogs.length > 0) {
        setAuditLogs(data.auditLogs);
      }
    } catch (err) {
      console.error('Cloud ledger pull skipped:', err);
    }
  }, [cloudUser, isEffectivelyOffline]);

  useEffect(() => {
    if (cloudUser && !isEffectivelyOffline) {
      void refreshFromCloud();
    }
  }, [cloudUser, isEffectivelyOffline, refreshFromCloud]);

  // Call server-side Gemini AI classifier
  const handleClassify = useCallback(
    async (
      title: string,
      description: string,
      uiLang: Language,
    ): Promise<ClassificationResult> => {
      if (isEffectivelyOffline) {
        throw new Error('Offline mode active');
      }
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, language: uiLang }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'AI classification unavailable');
      }
      return (await res.json()) as ClassificationResult;
    },
    [isEffectivelyOffline],
  );

  // Retry pending offline filings automatically when connectivity returns or manually triggered
  const retryLockRef = useRef(false);
  const retryPendingQueue = useCallback(async () => {
    if (isEffectivelyOffline || retryLockRef.current) return;
    const pendingItems = grievances.filter((g) => g.syncStatus === 'pending_sync');
    if (pendingItems.length === 0) return;

    retryLockRef.current = true;
    setSyncing(true);
    setSyncNotice(null);
    let syncedCount = 0;

    try {
      for (const item of pendingItems) {
        let updatedItem = { ...item };
        const newAudits: Array<{
          actorType: AuditLogRecord['actorType'];
          actorName: string;
          action: string;
          details: string;
          timestamp: string;
        }> = [];

        // Step 1: Run deferred Gemini AI classification if it had not classified yet
        if (updatedItem.aiConfidence === 0) {
          try {
            const cls = await handleClassify(
              updatedItem.title,
              updatedItem.description,
              updatedItem.language,
            );
            const lowConf = cls.confidence < CONFIDENCE_THRESHOLD;
            updatedItem = {
              ...updatedItem,
              aiDepartmentId: cls.departmentId,
              aiConfidence: cls.confidence,
              aiReason: cls.reason,
              assignedDepartmentId: lowConf ? 'human-triage' : cls.departmentId,
              humanTriageRequired: lowConf,
              status: lowConf ? 'Received' : 'Routed',
              updatedAt: new Date().toISOString(),
            };
            newAudits.push({
              actorType: 'AI',
              actorName: 'Routing Assistant',
              action: lowConf ? 'Routed to Human Triage' : 'AI Classified (Auto-Retry)',
              details: lowConf
                ? `Auto-retry classification: ${cls.confidence}% (<70%). Held for human review. Reason: ${cls.reason}`
                : `Auto-retry classified to ${getDepartmentName(cls.departmentId, 'en')} (${cls.confidence}%). Reason: ${cls.reason}`,
              timestamp: new Date().toISOString(),
            });
          } catch {
            // Still unreachable; keep in pending_sync queue
            continue;
          }
        }

        // Step 2: Persist to Cloud SQL PostgreSQL if authenticated, otherwise mark local_only
        if (cloudUser) {
          try {
            const res = await authFetch('/api/grievances', {
              method: 'POST',
              body: JSON.stringify({
                grievance: updatedItem,
                initialAudits: newAudits,
              }),
            });
            if (res.ok) {
              updatedItem.syncStatus = 'synced';
              syncedCount += 1;
            }
          } catch {
            // Leave pending_sync for next retry
            continue;
          }
        } else {
          updatedItem.syncStatus = 'local_only';
          syncedCount += 1;
        }

        setGrievances((prev) =>
          prev.map((g) => (g.trackingId === updatedItem.trackingId ? updatedItem : g)),
        );
        for (const a of newAudits) {
          appendLocalAudit({ ...a, trackingId: updatedItem.trackingId });
        }
      }

      if (syncedCount > 0) {
        setSyncNotice(
          `Retried and processed ${syncedCount} queued grievance${syncedCount > 1 ? 's' : ''}.`,
        );
      }
    } finally {
      setSyncing(false);
      retryLockRef.current = false;
    }
  }, [appendLocalAudit, cloudUser, grievances, handleClassify, isEffectivelyOffline]);

  // Auto-retry whenever connectivity transitions back online
  useEffect(() => {
    if (!isEffectivelyOffline) {
      const hasPending = grievances.some((g) => g.syncStatus === 'pending_sync');
      if (hasPending) {
        void retryPendingQueue();
      }
    }
  }, [isEffectivelyOffline, grievances, retryPendingQueue]);

  // Consent handlers
  const handleAcceptConsent = () => {
    const now = new Date().toISOString();
    const nextConsent: StoredConsent = { accepted: true, timestamp: now };
    setConsent(nextConsent);
    try {
      localStorage.setItem(STORAGE_KEYS.consent, JSON.stringify(nextConsent));
    } catch {
      // ignore
    }
    appendLocalAudit({
      trackingId: null,
      actorType: 'Citizen',
      actorName: cloudUser?.email ?? 'Portal Visitor',
      action: 'Consent Recorded',
      details: 'Informed data consent accepted on the Grievance Desk consent screen.',
      timestamp: now,
    });
    if (cloudUser && !isEffectivelyOffline) {
      void authFetch('/api/audit', {
        method: 'POST',
        body: JSON.stringify({
          trackingId: null,
          actorType: 'Citizen',
          actorName: cloudUser.email ?? 'Portal Visitor',
          action: 'Consent Recorded',
          details: 'Informed data consent accepted on the Grievance Desk consent screen.',
        }),
      }).catch(() => {});
    }
  };

  const handleWithdrawConsent = () => {
    const now = new Date().toISOString();
    setConsent(null);
    setOfficerName('');
    setView('role_selector');
    try {
      localStorage.removeItem(STORAGE_KEYS.consent);
      localStorage.removeItem(STORAGE_KEYS.draft);
    } catch {
      // ignore
    }
    appendLocalAudit({
      trackingId: null,
      actorType: 'Citizen',
      actorName: cloudUser?.email ?? 'Portal Visitor',
      action: 'Consent Withdrawn',
      details: 'User withdrew informed consent via Consent & Settings; local drafts cleared and filing locked.',
      timestamp: now,
    });
    if (cloudUser && !isEffectivelyOffline) {
      void authFetch('/api/audit', {
        method: 'POST',
        body: JSON.stringify({
          trackingId: null,
          actorType: 'Citizen',
          actorName: cloudUser.email ?? 'Portal Visitor',
          action: 'Consent Withdrawn',
          details: 'User withdrew informed consent via Consent & Settings; filing forms locked.',
        }),
      }).catch(() => {});
    }
  };

  // Grievance submission (online or offline queue)
  const handleSubmitGrievance = async ({
    draft,
    classification,
    chosenDepartmentId,
    offlineQueued,
  }: {
    draft: FilingDraftPayload;
    classification: ClassificationResult | null;
    chosenDepartmentId: string;
    offlineQueued: boolean;
  }): Promise<GrievanceRecord> => {
    const now = new Date().toISOString();
    const trackingId = generateTrackingId();
    const aiConfidence = classification?.confidence ?? 0;
    const lowConf = classification ? aiConfidence < CONFIDENCE_THRESHOLD : true;
    const assignedDept = offlineQueued
      ? 'human-triage'
      : chosenDepartmentId || 'human-triage';

    const initialStatus: GrievanceStatus =
      offlineQueued || assignedDept === 'human-triage' ? 'Received' : 'Routed';

    const newRecord: GrievanceRecord = {
      trackingId,
      title: draft.title,
      description: draft.description,
      language: lang,
      wardZone: draft.wardZone,
      citizenName: draft.citizenName,
      citizenContact: draft.citizenContact,
      isAssisted: draft.isAssisted,
      assistantName: draft.assistantName,
      assistantId: draft.assistantId,
      consentMethod: draft.consentMethod,
      consentTimestamp: now,
      aiDepartmentId: classification?.departmentId ?? 'human-triage',
      aiConfidence,
      aiReason:
        classification?.reason ??
        'Queued offline while network or AI classifier was unavailable; auto-retry pending.',
      assignedDepartmentId: assignedDept,
      humanTriageRequired: lowConf,
      status: initialStatus,
      resolutionNote: '',
      resolvedByOfficer: '',
      resolvedAt: null,
      syncStatus: offlineQueued ? 'pending_sync' : cloudUser ? 'synced' : 'local_only',
      createdAt: now,
      updatedAt: now,
      messages: [],
    };

    const initialAudits: Array<Omit<AuditLogRecord, 'id'>> = [
      {
        trackingId,
        actorType: draft.isAssisted ? 'Volunteer' : 'Citizen',
        actorName: draft.isAssisted
          ? `${draft.assistantName} (${draft.assistantId})`
          : draft.citizenName,
        action: draft.isAssisted ? 'Assisted Filing & Consent' : 'Grievance Filed',
        details: draft.isAssisted
          ? `Filed on behalf of ${draft.citizenName} with ${draft.consentMethod} consent recorded.`
          : `Filed by citizen in ${LANGUAGE_META[lang].label} for ${draft.wardZone}.`,
        timestamp: now,
      },
    ];

    if (offlineQueued) {
      initialAudits.push({
        trackingId,
        actorType: 'System',
        actorName: 'Offline Queue',
        action: 'Saved Offline (Retry Pending)',
        details: 'Network or AI service unavailable. Saved locally for automatic retry.',
        timestamp: now,
      });
    } else if (classification) {
      initialAudits.push({
        trackingId,
        actorType: 'AI',
        actorName: 'Routing Assistant',
        action: lowConf ? 'Routed to Human Triage' : 'AI Classified',
        details: lowConf
          ? `AI confidence ${aiConfidence}% (<70%). Flagged for Human Triage. Reason: ${classification.reason}`
          : `Suggested ${getDepartmentName(classification.departmentId, 'en')} (${aiConfidence}%). Confirmed/set to ${getDepartmentName(assignedDept, 'en')}.`,
        timestamp: now,
      });
    }

    // Attempt Cloud SQL persistence if signed in and online
    if (!offlineQueued && cloudUser && !isEffectivelyOffline) {
      try {
        const res = await authFetch('/api/grievances', {
          method: 'POST',
          body: JSON.stringify({
            grievance: newRecord,
            initialAudits,
          }),
        });
        if (!res.ok) {
          newRecord.syncStatus = 'pending_sync';
        }
      } catch {
        newRecord.syncStatus = 'pending_sync';
      }
    }

    setGrievances((prev) => [newRecord, ...prev]);
    for (const a of initialAudits) {
      appendLocalAudit(a);
    }
    return newRecord;
  };

  // Officer actions (always audited & persisted)
  const handleOfficerReassign = async (trackingId: string, newDeptId: string) => {
    const now = new Date().toISOString();
    setGrievances((prev) =>
      prev.map((g) =>
        g.trackingId === trackingId
          ? {
              ...g,
              assignedDepartmentId: newDeptId,
              humanTriageRequired: newDeptId === 'human-triage',
              status: g.status === 'Received' && newDeptId !== 'human-triage' ? 'Routed' : g.status,
              updatedAt: now,
            }
          : g,
      ),
    );
    appendLocalAudit({
      trackingId,
      actorType: 'Officer',
      actorName: officerName,
      action: 'Department Reassigned',
      details: `Officer routed case to ${getDepartmentName(newDeptId, 'en')}.`,
      timestamp: now,
    });
    if (cloudUser && !isEffectivelyOffline) {
      await authFetch(`/api/grievances/${encodeURIComponent(trackingId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          officerName,
          assignedDepartmentId: newDeptId,
        }),
      }).catch(() => {});
    }
  };

  const handleOfficerStatus = async (
    trackingId: string,
    nextStatus: GrievanceStatus,
    resolutionNote?: string,
    explicitApproval?: boolean,
  ) => {
    if (nextStatus === 'Resolved' && !explicitApproval) return;
    const now = new Date().toISOString();

    setGrievances((prev) =>
      prev.map((g) =>
        g.trackingId === trackingId
          ? {
              ...g,
              status: nextStatus,
              resolutionNote:
                nextStatus === 'Resolved' ? (resolutionNote ?? '') : g.resolutionNote,
              resolvedByOfficer: nextStatus === 'Resolved' ? officerName : g.resolvedByOfficer,
              resolvedAt: nextStatus === 'Resolved' ? now : g.resolvedAt,
              updatedAt: now,
            }
          : g,
      ),
    );

    appendLocalAudit({
      trackingId,
      actorType: 'Officer',
      actorName: officerName,
      action: nextStatus === 'Resolved' ? 'Resolution Approved' : 'Status Updated',
      details:
        nextStatus === 'Resolved'
          ? `Explicit officer approval granted to mark Resolved: ${resolutionNote}`
          : `Officer updated grievance status to ${nextStatus}.`,
      timestamp: now,
    });

    if (cloudUser && !isEffectivelyOffline) {
      await authFetch(`/api/grievances/${encodeURIComponent(trackingId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          officerName,
          status: nextStatus,
          resolutionNote,
          explicitResolutionApproval: Boolean(explicitApproval),
        }),
      }).catch(() => {});
    }
  };

  const handleOfficerMessage = async (
    trackingId: string,
    body: string,
    explicitApproval: boolean,
  ) => {
    if (!explicitApproval || !body) return;
    const now = new Date().toISOString();
    const localMsg = {
      id: `msg-${Date.now()}`,
      trackingId,
      body,
      approvedByOfficer: officerName,
      approvedAt: now,
    };

    setGrievances((prev) =>
      prev.map((g) =>
        g.trackingId === trackingId
          ? { ...g, messages: [...g.messages, localMsg], updatedAt: now }
          : g,
      ),
    );

    appendLocalAudit({
      trackingId,
      actorType: 'Officer',
      actorName: officerName,
      action: 'Message Approved & Sent',
      details: `Explicit officer approval granted. Sent citizen update: "${body.slice(0, 140)}"`,
      timestamp: now,
    });

    if (cloudUser && !isEffectivelyOffline) {
      await authFetch(`/api/grievances/${encodeURIComponent(trackingId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          officerName,
          body,
          explicitOfficerApproval: true,
        }),
      }).catch(() => {});
    }
  };

  const handleCloudSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-In failed:', err);
    }
  };

  const handleCloudSignOut = async () => {
    try {
      await logOut();
    } catch (err) {
      console.error('Sign-out failed:', err);
    }
  };

  const pendingSyncCount = grievances.filter((g) => g.syncStatus === 'pending_sync').length;
  const counts = useMemo(
    () => ({
      total: grievances.length,
      humanTriage: grievances.filter(
        (g) => g.humanTriageRequired || g.aiConfidence < CONFIDENCE_THRESHOLD,
      ).length,
      pendingSync: pendingSyncCount,
      resolved: grievances.filter((g) => g.status === 'Resolved').length,
    }),
    [grievances, pendingSyncCount],
  );

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#18181B] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-[#DDD6C7]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => consent && setView('role_selector')}
            className="text-lg font-bold tracking-tight text-[#1E2A4A] whitespace-nowrap shrink-0 text-left"
          >
            {t.brand}
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links (only accessible after Consent) */}
          {consent ? (
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-[#52525B]"
            >
              {(
                [
                  { id: 'role_selector', label: t.navHome },
                  { id: 'track', label: t.navTrack },
                  { id: 'audit', label: t.navAudit },
                  { id: 'settings', label: t.navConsent },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#18181B] ${
                    view === item.id
                      ? 'text-[#1E2A4A] font-semibold underline underline-offset-4 decoration-[#C85A17]'
                      : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          ) : (
            <div className="hidden md:block" />
          )}

          {/* Zone 3: Compact 4-Language Toggle */}
          <div
            role="group"
            aria-label="Language"
            className="flex items-center gap-0.5 p-0.5 bg-[#F2EFE7] border border-[#DDD6C7] rounded-md shrink-0"
          >
            {(['en', 'hi', 'bn', 'or'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                title={LANGUAGE_META[code].native}
                className={`px-2 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  lang === code
                    ? 'bg-[#1E2A4A] text-white'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {LANGUAGE_META[code].short}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile navigation row (non-sticky, accessible on small screens) */}
        {consent && (
          <nav
            aria-label="Mobile Primary"
            className="md:hidden border-t border-[#EFECE4] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-[#52525B]"
          >
            {(
              [
                { id: 'role_selector', label: t.navHome },
                { id: 'track', label: t.navTrack },
                { id: 'audit', label: t.navAudit },
                { id: 'settings', label: t.navConsent },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 ${
                  view === item.id ? 'text-[#1E2A4A] font-semibold underline' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Non-sticky Workspace Utility Strip (Cloud Sync + Offline Queue / Test Control) */}
      {consent && (
        <div className="bg-[#F2EFE7] border-b border-[#DDD6C7]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[#52525B]">
              {isEffectivelyOffline ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#92400E]">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Offline — Local Queue Active
                </span>
              ) : cloudUser ? (
                <span className="inline-flex items-center gap-1.5 text-[#166534] font-medium">
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.cloudSignedInAs} ({cloudUser.email})
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleCloudSignIn}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1E2A4A] hover:underline whitespace-nowrap"
                >
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.cloudSignInBtn}
                </button>
              )}

              {pendingSyncCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#B45309]">
                    {localizeDigits(pendingSyncCount, lang)} Pending Retry
                  </span>
                  {!isEffectivelyOffline && (
                    <button
                      type="button"
                      disabled={syncing}
                      onClick={() => void retryPendingQueue()}
                      className="inline-flex items-center gap-1 font-semibold text-[#1E2A4A] hover:underline whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      {t.retrySyncBtn}
                    </button>
                  )}
                </>
              )}

              {syncNotice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#166534] font-medium">{syncNotice}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLargeText((v) => !v)}
                className={`px-2.5 py-1 rounded border text-xs font-semibold whitespace-nowrap ${
                  largeText
                    ? 'bg-[#1E2A4A] border-[#1E2A4A] text-white'
                    : 'bg-white border-[#DDD6C7] text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                A+ {t.largeTextBtn}
              </button>
              <button
                type="button"
                onClick={() => setSimulateOffline((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-medium whitespace-nowrap ${
                  simulateOffline
                    ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                    : 'bg-white border-[#DDD6C7] text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <WifiOff className="w-3 h-3" aria-hidden="true" />
                {simulateOffline ? 'Offline Test: ON' : t.offlineModeToggle}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pb-12">
        {!consent ? (
          <ConsentGate lang={lang} t={t} onAccept={handleAcceptConsent} />
        ) : (
          <>
            {view === 'role_selector' && (
              <RoleSelector
                lang={lang}
                t={t}
                counts={counts}
                onSelectRole={(role) => {
                  if (role === 'citizen') setView('citizen_file');
                  else if (role === 'assisted') setView('assisted_file');
                  else if (role === 'officer') {
                    setView(officerName ? 'officer_dashboard' : 'officer_pin');
                  }
                }}
              />
            )}

            {(view === 'citizen_file' || view === 'assisted_file') && (
              <FilingWorkflow
                key={view}
                lang={lang}
                t={t}
                isAssisted={view === 'assisted_file'}
                isEffectivelyOffline={isEffectivelyOffline}
                existingGrievances={grievances}
                onClassify={handleClassify}
                onSubmitGrievance={handleSubmitGrievance}
                onOpenTracker={(id) => {
                  setTrackTargetId(id);
                  setView('track');
                }}
                onBackToRoles={() => setView('role_selector')}
              />
            )}

            {view === 'track' && (
              <CaseTracker
                lang={lang}
                t={t}
                grievances={grievances}
                auditLogs={auditLogs}
                initialTrackingId={trackTargetId}
                onRetryPending={() => void retryPendingQueue()}
              />
            )}

            {view === 'officer_pin' && (
              <OfficerPinGate
                t={t}
                onUnlock={(name) => {
                  setOfficerName(name);
                  appendLocalAudit({
                    trackingId: null,
                    actorType: 'Officer',
                    actorName: name,
                    action: 'Officer Dashboard Unlocked',
                    details: 'Verified officer PIN gate to enter grievance triage dashboard.',
                  });
                  setView('officer_dashboard');
                }}
                onBack={() => setView('role_selector')}
              />
            )}

            {view === 'officer_dashboard' && (
              <OfficerDashboard
                lang={lang}
                t={t}
                officerName={officerName || 'Officer R. Kulkarni (OFF-104)'}
                grievances={grievances}
                auditLogs={auditLogs}
                onReassignDepartment={handleOfficerReassign}
                onUpdateStatus={handleOfficerStatus}
                onSendApprovedMessage={handleOfficerMessage}
                onBackToRoles={() => setView('role_selector')}
              />
            )}

            {view === 'audit' && <AuditLogView lang={lang} t={t} auditLogs={auditLogs} />}

            {view === 'settings' && (
              <ConsentSettingsView
                lang={lang}
                t={t}
                consentTimestamp={consent.timestamp}
                cloudUserEmail={cloudUser?.email ?? null}
                pendingCount={pendingSyncCount}
                simulateOffline={simulateOffline}
                onToggleSimulateOffline={() => setSimulateOffline((v) => !v)}
                onRetryPending={() => void retryPendingQueue()}
                onCloudSignIn={() => void handleCloudSignIn()}
                onCloudSignOut={() => void handleCloudSignOut()}
                onWithdrawConsent={handleWithdrawConsent}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Civic Footer */}
      <footer className="border-t border-[#DDD6C7] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B]">
          <span>Grievance Desk · Nava-Vihar Synthetic Civic Prototype</span>
          {consent && (
            <button
              type="button"
              onClick={() => setView('settings')}
              className="text-[#1E2A4A] hover:underline"
            >
              {t.navConsent}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
