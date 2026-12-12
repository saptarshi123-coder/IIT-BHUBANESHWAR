/**
 * Officer & Governance views for Grievance Desk:
 * - Officer PIN Verification Gate
 * - Officer Queue & Resolution Workspace (with mandatory Explicit Approval modals for citizen messages & resolution)
 * - Public Accountability Audit Log
 * - Consent & Data Settings (with accessible Consent Withdrawal)
 */
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  CONFIDENCE_THRESHOLD,
  DEMO_OFFICER_PIN,
  SYNTHETIC_DEPARTMENTS,
  getDepartmentName,
  localizeDigits,
  type ActorType,
  type AuditLogRecord,
  type GrievanceRecord,
  type GrievanceStatus,
  type Language,
  type Translations,
} from '../data/civicData.ts';
import {
  formatCivicTime,
  getStatusColorClass,
  getStatusLabel,
} from './ConsentAndFiling.tsx';

/* -------------------------------------------------------------------------- */
/* 1. OFFICER PIN GATE                                                        */
/* -------------------------------------------------------------------------- */

interface OfficerPinGateProps {
  t: Translations;
  onUnlock: (officerName: string) => void;
  onBack: () => void;
}

export function OfficerPinGate({ t, onUnlock, onBack }: OfficerPinGateProps) {
  const [pin, setPin] = useState('');
  const [officerName, setOfficerName] = useState('Officer R. Kulkarni (OFF-104)');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officerName.trim()) {
      setError('Please enter an officer name and ID for the audit log.');
      return;
    }
    if (pin.trim() !== DEMO_OFFICER_PIN) {
      setError(t.officerPinError);
      return;
    }
    setError('');
    onUnlock(officerName.trim());
  };

  return (
    <section className="mx-auto max-w-md py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#1E2A4A] hover:underline whitespace-nowrap"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        {t.backToRoles}
      </button>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#DDD6C7]">
          <div>
            <h1 className="text-xl font-bold text-[#18181B]">{t.officerPinTitle}</h1>
            <p className="mt-1 text-xs font-mono text-[#C85A17]">{t.officerPinHint}</p>
          </div>
          <KeyRound className="w-5 h-5 text-[#1E2A4A] shrink-0 mt-1" aria-hidden="true" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
            {t.officerNameLabel} *
          </label>
          <input
            type="text"
            value={officerName}
            onChange={(e) => setOfficerName(e.target.value)}
            className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
            {t.officerPinLabel} *
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••"
            className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-base font-mono tracking-widest text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full px-4 py-2.5 text-sm font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] transition-colors whitespace-nowrap"
        >
          {t.officerUnlockBtn}
        </button>
      </form>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. OFFICER DASHBOARD & EXPLICIT APPROVAL WORKSPACE                         */
/* -------------------------------------------------------------------------- */

type QueueFilter = 'all' | 'human_triage' | GrievanceStatus;

interface OfficerDashboardProps {
  lang: Language;
  t: Translations;
  officerName: string;
  grievances: GrievanceRecord[];
  auditLogs: AuditLogRecord[];
  onReassignDepartment: (trackingId: string, newDeptId: string) => Promise<void>;
  onUpdateStatus: (
    trackingId: string,
    nextStatus: GrievanceStatus,
    resolutionNote?: string,
    explicitApproval?: boolean,
  ) => Promise<void>;
  onSendApprovedMessage: (
    trackingId: string,
    body: string,
    explicitApproval: boolean,
  ) => Promise<void>;
  onBackToRoles: () => void;
}

