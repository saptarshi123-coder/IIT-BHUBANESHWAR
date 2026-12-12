/**
 * Citizen-facing views for Grievance Desk:
 * - Mandatory Informed Consent Gate (blocks all data entry until accepted)
 * - Role Selector Screen (Citizen Self-Service, Assisted Mode, Officer Dashboard)
 * - Citizen & Assisted Filing Workflow (Draft -> Gemini AI Review -> Confirm/Override -> Submit / Offline Queue)
 * - Case Tracker (Lookup by Tracking ID, 4-stage lifecycle, officer-approved messages, case audit trail)
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  CONFIDENCE_THRESHOLD,
  LANGUAGE_META,
  QUICK_ISSUE_STARTERS,
  SYNTHETIC_DEPARTMENTS,
  SYNTHETIC_WARDS,
  getDepartmentName,
  localizeDigits,
  type AuditLogRecord,
  type ClassificationResult,
  type ConsentMethod,
  type GrievanceRecord,
  type GrievanceStatus,
  type Language,
  type Translations,
} from '../data/civicData.ts';

export function formatCivicTime(iso: string, lang: Language = 'en'): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
    return localizeDigits(formatted, lang);
  } catch {
    return iso;
  }
}

export function getStatusLabel(status: GrievanceStatus, t: Translations): string {
  switch (status) {
    case 'Received':
      return t.statusReceived;
    case 'Routed':
      return t.statusRouted;
    case 'In Progress':
      return t.statusInProgress;
    case 'Resolved':
      return t.statusResolved;
  }
}

export function getStatusColorClass(status: GrievanceStatus): string {
  switch (status) {
    case 'Resolved':
      return 'text-[#166534] font-semibold';
    case 'In Progress':
      return 'text-[#C85A17] font-semibold';
    case 'Routed':
      return 'text-[#1E2A4A] font-semibold';
    default:
      return 'text-[#52525B] font-semibold';
  }
}

/* -------------------------------------------------------------------------- */
/* 1. MANDATORY INFORMED CONSENT GATE                                         */
/* -------------------------------------------------------------------------- */

interface ConsentGateProps {
  lang: Language;
  t: Translations;
  onAccept: () => void;
}