export function OfficerDashboard({
  lang,
  t,
  officerName,
  grievances,
  auditLogs,
  onReassignDepartment,
  onUpdateStatus,
  onSendApprovedMessage,
  onBackToRoles,
}: OfficerDashboardProps) {
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(grievances[0]?.trackingId ?? '');

  const [pendingDept, setPendingDept] = useState<string>('');
  const [draftMessage, setDraftMessage] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Explicit Officer Approval Modal state (mandatory before any citizen message or Resolved status)
  const [approvalModal, setApprovalModal] = useState<'message' | 'resolve' | null>(null);
  const [approvalChecked, setApprovalChecked] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');

  const filteredGrievances = useMemo(() => {
    return grievances.filter((g) => {
      if (filter === 'human_triage') {
        if (!(g.humanTriageRequired || g.aiConfidence < CONFIDENCE_THRESHOLD)) return false;
      } else if (filter !== 'all' && g.status !== filter) {
        return false;
      }
      if (deptFilter !== 'all' && g.assignedDepartmentId !== deptFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          g.trackingId.toLowerCase().includes(q) ||
          g.title.toLowerCase().includes(q) ||
          g.citizenName.toLowerCase().includes(q) ||
          g.wardZone.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [grievances, filter, deptFilter, search]);

  const selected =
    grievances.find((g) => g.trackingId === selectedId) ?? filteredGrievances[0] ?? null;

  const selectedAudits = useMemo(
    () => (selected ? auditLogs.filter((a) => a.trackingId === selected.trackingId) : []),
    [auditLogs, selected],
  );

  const selectCase = (g: GrievanceRecord) => {
    setSelectedId(g.trackingId);
    setPendingDept(g.assignedDepartmentId);
    setDraftMessage('');
    setResolutionNote('');
    setFeedback(null);
  };

  const currentDeptSelection =
    pendingDept && selected && selected.trackingId === selectedId
      ? pendingDept
      : (selected?.assignedDepartmentId ?? 'human-triage');

  const handleSaveDepartment = async () => {
    if (!selected || currentDeptSelection === selected.assignedDepartmentId) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      await onReassignDepartment(selected.trackingId, currentDeptSelection);
      setFeedback('Department updated and recorded in the audit log.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdvanceStatus = async (next: GrievanceStatus) => {
    if (!selected || next === 'Resolved') return;
    setActionBusy(true);
    setFeedback(null);
    try {
      await onUpdateStatus(selected.trackingId, next);
      setFeedback(`Case status changed to ${next} and logged.`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmApproval = async () => {
    if (!selected || !approvalChecked) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      if (approvalModal === 'message') {
        await onSendApprovedMessage(selected.trackingId, draftMessage.trim(), true);
        setDraftMessage('');
        setFeedback('Officer-approved message sent to citizen and recorded in audit log.');
      } else if (approvalModal === 'resolve') {
        if (!resolutionNote.trim()) return;
        await onUpdateStatus(selected.trackingId, 'Resolved', resolutionNote.trim(), true);
        setResolutionNote('');
        setFeedback('Case explicitly approved and marked Resolved in the audit log.');
      }
      setApprovalModal(null);
      setApprovalChecked(false);
    } finally {
      setActionBusy(false);
    }
  };

  const humanTriageCount = grievances.filter(
    (g) => g.humanTriageRequired || g.aiConfidence < CONFIDENCE_THRESHOLD,
  ).length;

  return (
    <section className="py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToRoles}
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E2A4A] hover:underline whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            {t.backToRoles}
          </button>
          <h1 className="text-2xl font-bold text-[#18181B]">{t.officerQueueTitle}</h1>
        </div>
        <div className="text-xs font-mono text-[#52525B]">
          Signed Officer: <span className="text-[#18181B] font-semibold">{officerName}</span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-[#DDD6C7] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2EFE7] rounded-md w-fit max-w-full overflow-x-auto">
          {(
            [
              { id: 'all', label: `${t.filterAll} (${localizeDigits(grievances.length, lang)})` },
              {
                id: 'human_triage',
                label: `${t.filterHumanTriage} (${localizeDigits(humanTriageCount, lang)})`,
              },
              { id: 'Received', label: t.statusReceived },
              { id: 'Routed', label: t.statusRouted },
              { id: 'In Progress', label: t.statusInProgress },
              { id: 'Resolved', label: t.statusResolved },
            ] as Array<{ id: QueueFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-[#18181B] shadow-xs font-semibold'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <Search
              className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Tracking ID, subject, ward, or citizen..."
              className="w-full rounded-md border border-[#DDD6C7] bg-white pl-9 pr-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by Department"
            className="rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
          >
            <option value="all">All Departments</option>
            {SYNTHETIC_DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.names[lang]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split Workspace: Queue List + Action Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Queue Column */}
        <div className="lg:col-span-7 bg-white border border-[#DDD6C7] rounded-lg divide-y divide-[#DDD6C7]">
          {filteredGrievances.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#52525B]">
              No grievances match the current queue filters.
            </div>
          ) : (
            filteredGrievances.map((g) => {
              const isSelected = selected?.trackingId === g.trackingId;
              const lowConf = g.aiConfidence < CONFIDENCE_THRESHOLD;
              return (
                <button
                  key={g.trackingId}
                  type="button"
                  onClick={() => selectCase(g)}
                  className={`w-full text-left p-4 sm:p-5 transition-colors block ${
                    isSelected ? 'bg-[#F2EFE7]' : 'hover:bg-[#FAF8F3]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[#52525B]">
                      <span className="font-semibold text-[#18181B]">{g.trackingId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{g.wardZone}</span>
                      {g.isAssisted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C85A17]">Assisted ({g.assistantId})</span>
                        </>
                      )}
                    </div>
                    <span className={getStatusColorClass(g.status)}>
                      {getStatusLabel(g.status, t)}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm font-semibold text-[#18181B]">{g.title}</p>

                  {/* Required AI Suggestion, Tabular Confidence, and One-Line Reason */}
                  <div className="mt-2 pt-2 border-t border-[#E8E2D6] text-xs space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[#52525B]">
                      <span>
                        AI Suggestion:{' '}
                        <strong className="text-[#18181B]">
                          {getDepartmentName(g.aiDepartmentId, lang)}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          lowConf ? 'text-[#B45309]' : 'text-[#166534]'
                        }`}
                      >
                        {localizeDigits(g.aiConfidence, lang)}% confidence
                      </span>
                      {lowConf && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#B45309]">
                            Human Triage Required
                          </span>
                        </>
                      )}
                      {g.syncStatus === 'pending_sync' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#B45309]">Pending Sync</span>
                        </>
                      )}
                    </div>
                    <p className="text-[#52525B] line-clamp-2">Reason: {g.aiReason}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Case Detail & Officer Decision Column */}
        <div className="lg:col-span-5 bg-white border border-[#DDD6C7] rounded-lg p-5 sm:p-6 space-y-5">
          {!selected ? (
            <p className="text-sm text-[#52525B]">Select a grievance from the queue to inspect.</p>
          ) : (
            <>
              <div className="pb-4 border-b border-[#DDD6C7]">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#52525B]">
                  <span className="font-semibold text-[#18181B]">{selected.trackingId}</span>
                  <span>{formatCivicTime(selected.createdAt, lang)}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-[#18181B]">{selected.title}</h2>
                <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
                  {selected.description}
                </p>
                <div className="mt-3 text-xs text-[#52525B] space-y-0.5">
                  <p>
                    Citizen: <strong className="text-[#18181B]">{selected.citizenName}</strong>
                    {selected.citizenContact ? ` · ${selected.citizenContact}` : ''}
                  </p>
                  <p>
                    Consent: <span className="font-mono">{selected.consentMethod}</span> ·{' '}
                    {formatCivicTime(selected.consentTimestamp, lang)}
                  </p>
                </div>
              </div>

              {/* AI Triage Box */}
              <div className="bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#18181B]">AI Classification</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      selected.aiConfidence < CONFIDENCE_THRESHOLD
                        ? 'text-[#B45309]'
                        : 'text-[#166534]'
                    }`}
                  >
                    {localizeDigits(selected.aiConfidence, lang)}%
                  </span>
                </div>
                <p className="text-[#18181B]">
                  Suggested: {getDepartmentName(selected.aiDepartmentId, lang)}
                </p>
                <p className="text-[#52525B]">{selected.aiReason}</p>
              </div>

              {/* Department Reassignment */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#18181B]">
                  {t.reassignDeptLabel}
                </label>
                <div className="flex gap-2">
                  <select
                    value={currentDeptSelection}
                    onChange={(e) => setPendingDept(e.target.value)}
                    disabled={selected.status === 'Resolved'}
                    className="flex-1 rounded-md border border-[#DDD6C7] bg-white px-2.5 py-2 text-xs text-[#18181B] disabled:opacity-60"
                  >
                    {SYNTHETIC_DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.names[lang]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={
                      actionBusy ||
                      selected.status === 'Resolved' ||
                      currentDeptSelection === selected.assignedDepartmentId
                    }
                    onClick={handleSaveDepartment}
                    className="px-3 py-2 text-xs font-semibold rounded-md border border-[#1E2A4A] text-[#1E2A4A] hover:bg-[#F2EFE7] disabled:opacity-40 whitespace-nowrap"
                  >
                    Route
                  </button>
                </div>
              </div>

              {/* Status Actions (Never auto-resolves) */}
              {selected.status !== 'Resolved' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {selected.status === 'Received' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleAdvanceStatus('Routed')}
                      className="px-3 py-2 text-xs font-semibold rounded-md border border-[#DDD6C7] bg-white text-[#18181B] hover:bg-[#F2EFE7] whitespace-nowrap"
                    >
                      Mark Routed
                    </button>
                  )}
                  {selected.status !== 'In Progress' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleAdvanceStatus('In Progress')}
                      className="px-3 py-2 text-xs font-semibold rounded-md border border-[#1E2A4A] text-[#1E2A4A] bg-white hover:bg-[#F2EFE7] whitespace-nowrap"
                    >
                      {t.moveInProgressBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setApprovalChecked(false);
                      setApprovalModal('resolve');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#166534] text-white hover:bg-[#14532D] whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.markResolvedBtn}
                  </button>
                </div>
              )}

              {selected.status === 'Resolved' && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-md p-3.5 text-xs text-[#166534]">
                  <p className="font-semibold">
                    Resolved · Approved by {selected.resolvedByOfficer}
                  </p>
                  <p className="mt-1">{selected.resolutionNote}</p>
                </div>
              )}

              {/* Draft Citizen Message (Requires Explicit Approval Modal) */}
              <div className="pt-4 border-t border-[#DDD6C7] space-y-2">
                <label className="block text-xs font-semibold text-[#18181B]">
                  {t.draftReplyLabel}
                </label>
                <textarea
                  rows={3}
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder="Write a concise update for the citizen (requires explicit officer approval before sending)..."
                  className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
                />
                <button
                  type="button"
                  disabled={actionBusy || draftMessage.trim().length < 5}
                  onClick={() => {
                    setApprovalChecked(false);
                    setApprovalModal('message');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] disabled:opacity-45 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.sendReplyBtn}
                </button>
              </div>

              {feedback && (
                <p role="status" className="text-xs font-medium text-[#166534]">
                  {feedback}
                </p>
              )}

              {/* Sent Messages & Mini Audit */}
              {selected.messages.length > 0 && (
                <div className="pt-3 border-t border-[#DDD6C7] space-y-2">
                  <p className="text-xs font-semibold text-[#18181B]">
                    Sent Officer-Approved Replies ({localizeDigits(selected.messages.length, lang)})
                  </p>
                  {selected.messages.map((m) => (
                    <div
                      key={m.id}
                      className="bg-[#FAF8F3] border border-[#DDD6C7] rounded p-2.5 text-xs"
                    >
                      <p className="text-[#18181B]">{m.body}</p>
                      <p className="mt-1 font-mono text-[11px] text-[#52525B]">
                        {m.approvedByOfficer} · {formatCivicTime(m.approvedAt, lang)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-[#DDD6C7]">
                <p className="text-xs font-semibold text-[#18181B] mb-2">
                  Case Audit Log ({localizeDigits(selectedAudits.length, lang)})
                </p>
                <ul className="space-y-2 max-h-48 overflow-y-auto text-xs">
                  {selectedAudits.map((a) => (
                    <li key={a.id} className="pb-2 border-b border-[#EFECE4] last:border-b-0">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-[#18181B]">{a.action}</span>
                        <span className="font-mono text-[11px] text-[#52525B]">
                          {formatCivicTime(a.timestamp, lang)}
                        </span>
                      </div>
                      <p className="text-[#52525B]">
                        {a.actorType} ({a.actorName}) — {a.details}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mandatory Explicit Officer Approval Modal */}
      {approvalModal && selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="bg-white border border-[#DDD6C7] rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start gap-3 pb-3 border-b border-[#DDD6C7]">
              <ShieldAlert className="w-5 h-5 text-[#C85A17] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-lg font-bold text-[#18181B]">
                  {approvalModal === 'message'
                    ? t.approvalModalTitleMsg
                    : t.approvalModalTitleResolve}
                </h3>
                <p className="text-xs font-mono text-[#52525B]">
                  {selected.trackingId} · Approving Officer: {officerName}
                </p>
              </div>
            </div>

            {approvalModal === 'message' ? (
              <div className="bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-3.5 text-sm text-[#18181B]">
                {draftMessage}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                  {t.resolutionNoteLabel} *
                </label>
                <textarea
                  rows={3}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Describe field verification and action taken before closing..."
                  className="w-full rounded-md border border-[#DDD6C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
                />
              </div>
            )}

            <label className="flex items-start gap-2.5 cursor-pointer text-sm text-[#18181B]">
              <input
                type="checkbox"
                checked={approvalChecked}
                onChange={(e) => setApprovalChecked(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#1E2A4A] text-[#1E2A4A]"
              />
              <span>
                {approvalModal === 'message'
                  ? t.approvalCheckboxMsg
                  : t.approvalCheckboxResolve}
              </span>
            </label>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setApprovalModal(null);
                  setApprovalChecked(false);
                }}
                className="px-4 py-2 text-xs font-medium rounded-md border border-[#DDD6C7] text-[#18181B] hover:bg-[#F2EFE7] whitespace-nowrap"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={
                  actionBusy ||
                  !approvalChecked ||
                  (approvalModal === 'resolve' && resolutionNote.trim().length < 5)
                }
                onClick={handleConfirmApproval}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] disabled:opacity-45 whitespace-nowrap"
              >
                {t.confirmApprovalBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. VISIBLE CHRONOLOGICAL AUDIT LOG                                         */
/* -------------------------------------------------------------------------- */

interface AuditLogViewProps {
  lang: Language;
  t: Translations;
  auditLogs: AuditLogRecord[];
}

export function AuditLogView({ lang, t, auditLogs }: AuditLogViewProps) {
  const [actorFilter, setActorFilter] = useState<'all' | ActorType>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return auditLogs.filter((entry) => {
      if (actorFilter !== 'all' && entry.actorType !== actorFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hit =
          (entry.trackingId ?? '').toLowerCase().includes(q) ||
          entry.actorName.toLowerCase().includes(q) ||
          entry.action.toLowerCase().includes(q) ||
          entry.details.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [auditLogs, actorFilter, query]);

  return (
    <section className="py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#18181B]">{t.auditTitle}</h1>
        <p className="mt-1 text-sm text-[#52525B]">{t.auditSubtitle}</p>
      </div>

      <div className="bg-white border border-[#DDD6C7] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F2EFE7] rounded-md overflow-x-auto">
          {(['all', 'AI', 'Officer', 'Citizen', 'Volunteer'] as const).map((actor) => (
            <button
              key={actor}
              type="button"
              onClick={() => setActorFilter(actor)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                actorFilter === actor
                  ? 'bg-white text-[#18181B] font-semibold shadow-xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {actor === 'all' ? 'All Actors' : actor}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search
            className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by Tracking ID or action..."
            className="w-full rounded-md border border-[#DDD6C7] bg-white pl-9 pr-3 py-2 text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#1E2A4A]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#DDD6C7] rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DDD6C7] bg-[#FAF8F3] text-xs text-[#52525B]">
              <th className="py-3 px-4 font-semibold whitespace-nowrap">Timestamp</th>
              <th className="py-3 px-4 font-semibold whitespace-nowrap">Case ID</th>
              <th className="py-3 px-4 font-semibold whitespace-nowrap">Actor</th>
              <th className="py-3 px-4 font-semibold whitespace-nowrap">Action</th>
              <th className="py-3 px-4 font-semibold">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDD6C7] text-xs sm:text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#52525B]">
                  No audit events match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#FAF8F3]">
                  <td className="py-3 px-4 font-mono text-xs text-[#52525B] whitespace-nowrap">
                    {formatCivicTime(entry.timestamp, lang)}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#18181B] whitespace-nowrap">
                    {entry.trackingId ?? 'PORTAL'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="font-semibold text-[#1E2A4A]">{entry.actorType}</span>
                    <span className="text-[#52525B]"> · {entry.actorName}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#18181B] whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="py-3 px-4 text-[#52525B] max-w-md">{entry.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. CONSENT & DATA SETTINGS (INCLUDING WITHDRAW CONSENT)                    */
/* -------------------------------------------------------------------------- */

interface ConsentSettingsViewProps {
  lang: Language;
  t: Translations;
  consentTimestamp: string | null;
  cloudUserEmail: string | null;
  pendingCount: number;
  simulateOffline: boolean;
  onToggleSimulateOffline: () => void;
  onRetryPending: () => void;
  onCloudSignIn: () => void;
  onCloudSignOut: () => void;
  onWithdrawConsent: () => void;
}

export function ConsentSettingsView({
  lang,
  t,
  consentTimestamp,
  cloudUserEmail,
  pendingCount,
  simulateOffline,
  onToggleSimulateOffline,
  onRetryPending,
  onCloudSignIn,
  onCloudSignOut,
  onWithdrawConsent,
}: ConsentSettingsViewProps) {
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  return (
    <section className="mx-auto max-w-3xl py-6 space-y-6">
      <div className="bg-white border border-[#DDD6C7] rounded-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#DDD6C7]">
          <div>
            <h1 className="text-2xl font-bold text-[#18181B]">{t.settingsTitle}</h1>
            {consentTimestamp && (
              <p className="mt-1 text-xs font-mono text-[#166534]">
                {t.settingsActiveStatus} {formatCivicTime(consentTimestamp, lang)}
              </p>
            )}
          </div>
          <ShieldCheck className="w-6 h-6 text-[#166534] shrink-0" aria-hidden="true" />
        </div>

        {/* Cloud Sync & Offline Resilience Controls */}
        <div className="space-y-4 pb-5 border-b border-[#DDD6C7]">
          <h2 className="text-sm font-semibold text-[#18181B]">
            Cloud Ledger Sync &amp; Offline Queue
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-4">
            <div className="flex items-center gap-2.5 text-sm">
              <Cloud className="w-4 h-4 text-[#1E2A4A] shrink-0" aria-hidden="true" />
              {cloudUserEmail ? (
                <span>
                  {t.cloudSignedInAs}: <strong className="font-mono text-xs">{cloudUserEmail}</strong>
                </span>
              ) : (
                <span className="text-[#52525B]">
                  Working in local browser ledger. Sign in with Google to sync with PostgreSQL.
                </span>
              )}
            </div>
            {cloudUserEmail ? (
              <button
                type="button"
                onClick={onCloudSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DDD6C7] bg-white text-[#18181B] hover:bg-[#F2EFE7] whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                {t.cloudSignOutBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={onCloudSignIn}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] whitespace-nowrap"
              >
                {t.cloudSignInBtn}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F3] border border-[#DDD6C7] rounded-md p-4 text-sm">
            <div>
              <p className="font-medium text-[#18181B]">
                Pending Offline Queue:{' '}
                <span className="font-mono tabular-nums">{localizeDigits(pendingCount, lang)}</span>
              </p>
              <p className="text-xs text-[#52525B]">
                Toggle offline simulation to verify local queueing and auto-retry upon reconnect.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSimulateOffline}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap ${
                  simulateOffline
                    ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                    : 'bg-white border-[#DDD6C7] text-[#18181B] hover:bg-[#F2EFE7]'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                {simulateOffline ? 'Offline Test: ON' : t.offlineModeToggle}
              </button>
              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={onRetryPending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1E2A4A] text-white hover:bg-[#16203A] whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.retrySyncBtn}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Withdraw Consent Control */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#991B1B]">Withdraw Informed Consent</h2>
          <p className="text-sm text-[#52525B] leading-relaxed">{t.withdrawConfirmText}</p>

          {!confirmWithdraw ? (
            <button
              type="button"
              onClick={() => setConfirmWithdraw(true)}
              className="px-4 py-2 text-sm font-semibold rounded-md border border-[#B91C1C] text-[#B91C1C] bg-white hover:bg-[#FEF2F2] whitespace-nowrap"
            >
              {t.withdrawConsentBtn}
            </button>
          ) : (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-md p-4 space-y-3">
              <div className="flex items-start gap-2 text-sm text-[#991B1B]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Confirm withdrawal? You will return to the Consent Gate before any further data
                  entry is allowed.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmWithdraw(false);
                    onWithdrawConsent();
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#B91C1C] text-white hover:bg-[#991B1B] whitespace-nowrap"
                >
                  Confirm &amp; Withdraw Consent
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWithdraw(false)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-[#DDD6C7] bg-white text-[#18181B] whitespace-nowrap"
                >
                  {t.cancelBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