export function ConsentGate({ lang, t, onAccept }: ConsentGateProps) {
  const [checked, setChecked] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = [
      t.consentTitle,
      t.consentWhatTitle,
      t.consentWhatBody,
      t.consentWhyTitle,
      t.consentWhyBody,
      t.consentWithdrawTitle,
      t.consentWithdrawBody,
      t.consentWhoTitle,
      t.consentWhoBody,
    ].join('. ');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE_META[lang].speechLocale;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section className="mx-auto max-w-3xl py-8">
      <div className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#DDD6C7]">
          <div className="flex-1 min-w-[220px]">
            <p className="text-xs font-mono text-[#C85A17] mb-1">
              Nava-Vihar Civic Desk · Data Notice v{localizeDigits('1.0', lang)}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]">
              {t.consentTitle}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#52525B] leading-relaxed">
              {t.consentSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {typeof window !== 'undefined' && 'speechSynthesis' in window && (
              <button
                type="button"
                onClick={toggleReadAloud}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#DDD6C7] bg-[#FAF8F3] text-[#1E2A4A] hover:bg-[#F2EFE7] whitespace-nowrap"
              >
                {speaking ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
                {speaking ? t.stopAudioBtn : t.readAloudBtn}
              </button>
            )}
            <ShieldCheck className="w-7 h-7 text-[#1E2A4A] shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div className="divide-y divide-[#DDD6C7] my-6">
          <div className="py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">
              {localizeDigits('01', lang)}. {t.consentWhatTitle}
            </h2>
            <p className="mt-1 text-sm text-[#52525B] leading-relaxed">{t.consentWhatBody}</p>
          </div>
          <div className="py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">
              {localizeDigits('02', lang)}. {t.consentWhyTitle}
            </h2>
            <p className="mt-1 text-sm text-[#52525B] leading-relaxed">{t.consentWhyBody}</p>
          </div>
          <div className="py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">
              {localizeDigits('03', lang)}. {t.consentWithdrawTitle}
            </h2>
            <p className="mt-1 text-sm text-[#52525B] leading-relaxed">{t.consentWithdrawBody}</p>
          </div>
          <div className="py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">
              {localizeDigits('04', lang)}. {t.consentWhoTitle}
            </h2>
            <p className="mt-1 text-sm text-[#52525B] leading-relaxed">{t.consentWhoBody}</p>
          </div>
        </div>

        <div className="bg-[#F2EFE7] border border-[#DDD6C7] rounded-md p-4 mb-6">
          <p className="text-xs sm:text-sm font-medium text-[#18181B]">{t.consentRequiredNote}</p>
        </div>

        <label className="flex items-start gap-3 cursor-pointer select-none mb-6">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => {
              setChecked(e.target.checked);
              if (e.target.checked) setDeclined(false);
            }}
            className="mt-1 h-5 w-5 rounded border-[#1E2A4A] text-[#1E2A4A] focus:ring-[#1E2A4A] shrink-0"
          />
          <span className="text-sm text-[#18181B] leading-relaxed">{t.consentCheckbox}</span>
        </label>

        {declined && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md p-4 text-sm text-[#991B1B]"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t.consentDeclinedNotice}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!checked}
            onClick={onAccept}
            className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {t.consentAcceptBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setChecked(false);
              setDeclined(true);
            }}
            className="px-5 py-2.5 text-sm font-medium rounded-md border border-[#DDD6C7] bg-white text-[#18181B] hover:bg-[#F2EFE7] transition-colors whitespace-nowrap"
          >
            {t.consentDeclineBtn}
          </button>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. ROLE SELECTOR SCREEN                                                    */
/* -------------------------------------------------------------------------- */

interface RoleSelectorProps {
  lang: Language;
  t: Translations;
  counts: {
    total: number;
    humanTriage: number;
    pendingSync: number;
    resolved: number;
  };
  onSelectRole: (role: 'citizen' | 'assisted' | 'officer') => void;
}

export function RoleSelector({ lang, t, counts, onSelectRole }: RoleSelectorProps) {
  return (
    <section className="py-6 sm:py-8">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#18181B]">
          {t.roleTitle}
        </h1>
        <p className="mt-2 text-base text-[#52525B] max-w-2xl leading-relaxed">
          {t.roleSubtitle}
        </p>
      </div>

      {/* Compact Ledger Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 bg-white border border-[#DDD6C7] rounded-lg p-4 sm:p-5">
        <div>
          <p className="text-xs text-[#52525B]">Active Ledger Cases</p>
          <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[#18181B]">
            {localizeDigits(counts.total, lang)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#52525B]">
            Human Triage (&lt;{localizeDigits(70, lang)}%)
          </p>
          <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[#B45309]">
            {localizeDigits(counts.humanTriage, lang)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#52525B]">Resolved (Officer Approved)</p>
          <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[#166534]">
            {localizeDigits(counts.resolved, lang)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#52525B]">Offline Retry Queue</p>
          <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[#1E2A4A]">
            {localizeDigits(counts.pendingSync, lang)}
          </p>
        </div>
      </div>

      {/* Three Clear Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <article className="bg-white border border-[#DDD6C7] rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-[#52525B]">
                {localizeDigits('01', lang)} · Self-Service
              </span>
              <FileText className="w-5 h-5 text-[#1E2A4A]" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#18181B]">{t.roleCitizenTitle}</h2>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">{t.roleCitizenDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectRole('citizen')}
            className="mt-6 w-full px-4 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] transition-colors whitespace-nowrap"
          >
            {t.roleCitizenCta}
          </button>
        </article>

        <article className="bg-white border border-[#DDD6C7] rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-[#C85A17]">
                {localizeDigits('02', lang)} · Kiosk / Field Volunteer
              </span>
              <Users className="w-5 h-5 text-[#C85A17]" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#18181B]">{t.roleAssistedTitle}</h2>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">{t.roleAssistedDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectRole('assisted')}
            className="mt-6 w-full px-4 py-2.5 text-sm font-semibold rounded-md border border-[#1E2A4A] text-[#1E2A4A] bg-white hover:bg-[#F2EFE7] transition-colors whitespace-nowrap"
          >
            {t.roleAssistedCta}
          </button>
        </article>

        <article className="bg-white border border-[#DDD6C7] rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-[#52525B]">
                {localizeDigits('03', lang)} · PIN Protected
              </span>
              <UserCheck className="w-5 h-5 text-[#1E2A4A]" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#18181B]">{t.roleOfficerTitle}</h2>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">{t.roleOfficerDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectRole('officer')}
            className="mt-6 w-full px-4 py-2.5 text-sm font-semibold rounded-md border border-[#1E2A4A] text-[#1E2A4A] bg-white hover:bg-[#F2EFE7] transition-colors whitespace-nowrap"
          >
            {t.roleOfficerCta}
          </button>
        </article>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. CITIZEN & ASSISTED FILING WORKFLOW                                      */
/* -------------------------------------------------------------------------- */

export interface FilingDraftPayload {
  title: string;
  description: string;
  wardZone: string;
  citizenName: string;
  citizenContact: string;
  isAssisted: boolean;
  assistantName: string;
  assistantId: string;
  consentMethod: ConsentMethod;
}

interface FilingWorkflowProps {
  lang: Language;
  t: Translations;
  isAssisted: boolean;
  isEffectivelyOffline: boolean;
  existingGrievances: GrievanceRecord[];
  onClassify: (
    title: string,
    description: string,
    lang: Language,
  ) => Promise<ClassificationResult>;
  onSubmitGrievance: (params: {
    draft: FilingDraftPayload;
    classification: ClassificationResult | null;
    chosenDepartmentId: string;
    offlineQueued: boolean;
  }) => Promise<GrievanceRecord>;
  onOpenTracker: (trackingId: string) => void;
  onBackToRoles: () => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const DRAFT_STORAGE_KEY = 'grievance_desk_draft_v1';

export function FilingWorkflow({
  lang,
  t,
  isAssisted,
  isEffectivelyOffline,
  existingGrievances,
  onClassify,
  onSubmitGrievance,
  onOpenTracker,
  onBackToRoles,
}: FilingWorkflowProps) {
  const [step, setStep] = useState<'draft' | 'review' | 'receipt'>('draft');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [wardZone, setWardZone] = useState(SYNTHETIC_WARDS[0]);
  const [citizenName, setCitizenName] = useState('');
  const [citizenContact, setCitizenContact] = useState('');
  const [assistantName, setAssistantName] = useState('');
  const [assistantId, setAssistantId] = useState('');
  const [consentMethod, setConsentMethod] = useState<ConsentMethod>(
    isAssisted ? 'verbal_assisted' : 'self',
  );
  const [assistedConsentConfirmed, setAssistedConsentConfirmed] = useState(false);

  // Pillar 04 Interoperability: API Civic Registry lookup (no paper uploads)
  const [civicIdInput, setCivicIdInput] = useState('');
  const [registryStatus, setRegistryStatus] = useState<string | null>(null);
  const [registryBusy, setRegistryBusy] = useState(false);

  // Pillar 02 Inclusive Access: Voice Dictation
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [classification, setClassification] = useState<ClassificationResult | null>(null);
  const [chosenDeptId, setChosenDeptId] = useState<string>('human-triage');
  const [submittedRecord, setSubmittedRecord] = useState<GrievanceRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedSms, setCopiedSms] = useState(false);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleVerifyCivicId = async () => {
    const cleaned = civicIdInput.trim().toUpperCase();
    if (!cleaned) return;
    setRegistryStatus(null);
    if (isEffectivelyOffline) {
      setRegistryStatus(
        'Offline right now — Registry API skipped. You can fill in your name and ward manually.',
      );
      return;
    }
    setRegistryBusy(true);
    try {
      const res = await fetch(`/api/registry/verify/${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as {
        civicId?: string;
        citizenName?: string;
        wardZone?: string;
        maskedContact?: string;
        verifiedBy?: string;
        error?: string;
      };
      if (!res.ok || !data.citizenName) {
        setRegistryStatus(data.error || 'ID not found — manual entry remains available.');
        return;
      }
      setCitizenName(data.citizenName);
      if (data.wardZone) setWardZone(data.wardZone);
      if (data.maskedContact) setCitizenContact(data.maskedContact);
      setRegistryStatus(`Verified via ${data.verifiedBy} (${data.civicId}) — no document upload required.`);
    } catch {
      setRegistryStatus('Registry API unreachable — please enter name and ward manually.');
    } finally {
      setRegistryBusy(false);
    }
  };

  const toggleVoiceInput = () => {
    setVoiceNote(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNote('Browser voice dictation is unavailable on this device. Please type or use quick-tap starters.');
      return;
    }
    const rec = new SpeechCtor();
    rec.lang = LANGUAGE_META[lang].speechLocale;
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceNote('Microphone could not capture speech. Please check permission or type directly.');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const validateDraft = (): string | null => {
    if (!citizenName.trim()) return 'Please enter the citizen name (synthetic name for demo).';
    if (!title.trim()) return 'Please enter a short subject for the grievance.';
    if (description.trim().length < 10) {
      return 'Please describe the issue in at least 10 characters so routing can be accurate.';
    }
    if (isAssisted) {
      if (!assistantName.trim() || !assistantId.trim()) {
        return 'Assisted Mode requires both volunteer/officer name and ID.';
      }
      if (!assistedConsentConfirmed) {
        return 'Please confirm that citizen consent was explicitly obtained and recorded.';
      }
    }
    return null;
  };

  const buildDraftPayload = (): FilingDraftPayload => ({
    title: title.trim(),
    description: description.trim(),
    wardZone,
    citizenName: citizenName.trim(),
    citizenContact: citizenContact.trim(),
    isAssisted,
    assistantName: isAssisted ? assistantName.trim() : '',
    assistantId: isAssisted ? assistantId.trim() : '',
    consentMethod: isAssisted ? consentMethod : 'self',
  });

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const validationError = validateDraft();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    const draft = buildDraftPayload();
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }

    // If offline right now, immediately save locally into the pending retry queue
    if (isEffectivelyOffline) {
      setSubmitting(true);
      try {
        const record = await onSubmitGrievance({
          draft,
          classification: null,
          chosenDepartmentId: 'human-triage',
          offlineQueued: true,
        });
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setSubmittedRecord(record);
        setStep('receipt');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setClassifying(true);
    try {
      const result = await onClassify(draft.title, draft.description, lang);
      setClassification(result);
      setChosenDeptId(
        result.confidence < CONFIDENCE_THRESHOLD ? 'human-triage' : result.departmentId,
      );
      setStep('review');
    } catch (err) {
      // AI or network call failed -> save locally with clear Pending Sync / Retry status
      console.error('Classification failed, queueing locally:', err);
      const record = await onSubmitGrievance({
        draft,
        classification: null,
        chosenDepartmentId: 'human-triage',
        offlineQueued: true,
      });
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setSubmittedRecord(record);
      setStep('receipt');
    } finally {
      setClassifying(false);
    }
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const draft = buildDraftPayload();
      const record = await onSubmitGrievance({
        draft,
        classification,
        chosenDepartmentId: chosenDeptId,
        offlineQueued: isEffectivelyOffline,
      });
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setSubmittedRecord(record);
      setStep('receipt');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setCitizenName('');
    setCitizenContact('');
    setAssistedConsentConfirmed(false);
    setClassification(null);
    setSubmittedRecord(null);
    setErrorMsg(null);
    setStep('draft');
  };

  const isLowConfidence =
    classification !== null && classification.confidence < CONFIDENCE_THRESHOLD;

  return (
    <section className="mx-auto max-w-3xl py-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToRoles}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E2A4A] hover:underline whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t.backToRoles}
        </button>

        <div className="text-xs font-mono text-[#52525B] flex items-center gap-2">
          <span className={step === 'draft' ? 'text-[#C85A17] font-semibold' : ''}>
            {localizeDigits(1, lang)}. Details
          </span>
          <span aria-hidden="true">/</span>
          <span className={step === 'review' ? 'text-[#C85A17] font-semibold' : ''}>
            {localizeDigits(2, lang)}. AI Review
          </span>
          <span aria-hidden="true">/</span>
          <span className={step === 'receipt' ? 'text-[#166534] font-semibold' : ''}>
            {localizeDigits(3, lang)}. Tracking ID
          </span>
        </div>
      </div>

      {/* Step 1: Draft Entry */}
      {step === 'draft' && (
        <form
          onSubmit={handleAnalyze}
          className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="pb-4 border-b border-[#DDD6C7]">
            <h1 className="text-2xl font-bold text-[#18181B]">
              {isAssisted ? t.assistedFileTitle : t.fileTitle}
            </h1>
            {isAssisted && (
              <p className="mt-2 text-sm text-[#C85A17] font-medium">{t.assistedBanner}</p>
            )}
          </div>

          {isEffectivelyOffline && (
            <div
              role="status"
              className="flex items-start gap-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md p-4 text-sm text-[#92400E]"
            >
              <WifiOff className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.offlineBanner}</span>
            </div>
          )}

          {isAssisted && (
            <div className="bg-[#F2EFE7] border border-[#DDD6C7] rounded-md p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                    {t.assistantNameLabel} *
                  </label>
                  <input
                    type="text"
                    value={assistantName}
                    onChange={(e) => setAssistantName(e.target.value)}
                    placeholder="e.g. Suman Tiwari"
                    className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                    {t.assistantIdLabel} *
                  </label>
                  <input
                    type="text"
                    value={assistantId}
                    onChange={(e) => setAssistantId(e.target.value)}
                    placeholder="e.g. VOL-14 or OFF-104"
                    className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm font-mono text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                  {t.assistedConsentLabel}
                </label>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="consentMethod"
                      checked={consentMethod === 'verbal_assisted'}
                      onChange={() => setConsentMethod('verbal_assisted')}
                    />
                    <span>{t.consentVerbal}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="consentMethod"
                      checked={consentMethod === 'written_assisted'}
                      onChange={() => setConsentMethod('written_assisted')}
                    />
                    <span>{t.consentWritten}</span>
                  </label>
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={assistedConsentConfirmed}
                  onChange={(e) => setAssistedConsentConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#1E2A4A] text-[#1E2A4A]"
                />
                <span className="text-sm text-[#18181B]">{t.assistedConsentCheck}</span>
              </label>
            </div>
          )}

          {/* Pillar 04 Interoperability: Optional API Civic Registry Lookup */}
          <div className="bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#18181B]">
                {t.registryIdLabel}
              </label>
              <span className="text-xs font-mono text-[#52525B]">{t.registryHint}</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={civicIdInput}
                onChange={(e) => setCivicIdInput(e.target.value)}
                placeholder="NV-1042"
                className="flex-1 rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm font-mono text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
              />
              <button
                type="button"
                disabled={registryBusy || !civicIdInput.trim()}
                onClick={() => void handleVerifyCivicId()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md border border-[#1E2A4A] bg-white text-[#1E2A4A] hover:bg-[#F2EFE7] disabled:opacity-45 whitespace-nowrap"
              >
                <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                {registryBusy ? 'Verifying...' : t.registryVerifyBtn}
              </button>
            </div>
            {registryStatus && (
              <p className="text-xs font-medium text-[#166534]">{registryStatus}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                {t.citizenNameLabel} *
              </label>
              <input
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                placeholder="e.g. Asha Nair (Synthetic)"
                className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                {t.citizenContactLabel}
              </label>
              <input
                type="text"
                value={citizenContact}
                onChange={(e) => setCitizenContact(e.target.value)}
                placeholder="90000-00000"
                className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm font-mono text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              {t.wardLabel} *
            </label>
            <select
              value={wardZone}
              onChange={(e) => setWardZone(e.target.value)}
              className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2.5 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
            >
              {SYNTHETIC_WARDS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          {/* Pillar 02 Inclusive Access: Low-Literacy Quick-Tap Common Issue Starters */}
          <div>
            <p className="text-xs font-semibold text-[#18181B] mb-2">{t.quickStartersLabel}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {QUICK_ISSUE_STARTERS.map((starter) => (
                <button
                  key={starter.id}
                  type="button"
                  onClick={() => {
                    setTitle(starter.subjects[lang]);
                    if (!description.trim()) {
                      setDescription(starter.subjects[lang]);
                    }
                  }}
                  className="px-3 py-2 text-left text-xs font-medium rounded-md border border-[#DDD6C7] bg-[#FAF8F3] text-[#18181B] hover:border-[#1E2A4A] hover:bg-[#F2EFE7] transition-colors"
                >
                  {starter.labels[lang]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              {t.issueTitleLabel} *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="e.g. Low drinking water pressure in Block B"
              className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-[#18181B]">
                {t.issueDescLabel} *
              </label>
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md border whitespace-nowrap ${
                  listening
                    ? 'bg-[#FEF2F2] border-[#B91C1C] text-[#991B1B]'
                    : 'bg-[#FAF8F3] border-[#DDD6C7] text-[#1E2A4A] hover:bg-[#F2EFE7]'
                }`}
              >
                {listening ? (
                  <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {listening ? t.listeningBtn : t.voiceInputBtn}
              </button>
            </div>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.issueDescPlaceholder}
              className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
            />
            {voiceNote && <p className="mt-1 text-xs text-[#B45309]">{voiceNote}</p>}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3 text-sm text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#52525B]">
              AI suggests a department before submission. Confidence &lt;70% goes to human triage.
            </p>
            <button
              type="submit"
              disabled={classifying || submitting}
              className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {classifying ? t.analyzingBtn : t.analyzeBtn}
            </button>
          </div>
        </form>
      )}

      {/* Step 2: AI Suggestion Review & Citizen Confirmation / Override */}
      {step === 'review' && classification && (
        <div className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-[#DDD6C7]">
            <h1 className="text-2xl font-bold text-[#18181B]">{t.aiReviewTitle}</h1>
            <p className="mt-1 text-sm text-[#52525B]">{title}</p>
          </div>

          {/* Transparent AI Classification Ledger Box */}
          <div className="bg-[#F2EFE7] border border-[#DDD6C7] rounded-md p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-[#52525B]">{t.aiSuggestedDept}</p>
                <p className="text-lg font-bold text-[#18181B]">
                  {getDepartmentName(classification.departmentId, lang)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#52525B]">{t.aiConfidenceLabel}</p>
                <p
                  className={`text-2xl font-mono font-semibold tabular-nums ${
                    isLowConfidence ? 'text-[#B45309]' : 'text-[#166534]'
                  }`}
                >
                  {localizeDigits(classification.confidence, lang)}%
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDD6C7]">
              <p className="text-xs text-[#52525B]">{t.aiReasonLabel}</p>
              <p className="mt-0.5 text-sm text-[#18181B]">{classification.reason}</p>
            </div>
          </div>

          {/* Explicit <70% Human Triage Notice */}
          {isLowConfidence && (
            <div
              role="status"
              className="flex items-start gap-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md p-4 text-sm text-[#92400E]"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.lowConfidenceBanner}</span>
            </div>
          )}

          {/* Citizen Confirmation or Department Override */}
          <div>
            <label className="block text-sm font-semibold text-[#18181B] mb-2">
              {t.confirmOrChangeLabel}
            </label>
            <select
              value={chosenDeptId}
              onChange={(e) => setChosenDeptId(e.target.value)}
              className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2.5 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
            >
              {SYNTHETIC_DEPARTMENTS.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} — {dept.names[lang]}
                  {dept.id === classification.departmentId ? ' (AI Suggested)' : ''}
                </option>
              ))}
            </select>
            {isLowConfidence && chosenDeptId === 'human-triage' && (
              <p className="mt-1.5 text-xs text-[#52525B]">
                Defaulted to Human Triage Queue due to &lt;70% confidence. You may still select a
                specific department if you know the exact office.
              </p>
            )}
          </div>

          {/* Exception Design: Duplicate Open-Case Guard in Same Ward & Department */}
          {(() => {
            const possibleDup = existingGrievances.find(
              (g) =>
                g.status !== 'Resolved' &&
                g.wardZone === wardZone &&
                chosenDeptId !== 'human-triage' &&
                g.assignedDepartmentId === chosenDeptId,
            );
            if (!possibleDup) return null;
            return (
              <div
                role="status"
                className="bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-4 text-xs sm:text-sm space-y-2"
              >
                <p className="font-semibold text-[#18181B]">
                  {t.duplicateWarnTitle}:{' '}
                  <span className="font-mono text-[#C85A17]">{possibleDup.trackingId}</span>
                </p>
                <p className="text-[#52525B]">
                  “{possibleDup.title}” ({getStatusLabel(possibleDup.status, t)}). You can track
                  the existing case or still submit yours below if it is a separate issue.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenTracker(possibleDup.trackingId)}
                  className="text-xs font-semibold text-[#1E2A4A] hover:underline"
                >
                  Open {possibleDup.trackingId} in Tracker
                </button>
              </div>
            );
          })()}

          {errorMsg && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3 text-sm text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {t.submitFinalBtn}
            </button>
            <button
              type="button"
              onClick={() => setStep('draft')}
              className="px-4 py-2.5 text-sm font-medium rounded-md border border-[#DDD6C7] bg-white text-[#18181B] hover:bg-[#F2EFE7] transition-colors whitespace-nowrap"
            >
              {t.editDraftBtn}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Tracking Receipt (Synced or Offline Pending) */}
      {step === 'receipt' && submittedRecord && (
        <div className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3 pb-4 border-b border-[#DDD6C7]">
            {submittedRecord.syncStatus === 'pending_sync' ? (
              <Clock className="w-6 h-6 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <h1 className="text-2xl font-bold text-[#18181B]">
                {submittedRecord.syncStatus === 'pending_sync'
                  ? t.submittedOfflineTitle
                  : t.submittedSuccessTitle}
              </h1>
              <p className="mt-1 text-sm text-[#52525B]">
                {submittedRecord.syncStatus === 'pending_sync'
                  ? t.offlineBanner
                  : submittedRecord.humanTriageRequired
                    ? t.lowConfidenceBanner
                    : 'Your grievance has been recorded in the civic ledger with a verifiable audit trail.'}
              </p>
            </div>
          </div>

          <div className="bg-[#F2EFE7] border border-[#DDD6C7] rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#52525B]">Tracking ID</p>
              <p className="text-2xl font-mono font-semibold tabular-nums text-[#18181B]">
                {submittedRecord.trackingId}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(submittedRecord.trackingId).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#DDD6C7] bg-white text-[#18181B] hover:bg-[#FAF8F3] whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : t.copyTrackingId}
              </button>
              <button
                type="button"
                onClick={() => {
                  const sms = `Grievance Desk ID ${submittedRecord.trackingId} | Status: ${submittedRecord.status} | Dept: ${getDepartmentName(submittedRecord.assignedDepartmentId, 'en')} | Ward: ${submittedRecord.wardZone}`.slice(
                    0,
                    160,
                  );
                  navigator.clipboard?.writeText(sms).catch(() => {});
                  setCopiedSms(true);
                  setTimeout(() => setCopiedSms(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#1E2A4A] bg-white text-[#1E2A4A] hover:bg-[#FAF8F3] whitespace-nowrap"
              >
                {copiedSms ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSms ? 'SMS Copied' : t.copySmsBtn}
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#52525B]">Current Status</dt>
              <dd className={`mt-0.5 ${getStatusColorClass(submittedRecord.status)}`}>
                {getStatusLabel(submittedRecord.status, t)}
                {submittedRecord.syncStatus === 'pending_sync' && (
                  <span className="ml-2 text-xs font-mono text-[#B45309]">
                    · {t.pendingSyncLabel}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#52525B]">Assigned Queue / Department</dt>
              <dd className="mt-0.5 font-medium text-[#18181B]">
                {getDepartmentName(submittedRecord.assignedDepartmentId, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#52525B]">AI Confidence</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-[#18181B]">
                {submittedRecord.syncStatus === 'pending_sync'
                  ? 'Pending AI Retry'
                  : `${localizeDigits(submittedRecord.aiConfidence, lang)}%`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#52525B]">Filed At</dt>
              <dd className="mt-0.5 font-mono text-xs text-[#52525B]">
                {formatCivicTime(submittedRecord.createdAt, lang)}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenTracker(submittedRecord.trackingId)}
              className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] transition-colors whitespace-nowrap"
            >
              {t.trackThisCaseBtn}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 text-sm font-medium rounded-md border border-[#DDD6C7] bg-white text-[#18181B] hover:bg-[#F2EFE7] transition-colors whitespace-nowrap"
            >
              {t.fileAnotherBtn}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. CASE TRACKER VIEW                                                       */
/* -------------------------------------------------------------------------- */

interface CaseTrackerProps {
  lang: Language;
  t: Translations;
  grievances: GrievanceRecord[];
  auditLogs: AuditLogRecord[];
  initialTrackingId: string;
  onRetryPending: () => void;
}

const STATUS_STEPS: GrievanceStatus[] = ['Received', 'Routed', 'In Progress', 'Resolved'];

export function CaseTracker({
  lang,
  t,
  grievances,
  auditLogs,
  initialTrackingId,
  onRetryPending,
}: CaseTrackerProps) {
  const [query, setQuery] = useState(initialTrackingId || grievances[0]?.trackingId || '');
  const [activeId, setActiveId] = useState(initialTrackingId || grievances[0]?.trackingId || '');

  const matched = grievances.find(
    (g) => g.trackingId.toLowerCase() === activeId.trim().toLowerCase(),
  );

  const caseAudits = matched
    ? auditLogs.filter((a) => a.trackingId === matched.trackingId)
    : [];

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveId(query.trim());
  };

  return (
    <section className="mx-auto max-w-4xl py-6 space-y-6">
      <div className="bg-white border border-[#DDD6C7] rounded-lg p-6">
        <h1 className="text-2xl font-bold text-[#18181B]">{t.trackTitle}</h1>
        <form onSubmit={handleLookup} className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.trackPlaceholder}
              className="w-full rounded-md border border-[#DDD6C7] bg-white pl-9 pr-3 py-2.5 text-sm font-mono text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] transition-colors whitespace-nowrap"
          >
            {t.trackSearchBtn}
          </button>
        </form>

        {/* Quick-select IDs from ledger */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#52525B]">
          <span>Recent IDs:</span>
          {grievances.slice(0, 6).map((g) => (
            <button
              key={g.trackingId}
              type="button"
              onClick={() => {
                setQuery(g.trackingId);
                setActiveId(g.trackingId);
              }}
              className={`font-mono hover:underline whitespace-nowrap ${
                activeId === g.trackingId ? 'text-[#C85A17] font-semibold' : 'text-[#1E2A4A]'
              }`}
            >
              {g.trackingId}
            </button>
          ))}
        </div>
      </div>

      {!matched && activeId && (
        <div className="bg-white border border-[#DDD6C7] rounded-lg p-6 text-sm text-[#52525B]">
          {t.trackNotFound}
        </div>
      )}

      {matched && (
        <div className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#DDD6C7]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#52525B]">
                <span className="text-[#18181B] font-semibold">{matched.trackingId}</span>
                <span aria-hidden="true">·</span>
                <span>{matched.wardZone}</span>
                <span aria-hidden="true">·</span>
                <span>{formatCivicTime(matched.createdAt, lang)}</span>
              </div>
              <h2 className="mt-1.5 text-xl font-bold text-[#18181B]">{matched.title}</h2>
              <p className="mt-2 text-sm text-[#52525B] leading-relaxed">{matched.description}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#52525B]">Status</p>
              <p className={`text-base ${getStatusColorClass(matched.status)}`}>
                {getStatusLabel(matched.status, t)}
              </p>
            </div>
          </div>

          {matched.syncStatus === 'pending_sync' && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md p-4 text-sm text-[#92400E]">
              <div className="flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.pendingSyncLabel}</span>
              </div>
              <button
                type="button"
                onClick={onRetryPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                {t.retrySyncBtn}
              </button>
            </div>
          )}

          {/* 4-Stage Status Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STATUS_STEPS.map((st, idx) => {
              const currentIdx = STATUS_STEPS.indexOf(matched.status);
              const done = idx <= currentIdx;
              return (
                <div
                  key={st}
                  className={`border rounded-md p-3 ${
                    done
                      ? 'bg-[#F2EFE7] border-[#1E2A4A]'
                      : 'bg-white border-[#DDD6C7] opacity-60'
                  }`}
                >
                  <p className="text-xs font-mono text-[#52525B]">
                    {localizeDigits(`0${idx + 1}`, lang)}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#18181B]">
                    {getStatusLabel(st, t)}
                  </p>
                </div>
              );
            })}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#DDD6C7] text-sm">
            <div>
              <dt className="text-xs text-[#52525B]">Assigned Department</dt>
              <dd className="mt-0.5 font-semibold text-[#18181B]">
                {getDepartmentName(matched.assignedDepartmentId, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#52525B]">AI Suggestion &amp; Confidence</dt>
              <dd className="mt-0.5 text-[#18181B]">
                {getDepartmentName(matched.aiDepartmentId, lang)} ·{' '}
                <span className="font-mono tabular-nums">
                  {localizeDigits(matched.aiConfidence, lang)}%
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#52525B]">Filing Mode &amp; Consent</dt>
              <dd className="mt-0.5 text-[#18181B]">
                {matched.isAssisted
                  ? `Assisted by ${matched.assistantName} (${matched.assistantId})`
                  : 'Citizen Self-Service'}
              </dd>
            </div>
          </dl>

          {matched.status === 'Resolved' && matched.resolutionNote && (
            <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-md p-4 text-sm text-[#166534]">
              <p className="font-semibold">
                Verified Resolution · Approved by {matched.resolvedByOfficer}
              </p>
              <p className="mt-1">{matched.resolutionNote}</p>
            </div>
          )}

          {/* Approved Officer Messages */}
          <div>
            <h3 className="text-sm font-semibold text-[#18181B] mb-3">
              {t.approvedMessagesTitle}
            </h3>
            {matched.messages.length === 0 ? (
              <p className="text-sm text-[#52525B]">{t.noMessagesYet}</p>
            ) : (
              <div className="space-y-3">
                {matched.messages.map((m) => (
                  <div
                    key={m.id}
                    className="bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-4 text-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[#18181B] leading-relaxed">{m.body}</p>
                      {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                        <button
                          type="button"
                          onClick={() => {
                            const utt = new SpeechSynthesisUtterance(m.body);
                            utt.lang = LANGUAGE_META[lang].speechLocale;
                            window.speechSynthesis.cancel();
                            window.speechSynthesis.speak(utt);
                          }}
                          title="Read message aloud"
                          className="p-1.5 rounded border border-[#DDD6C7] bg-white text-[#1E2A4A] hover:bg-[#F2EFE7] shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-xs font-mono text-[#52525B]">
                      Approved by {m.approvedByOfficer} · {formatCivicTime(m.approvedAt, lang)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Case-Specific Audit Trail */}
          <div className="pt-4 border-t border-[#DDD6C7]">
            <h3 className="text-sm font-semibold text-[#18181B] mb-3">Case Audit Trail</h3>
            {caseAudits.length === 0 ? (
              <p className="text-xs text-[#52525B]">No audit events recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#DDD6C7] text-xs">
                {caseAudits.map((a) => (
                  <li key={a.id} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <div>
                      <span className="font-semibold text-[#18181B]">{a.action}</span>
                      <span className="mx-1.5 text-[#52525B]">·</span>
                      <span className="text-[#1E2A4A] font-medium">
                        {a.actorType}: {a.actorName}
                      </span>
                      <p className="text-[#52525B] mt-0.5">{a.details}</p>
                    </div>
                    <span className="font-mono text-[#52525B] shrink-0">
                      {formatCivicTime(a.timestamp, lang)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
