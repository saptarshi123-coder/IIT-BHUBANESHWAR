/**
 * Shared types, synthetic civic directory (departments & wards), synthetic sample cases,
 * and complete 4-language (English, Hindi, Bengali, Odia) UI dictionary for Grievance Desk.
 * All names, wards, and departments are invented synthetic data for hackathon demo use only.
 */

export type Language = 'en' | 'hi' | 'bn' | 'or';

export type GrievanceStatus = 'Received' | 'Routed' | 'In Progress' | 'Resolved';

export type SyncStatus = 'synced' | 'local_only' | 'pending_sync' | 'sync_error';

export type ConsentMethod = 'self' | 'verbal_assisted' | 'written_assisted';

export type ActorType = 'Citizen' | 'Volunteer' | 'AI' | 'Officer' | 'System';

export interface Department {
  id: string;
  code: string;
  names: Record<Language, string>;
  scope: string;
}

export interface CitizenMessageRecord {
  id: string;
  trackingId: string;
  body: string;
  approvedByOfficer: string;
  approvedAt: string;
}

export interface AuditLogRecord {
  id: string;
  trackingId: string | null;
  actorType: ActorType;
  actorName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface GrievanceRecord {
  trackingId: string;
  title: string;
  description: string;
  language: Language;
  wardZone: string;
  citizenName: string;
  citizenContact: string;
  isAssisted: boolean;
  assistantName: string;
  assistantId: string;
  consentMethod: ConsentMethod;
  consentTimestamp: string;
  aiDepartmentId: string;
  aiConfidence: number;
  aiReason: string;
  assignedDepartmentId: string;
  humanTriageRequired: boolean;
  status: GrievanceStatus;
  resolutionNote: string;
  resolvedByOfficer: string;
  resolvedAt: string | null;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
  messages: CitizenMessageRecord[];
}

export interface ClassificationResult {
  departmentId: string;
  confidence: number;
  reason: string;
  detectedLanguage: Language;
}

export const CONFIDENCE_THRESHOLD = 70;
export const DEMO_OFFICER_PIN = '2026';

export const LANGUAGE_META: Record<
  Language,
  { short: string; native: string; label: string; speechLocale: string }
> = {
  en: { short: 'EN', native: 'English', label: 'English', speechLocale: 'en-IN' },
  hi: { short: 'हिं', native: 'हिन्दी', label: 'Hindi', speechLocale: 'hi-IN' },
  bn: { short: 'বাং', native: 'বাংলা', label: 'Bengali', speechLocale: 'bn-IN' },
  or: { short: 'ଓଡ଼ି', native: 'ଓଡ଼ିଆ', label: 'Odia', speechLocale: 'or-IN' },
};

/** Low-literacy quick-tap issue starters across all 4 languages. */
export const QUICK_ISSUE_STARTERS: Array<{
  id: string;
  labels: Record<Language, string>;
  subjects: Record<Language, string>;
}> = [
  {
    id: 'water',
    labels: {
      en: 'Water Supply',
      hi: 'पेयजल समस्या',
      bn: 'পানীয় জল',
      or: 'ପାନୀୟ ଜଳ',
    },
    subjects: {
      en: 'Water pipe leak or no drinking water supply',
      hi: 'पीने के पानी की पाइप लीक या सप्लाई बंद है',
      bn: 'পানীয় জলের পাইপ ফাটা বা জল সরবরাহ বন্ধ',
      or: 'ପାନୀୟ ଜଳ ପାଇପ୍ ଲିକ୍ କିମ୍ବା ଜଳ ଯୋଗାଣ ବନ୍ଦ ଅଛି',
    },
  },
  {
    id: 'road',
    labels: {
      en: 'Road / Drain',
      hi: 'सड़क / नाली',
      bn: 'রাস্তা / নর্দমা',
      or: 'ରାସ୍ତା / ଡ୍ରେନ୍',
    },
    subjects: {
      en: 'Deep potholes or blocked roadside drain',
      hi: 'सड़क पर गहरे गड्ढे या नाली जाम है',
      bn: 'রাস্তায় বড় গর্ত বা নর্দমা আটকে আছে',
      or: 'ରାସ୍ତାରେ ବଡ଼ ଖାଲ କିମ୍ବା ଡ୍ରେନ୍ ବନ୍ଦ ହୋଇଛି',
    },
  },
  {
    id: 'light',
    labels: {
      en: 'Streetlight',
      hi: 'स्ट्रीट लाइट',
      bn: 'রাস্তার আলো',
      or: 'ଷ୍ଟ୍ରିଟ୍ ଲାଇଟ୍',
    },
    subjects: {
      en: 'Streetlight pole not working at night',
      hi: 'रात में गली की स्ट्रीट लाइट नहीं जल रही है',
      bn: 'রাতে রাস্তার আলোর খুঁটি জ্বলছে না',
      or: 'ରାତିରେ ରାସ୍ତା ଆଲୋକ ଜଳୁନାହିଁ',
    },
  },
  {
    id: 'garbage',
    labels: {
      en: 'Sanitation',
      hi: 'सफाई / कचरा',
      bn: 'আবর্জনা সাফাই',
      or: 'ଆବର୍ଜନା ସଫେଇ',
    },
    subjects: {
      en: 'Garbage bin overflowing and uncollected',
      hi: 'सार्वजनिक कचरा पेटी भरी हुई है और सफाई नहीं हुई',
      bn: 'রাস্তার ডাস্টবিন উপচে পড়ছে ও পরিষ্কার হয়নি',
      or: 'ସାର୍ବଜନୀନ ଆବର୍ଜନା କୁଣ୍ଡ ଭର୍ତ୍ତି ହୋଇ ସଫା ହୋଇନାହିଁ',
    },
  },
  {
    id: 'clinic',
    labels: {
      en: 'Health Clinic',
      hi: 'स्वास्थ्य क्लिनिक',
      bn: 'স্বাস্থ্য কেন্দ্র',
      or: 'ସ୍ୱାସ୍ଥ୍ୟ କେନ୍ଦ୍ର',
    },
    subjects: {
      en: 'Community clinic medicine or doctor unavailable',
      hi: 'सामुदायिक क्लिनिक में दवा या डॉक्टर उपलब्ध नहीं हैं',
      bn: 'কমিউনিটি ক্লিনিকে ওষুধ বা চিকিৎসক নেই',
      or: 'ସ୍ୱାସ୍ଥ୍ୟ କେନ୍ଦ୍ରରେ ଔଷଧ କିମ୍ବା ଡାକ୍ତର ନାହାନ୍ତି',
    },
  },
  {
    id: 'records',
    labels: {
      en: 'Civic Card',
      hi: 'नागरिक कार्ड',
      bn: 'নাগরিক নথি',
      or: 'ନାଗରିକ କାର୍ଡ',
    },
    subjects: {
      en: 'Name or address correction in civic record',
      hi: 'नागरिक अभिलेख में नाम या पता सुधार कराना है',
      bn: 'নাগরিক নথিতে নাম বা ঠিকানা সংশোধন প্রয়োজন',
      or: 'ନାଗରିକ ରେକର୍ଡରେ ନାମ କିମ୍ବା ଠିକଣା ସଂଶୋଧନ ଦରକାର',
    },
  },
];

/** Synthetic invented public-service departments (no real government bodies). */
export const SYNTHETIC_DEPARTMENTS: Department[] = [
  {
    id: 'jal-dhara',
    code: 'JD-01',
    names: {
      en: 'Jal-Dhara Water Works',
      hi: 'जल-धारा पेयजल सेवा',
      bn: 'জল-ধারা পানীয় জল বিভাগ',
      or: 'ଜଳ-ଧାରା ପାନୀୟ ଜଳ ବିଭାଗ',
    },
    scope: 'Drinking water supply, pipeline leaks, low pressure, public taps, overhead tanks.',
  },
  {
    id: 'path-setu',
    code: 'PS-02',
    names: {
      en: 'Path-Setu Street & Pathways',
      hi: 'पथ-सेतु सड़क एवं मार्ग विभाग',
      bn: 'পথ-সেতু সড়ক ও ফুটপাত বিভাগ',
      or: 'ପଥ-ସେତୁ ସଡ଼କ ଓ ରାସ୍ତା ବିଭାଗ',
    },
    scope: 'Potholes, broken lanes, footpaths, culverts, stormwater drains along roads.',
  },
  {
    id: 'jyoti-grid',
    code: 'JG-03',
    names: {
      en: 'Jyoti-Grid Public Lighting',
      hi: 'ज्योति-ग्रिड सार्वजनिक प्रकाश सेवा',
      bn: 'জ্যোতি-গ্রিড আলোকসজ্জা বিভাগ',
      or: 'ଜ୍ୟୋତି-ଗ୍ରିଡ୍ ସାଧାରଣ ଆଲୋକ ବିଭାଗ',
    },
    scope: 'Non-working streetlamps, flickering poles, dark alleys, public square lights.',
  },
  {
    id: 'swachh-kendra',
    code: 'SK-04',
    names: {
      en: 'Swachh-Kendra Sanitation Bureau',
      hi: 'स्वच्छ-केंद्र स्वच्छता ब्यूरो',
      bn: 'স্বচ্ছ-কেন্দ্র পরিচ্ছন্নতা বিভাগ',
      or: 'ସ୍ୱଚ୍ଛ-କେନ୍ଦ୍ର ପରିମଳ ବିଭାଗ',
    },
    scope: 'Garbage collection, overflowing bins, blocked open drains, public toilet upkeep.',
  },
  {
    id: 'vayu-seva',
    code: 'VS-05',
    names: {
      en: 'Vayu-Seva Health & Clinics',
      hi: 'वायु-सेवा स्वास्थ्य एवं क्लिनिक',
      bn: 'বায়ু-সেবা স্বাস্থ্য ও ক্লিনিক',
      or: 'ବାୟୁ-ସେବା ସ୍ୱାସ୍ଥ୍ୟ ଓ କ୍ଲିନିକ୍',
    },
    scope: 'Community health posts, vaccination schedules, mosquito fogging, clinic medicine stock.',
  },
  {
    id: 'nagar-setu',
    code: 'NS-06',
    names: {
      en: 'Nagar-Setu Civic Records',
      hi: 'नगर-सेतु नागरिक अभिलेख केंद्र',
      bn: 'নগর-সেতু নাগরিক নথি কেন্দ্র',
      or: 'ନଗର-ସେତୁ ନାଗରିକ ରେକର୍ଡ କେନ୍ଦ୍ର',
    },
    scope: 'Birth/residence record corrections, civic ID cards, community ration slips, fee receipts.',
  },
  {
    id: 'human-triage',
    code: 'HT-00',
    names: {
      en: 'Human Triage Queue',
      hi: 'मानव समीक्षा कतार',
      bn: 'মানব পর্যালোচনা সারি',
      or: 'ମାନବ ସମୀକ୍ଷା ଧାଡ଼ି',
    },
    scope: 'Ambiguous, cross-departmental, or low-confidence (<70%) grievances awaiting officer review.',
  },
];

export const SYNTHETIC_WARDS: string[] = [
  'Nava-Vihar Ward 1 (East Market)',
  'Nava-Vihar Ward 2 (Riverfront Colony)',
  'Nava-Vihar Ward 3 (Banyan Square)',
  'Nava-Vihar Ward 4 (Loom-Weavers Lane)',
  'Nava-Vihar Ward 5 (Hillside Block)',
  'Nava-Vihar Ward 6 (Station Road)',
];

const NATIVE_DIGITS: Record<Language, string[] | null> = {
  en: null,
  hi: ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'],
  bn: ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
  or: ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'],
};

/** Converts ASCII digits (0-9) into native script digits for Hindi, Bengali, or Odia. */
export function localizeDigits(value: string | number, lang: Language): string {
  const str = String(value);
  const map = NATIVE_DIGITS[lang];
  if (!map) return str;
  return str.replace(/[0-9]/g, (d) => map[Number(d)]);
}

export function getDepartmentName(deptId: string, lang: Language): string {
  const found = SYNTHETIC_DEPARTMENTS.find((d) => d.id === deptId);
  return found ? found.names[lang] : deptId;
}

export function generateTrackingId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `GRV-2026-${num}`;
}

/** Synthetic initial demo cases covering all 4 languages, assisted mode, <70% triage, and resolved workflow. */
export function buildSyntheticSeedData(): {
  grievances: GrievanceRecord[];
  auditLogs: AuditLogRecord[];
} {
  const grievances: GrievanceRecord[] = [
    {
      trackingId: 'GRV-2026-1011',
      title: 'Burst drinking water pipe near Banyan bus stop',
      description:
        'Clean water has been leaking from the main roadside pipe since Tuesday morning near Banyan Square. Pressure in nearby homes has dropped sharply.',
      language: 'en',
      wardZone: 'Nava-Vihar Ward 3 (Banyan Square)',
      citizenName: 'Kavita Deshmukh (Synthetic)',
      citizenContact: '90000-11021',
      isAssisted: false,
      assistantName: '',
      assistantId: '',
      consentMethod: 'self',
      consentTimestamp: '2026-12-10T04:10:00.000Z',
      aiDepartmentId: 'jal-dhara',
      aiConfidence: 94,
      aiReason: 'Explicitly reports a burst drinking water pipe and low household water pressure.',
      assignedDepartmentId: 'jal-dhara',
      humanTriageRequired: false,
      status: 'In Progress',
      resolutionNote: '',
      resolvedByOfficer: '',
      resolvedAt: null,
      syncStatus: 'synced',
      createdAt: '2026-12-10T04:12:00.000Z',
      updatedAt: '2026-12-10T08:30:00.000Z',
      messages: [
        {
          id: 'msg-seed-1',
          trackingId: 'GRV-2026-1011',
          body: 'Valve inspection team scheduled for 4:00 PM today at Banyan Square junction. Please store drinking water for 3 hours during repair.',
          approvedByOfficer: 'Officer R. Kulkarni (OFF-104)',
          approvedAt: '2026-12-10T08:30:00.000Z',
        },
      ],
    },
    {
      trackingId: 'GRV-2026-1012',
      title: 'बाजार गली में पिछले चार दिनों से स्ट्रीट लाइट बंद है',
      description:
        'नव-विहार वार्ड 1 के पूर्वी बाजार मोड़ पर तीन खंभों की लाइटें चार दिन से नहीं जल रही हैं। शाम के बाद पैदल चलना कठिन हो रहा है।',
      language: 'hi',
      wardZone: 'Nava-Vihar Ward 1 (East Market)',
      citizenName: 'Mohanlal Verma (Synthetic)',
      citizenContact: '90000-22014',
      isAssisted: true,
      assistantName: 'Suman Tiwari',
      assistantId: 'VOL-08',
      consentMethod: 'verbal_assisted',
      consentTimestamp: '2026-12-10T06:00:00.000Z',
      aiDepartmentId: 'jyoti-grid',
      aiConfidence: 91,
      aiReason: 'Reports three non-functional streetlamp poles in East Market lane.',
      assignedDepartmentId: 'jyoti-grid',
      humanTriageRequired: false,
      status: 'Routed',
      resolutionNote: '',
      resolvedByOfficer: '',
      resolvedAt: null,
      syncStatus: 'synced',
      createdAt: '2026-12-10T06:02:00.000Z',
      updatedAt: '2026-12-10T06:02:00.000Z',
      messages: [],
    },
    {
      trackingId: 'GRV-2026-1013',
      title: 'কলোনির মোড়ে জল জমা ও পুরনো কার্ডের নাম সংশোধন দরকার',
      description:
        'বর্ষার পর থেকে নর্দমার জল রাস্তায় জমছে আর আমার পরিবারের নাগরিক কার্ডে ঠিকানাও ভুল লেখা আছে। কোন দপ্তরে যাব বুঝতে পারছি না।',
      language: 'bn',
      wardZone: 'Nava-Vihar Ward 2 (Riverfront Colony)',
      citizenName: 'Ananya Sen (Synthetic)',
      citizenContact: '90000-33045',
      isAssisted: false,
      assistantName: '',
      assistantId: '',
      consentMethod: 'self',
      consentTimestamp: '2026-12-11T05:18:00.000Z',
      aiDepartmentId: 'human-triage',
      aiConfidence: 54,
      aiReason: 'Combines two separate issues (drain waterlogging and civic card address correction); human officer triage required.',
      assignedDepartmentId: 'human-triage',
      humanTriageRequired: true,
      status: 'Received',
      resolutionNote: '',
      resolvedByOfficer: '',
      resolvedAt: null,
      syncStatus: 'synced',
      createdAt: '2026-12-11T05:20:00.000Z',
      updatedAt: '2026-12-11T05:20:00.000Z',
      messages: [],
    },
    {
      trackingId: 'GRV-2026-1014',
      title: 'ଷ୍ଟେସନ ରୋଡରେ ଆବର୍ଜନା କୁଣ୍ଡ ଭର୍ତ୍ତି ହୋଇଯାଇଛି',
      description:
        'ନବ-ବିହାର ୱାର୍ଡ ୬ ଷ୍ଟେସନ ରୋଡ ପାଖରେ ଥିବା ସାର୍ବଜନୀନ ଆବର୍ଜନା କୁଣ୍ଡ ତିନି ଦିନ ହେଲା ସଫା ହୋଇନାହିଁ । ଦୁର୍ଗନ୍ଧ ଯୋଗୁଁ ଲୋକେ ଅସୁବିଧାରେ ପଡ଼ୁଛନ୍ତି ।',
      language: 'or',
      wardZone: 'Nava-Vihar Ward 6 (Station Road)',
      citizenName: 'Bikash Mohanty (Synthetic)',
      citizenContact: '90000-44098',
      isAssisted: false,
      assistantName: '',
      assistantId: '',
      consentMethod: 'self',
      consentTimestamp: '2026-12-11T07:40:00.000Z',
      aiDepartmentId: 'swachh-kendra',
      aiConfidence: 96,
      aiReason: 'Describes an uncollected overflowing public garbage bin causing foul odor.',
      assignedDepartmentId: 'swachh-kendra',
      humanTriageRequired: false,
      status: 'Routed',
      resolutionNote: '',
      resolvedByOfficer: '',
      resolvedAt: null,
      syncStatus: 'synced',
      createdAt: '2026-12-11T07:42:00.000Z',
      updatedAt: '2026-12-11T07:42:00.000Z',
      messages: [],
    },
    {
      trackingId: 'GRV-2026-1015',
      title: 'Community clinic fever medicine stock replenished',
      description:
        'Hillside Block evening clinic ran out of basic pediatric fever syrup and ORS packets yesterday.',
      language: 'en',
      wardZone: 'Nava-Vihar Ward 5 (Hillside Block)',
      citizenName: 'Farida Begum (Synthetic)',
      citizenContact: '90000-55012',
      isAssisted: false,
      assistantName: '',
      assistantId: '',
      consentMethod: 'self',
      consentTimestamp: '2026-12-09T09:00:00.000Z',
      aiDepartmentId: 'vayu-seva',
      aiConfidence: 93,
      aiReason: 'Mentions essential medicine stockout at the neighborhood community health clinic.',
      assignedDepartmentId: 'vayu-seva',
      humanTriageRequired: false,
      status: 'Resolved',
      resolutionNote:
        'Restocked 120 ORS packets and pediatric syrup at Hillside Block Clinic; pharmacist signed receipt #VS-882.',
      resolvedByOfficer: 'Officer P. Das (OFF-209)',
      resolvedAt: '2026-12-09T14:15:00.000Z',
      syncStatus: 'synced',
      createdAt: '2026-12-09T09:05:00.000Z',
      updatedAt: '2026-12-09T14:15:00.000Z',
      messages: [
        {
          id: 'msg-seed-2',
          trackingId: 'GRV-2026-1015',
          body: 'Essential stock has been delivered to Hillside Block Clinic and is available from 4:00 PM onward.',
          approvedByOfficer: 'Officer P. Das (OFF-209)',
          approvedAt: '2026-12-09T14:15:00.000Z',
        },
      ],
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: 'aud-seed-1',
      trackingId: 'GRV-2026-1011',
      actorType: 'Citizen',
      actorName: 'Kavita Deshmukh (Synthetic)',
      action: 'Consent Recorded',
      details: 'Self-service data consent accepted prior to grievance submission.',
      timestamp: '2026-12-10T04:10:00.000Z',
    },
    {
      id: 'aud-seed-2',
      trackingId: 'GRV-2026-1011',
      actorType: 'AI',
      actorName: 'Routing Assistant',
      action: 'AI Classified',
      details: 'Suggested Jal-Dhara Water Works (94% confidence). Citizen confirmed routing.',
      timestamp: '2026-12-10T04:12:00.000Z',
    },
    {
      id: 'aud-seed-3',
      trackingId: 'GRV-2026-1011',
      actorType: 'Officer',
      actorName: 'Officer R. Kulkarni (OFF-104)',
      action: 'Message Approved & Sent',
      details: 'Status moved to In Progress; officer approved citizen update for valve repair.',
      timestamp: '2026-12-10T08:30:00.000Z',
    },
    {
      id: 'aud-seed-4',
      trackingId: 'GRV-2026-1012',
      actorType: 'Volunteer',
      actorName: 'Suman Tiwari (VOL-08)',
      action: 'Assisted Filing & Consent',
      details: 'Filed on behalf of Mohanlal Verma (Synthetic) with verbal citizen consent recorded.',
      timestamp: '2026-12-10T06:00:00.000Z',
    },
    {
      id: 'aud-seed-5',
      trackingId: 'GRV-2026-1013',
      actorType: 'AI',
      actorName: 'Routing Assistant',
      action: 'Routed to Human Triage',
      details: 'AI confidence 54% (< 70% threshold). Held from auto-routing for human officer review.',
      timestamp: '2026-12-11T05:20:00.000Z',
    },
    {
      id: 'aud-seed-6',
      trackingId: 'GRV-2026-1015',
      actorType: 'Officer',
      actorName: 'Officer P. Das (OFF-209)',
      action: 'Resolution Approved',
      details: 'Explicit officer approval granted; case marked Resolved after clinic restock verification.',
      timestamp: '2026-12-09T14:15:00.000Z',
    },
  ];

  return { grievances, auditLogs };
}

/** Complete 4-language UI copy (English, Hindi, Bengali, Odia). */
export interface Translations {
  brand: string;
  navHome: string;
  navTrack: string;
  navAudit: string;
  navConsent: string;
  consentTitle: string;
  consentSubtitle: string;
  consentWhatTitle: string;
  consentWhatBody: string;
  consentWhyTitle: string;
  consentWhyBody: string;
  consentWithdrawTitle: string;
  consentWithdrawBody: string;
  consentWhoTitle: string;
  consentWhoBody: string;
  readAloudBtn: string;
  stopAudioBtn: string;
  voiceInputBtn: string;
  listeningBtn: string;
  quickStartersLabel: string;
  largeTextBtn: string;
  registryIdLabel: string;
  registryVerifyBtn: string;
  registryHint: string;
  copySmsBtn: string;
  duplicateWarnTitle: string;
  consentRequiredNote: string;
  consentCheckbox: string;
  consentAcceptBtn: string;
  consentDeclineBtn: string;
  consentDeclinedNotice: string;
  roleTitle: string;
  roleSubtitle: string;
  roleCitizenTitle: string;
  roleCitizenDesc: string;
  roleCitizenCta: string;
  roleAssistedTitle: string;
  roleAssistedDesc: string;
  roleAssistedCta: string;
  roleOfficerTitle: string;
  roleOfficerDesc: string;
  roleOfficerCta: string;
  officerPinTitle: string;
  officerPinHint: string;
  officerPinLabel: string;
  officerPinError: string;
  officerNameLabel: string;
  officerUnlockBtn: string;
  backToRoles: string;
  fileTitle: string;
  assistedFileTitle: string;
  assistedBanner: string;
  assistantNameLabel: string;
  assistantIdLabel: string;
  assistedConsentLabel: string;
  assistedConsentCheck: string;
  consentVerbal: string;
  consentWritten: string;
  citizenNameLabel: string;
  citizenContactLabel: string;
  wardLabel: string;
  issueTitleLabel: string;
  issueDescLabel: string;
  issueDescPlaceholder: string;
  analyzeBtn: string;
  analyzingBtn: string;
  aiReviewTitle: string;
  aiSuggestedDept: string;
  aiConfidenceLabel: string;
  aiReasonLabel: string;
  lowConfidenceBanner: string;
  confirmOrChangeLabel: string;
  submitFinalBtn: string;
  editDraftBtn: string;
  offlineBanner: string;
  offlineModeToggle: string;
  retrySyncBtn: string;
  pendingSyncLabel: string;
  cloudSignInBtn: string;
  cloudSignedInAs: string;
  cloudSignOutBtn: string;
  trackTitle: string;
  trackPlaceholder: string;
  trackSearchBtn: string;
  trackNotFound: string;
  approvedMessagesTitle: string;
  noMessagesYet: string;
  officerQueueTitle: string;
  filterAll: string;
  filterHumanTriage: string;
  statusReceived: string;
  statusRouted: string;
  statusInProgress: string;
  statusResolved: string;
  reassignDeptLabel: string;
  moveInProgressBtn: string;
  draftReplyLabel: string;
  sendReplyBtn: string;
  markResolvedBtn: string;
  approvalModalTitleMsg: string;
  approvalModalTitleResolve: string;
  approvalCheckboxMsg: string;
  approvalCheckboxResolve: string;
  resolutionNoteLabel: string;
  confirmApprovalBtn: string;
  cancelBtn: string;
  auditTitle: string;
  auditSubtitle: string;
  settingsTitle: string;
  settingsActiveStatus: string;
  withdrawConsentBtn: string;
  withdrawConfirmText: string;
  submittedSuccessTitle: string;
  submittedOfflineTitle: string;
  copyTrackingId: string;
  fileAnotherBtn: string;
  trackThisCaseBtn: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: 'Grievance Desk',
    navHome: 'Role Home',
    navTrack: 'Track Case',
    navAudit: 'Audit Log',
    navConsent: 'Consent & Settings',
    consentTitle: 'Data Notice & Informed Consent',
    consentSubtitle:
      'Before entering any grievance details, please review how your civic filing is handled.',
    consentWhatTitle: 'What is collected',
    consentWhatBody:
      'Your grievance summary, ward/zone, preferred language, name, optional phone number, and consent timestamp. All demo records use synthetic civic zones.',
    consentWhyTitle: 'Why it is collected',
    consentWhyBody:
      'To suggest the right public-service department via AI triage, route low-confidence cases to human officers, and track status from Received to Resolved.',
    consentWithdrawTitle: 'How to withdraw consent later',
    consentWithdrawBody:
      'Open "Consent & Settings" from the top navigation bar at any time to withdraw consent, stop new filings, and clear local drafts. Withdrawal is recorded in the audit log.',
    consentWhoTitle: 'Who can see what',
    consentWhoBody:
      'Citizens see their own case status and officer-approved replies. Assisted-mode volunteers see only the filing receipt. Assigned department officers see the grievance text and ward to resolve it. The public audit log records actions and timestamps without exposing phone numbers.',
    readAloudBtn: 'Read Notice Aloud',
    stopAudioBtn: 'Stop Audio',
    voiceInputBtn: 'Speak Grievance',
    listeningBtn: 'Listening... Tap to Stop',
    quickStartersLabel: 'Quick-Tap Common Issues (Optional)',
    largeTextBtn: 'Large Text',
    registryIdLabel: 'Synthetic Civic ID (API Auto-Fill — No Document Upload Needed)',
    registryVerifyBtn: 'Verify via API',
    registryHint: 'Demo IDs: NV-1042, NV-2088, NV-3190',
    copySmsBtn: 'Copy SMS Slip',
    duplicateWarnTitle: 'Similar open case found in this ward',
    consentRequiredNote:
      'Consent is required to submit a grievance. You cannot enter personal or case details without accepting this notice.',
    consentCheckbox:
      'I have read what is collected, why it is used, and how to withdraw consent, and I consent to proceed.',
    consentAcceptBtn: 'Accept & Continue',
    consentDeclineBtn: 'Decline',
    consentDeclinedNotice:
      'Consent was declined. Data entry remains locked until you accept the notice above.',
    roleTitle: 'Choose Your Workspace',
    roleSubtitle:
      'Select how you are using Grievance Desk today. Every action is logged for public accountability.',
    roleCitizenTitle: 'Citizen Self-Service',
    roleCitizenDesc: 'File a public-service grievance in your language and track its progress.',
    roleCitizenCta: 'File or Track Grievance',
    roleAssistedTitle: 'Assisted Filing Mode',
    roleAssistedDesc:
      'For volunteers or kiosk staff filing on a citizen’s behalf with explicit recorded consent.',
    roleAssistedCta: 'Open Assisted Mode',
    roleOfficerTitle: 'Officer Dashboard',
    roleOfficerDesc:
      'Review incoming queues, triage <70% confidence cases, approve replies, and resolve grievances.',
    roleOfficerCta: 'Officer Sign-In',
    officerPinTitle: 'Officer Verification Gate',
    officerPinHint: 'Hackathon demo PIN: 2026',
    officerPinLabel: '4-Digit Officer PIN',
    officerPinError: 'Incorrect PIN. Use 2026 for the hackathon demo.',
    officerNameLabel: 'Officer Name & ID',
    officerUnlockBtn: 'Unlock Dashboard',
    backToRoles: 'Switch Role',
    fileTitle: 'File a Public-Service Grievance',
    assistedFileTitle: 'Assisted Filing (On Citizen’s Behalf)',
    assistedBanner:
      'Assisted Mode active: record your volunteer/officer ID and verify the citizen’s consent before submitting.',
    assistantNameLabel: 'Volunteer / Officer Name',
    assistantIdLabel: 'Volunteer / Officer ID',
    assistedConsentLabel: 'Consent Recording Method',
    assistedConsentCheck:
      'I read the data notice aloud to the citizen and recorded their explicit consent for this filing.',
    consentVerbal: 'Verbal Consent (Read Aloud)',
    consentWritten: 'Signed Paper Consent Slip',
    citizenNameLabel: 'Citizen Name (Synthetic for demo)',
    citizenContactLabel: 'Callback Number (Optional)',
    wardLabel: 'Civic Ward / Zone',
    issueTitleLabel: 'Short Subject',
    issueDescLabel: 'Describe the issue (English, Hindi, Bengali, or Odia)',
    issueDescPlaceholder: 'Example: Streetlight near Ward 1 market has been off for 3 nights...',
    analyzeBtn: 'Analyze & Suggest Department',
    analyzingBtn: 'Classifying with AI...',
    aiReviewTitle: 'AI Routing Suggestion — Please Review',
    aiSuggestedDept: 'Suggested Department',
    aiConfidenceLabel: 'AI Confidence',
    aiReasonLabel: 'One-Line Reason',
    lowConfidenceBanner:
      'AI confidence is below 70%. To prevent misrouting, this grievance will go to the Human Triage Queue so an officer can review and route it.',
    confirmOrChangeLabel: 'Confirm suggested department or choose another before submitting:',
    submitFinalBtn: 'Confirm & Submit Grievance',
    editDraftBtn: 'Edit Details',
    offlineBanner:
      'Network or AI service unavailable. Your grievance is saved locally and will auto-retry when connectivity returns.',
    offlineModeToggle: 'Simulate Offline',
    retrySyncBtn: 'Retry Sync Now',
    pendingSyncLabel: 'Pending Sync — Retry Queued',
    cloudSignInBtn: 'Sign in for Cloud Sync',
    cloudSignedInAs: 'Cloud Sync Active',
    cloudSignOutBtn: 'Sign Out',
    trackTitle: 'Track a Grievance',
    trackPlaceholder: 'Enter Tracking ID (e.g. GRV-2026-1011)',
    trackSearchBtn: 'Look Up',
    trackNotFound: 'No grievance found for that tracking ID.',
    approvedMessagesTitle: 'Officer-Approved Updates',
    noMessagesYet: 'No approved officer replies sent yet.',
    officerQueueTitle: 'Officer Triage & Resolution Queue',
    filterAll: 'All Cases',
    filterHumanTriage: 'Human Triage (<70%)',
    statusReceived: 'Received',
    statusRouted: 'Routed',
    statusInProgress: 'In Progress',
    statusResolved: 'Resolved',
    reassignDeptLabel: 'Assigned Department',
    moveInProgressBtn: 'Mark In Progress',
    draftReplyLabel: 'Draft Official Message to Citizen',
    sendReplyBtn: 'Review & Approve Message',
    markResolvedBtn: 'Approve & Mark Resolved',
    approvalModalTitleMsg: 'Explicit Officer Approval — Send Citizen Message',
    approvalModalTitleResolve: 'Explicit Officer Approval — Mark Case Resolved',
    approvalCheckboxMsg:
      'I confirm this message is accurate and explicitly approve sending it to the citizen.',
    approvalCheckboxResolve:
      'I confirm the issue has been verified and explicitly approve closing this case as Resolved.',
    resolutionNoteLabel: 'Verification & Resolution Summary (Required)',
    confirmApprovalBtn: 'Approve & Record in Audit Log',
    cancelBtn: 'Cancel',
    auditTitle: 'Public Accountability Audit Log',
    auditSubtitle:
      'Every routing suggestion, status change, officer approval, and consent action with actor and timestamp.',
    settingsTitle: 'Consent & Data Settings',
    settingsActiveStatus: 'Active consent recorded on',
    withdrawConsentBtn: 'Withdraw Consent Now',
    withdrawConfirmText:
      'Withdrawing consent locks filing forms immediately, clears unsynced drafts, and records the withdrawal in the audit log.',
    submittedSuccessTitle: 'Grievance Filed Successfully',
    submittedOfflineTitle: 'Saved Offline — Pending Retry',
    copyTrackingId: 'Copy ID',
    fileAnotherBtn: 'File Another',
    trackThisCaseBtn: 'View Case Status',
  },
  hi: {
    brand: 'Grievance Desk',
    navHome: 'भूमिका चुनें',
    navTrack: 'स्थिति देखें',
    navAudit: 'ऑडिट लॉग',
    navConsent: 'सहमति व सेटिंग्स',
    consentTitle: 'डेटा सूचना और सूचित सहमति',
    consentSubtitle:
      'शिकायत दर्ज करने से पहले कृपया पढ़ें कि आपका विवरण कैसे उपयोग किया जाएगा।',
    consentWhatTitle: 'क्या जानकारी एकत्र की जाती है',
    consentWhatBody:
      'आपकी शिकायत का विवरण, वार्ड/क्षेत्र, भाषा, नाम, वैकल्पिक फ़ोन नंबर और सहमति का समय। डेमो में केवल काल्पनिक डेटा उपयोग होता है।',
    consentWhyTitle: 'यह क्यों एकत्र की जाती है',
    consentWhyBody:
      'AI द्वारा सही विभाग का सुझाव देने, कम विश्वास वाले मामलों को मानव अधिकारी को भेजने और समाधान की स्थिति ट्रैक करने के लिए।',
    consentWithdrawTitle: 'सहमति वापस कैसे लें',
    consentWithdrawBody:
      'आप ऊपर दिए गए "सहमति व सेटिंग्स" से कभी भी अपनी सहमति वापस ले सकते हैं। सहमति वापसी ऑडिट लॉग में दर्ज होगी।',
    consentWhoTitle: 'कौन क्या देख सकता है',
    consentWhoBody:
      'नागरिक अपनी शिकायत की स्थिति और अधिकारी द्वारा स्वीकृत संदेश देखते हैं। सहायक स्वयंसेवक केवल रसीद देखते हैं। संबंधित अधिकारी समाधान हेतु विवरण व वार्ड देखते हैं। ऑडिट लॉग में फ़ोन नंबर छिपा रहता है।',
    readAloudBtn: 'सूचना सुनें',
    stopAudioBtn: 'ऑडियो रोकें',
    voiceInputBtn: 'बोलकर लिखें',
    listeningBtn: 'सुन रहे हैं... रोकने हेतु दबाएँ',
    quickStartersLabel: 'सामान्य समस्या चुनें (कम लिखने हेतु)',
    largeTextBtn: 'बड़ा अक्षर',
    registryIdLabel: 'नागरिक आईडी (API सत्यापन — कागज़ अपलोड की ज़रूरत नहीं)',
    registryVerifyBtn: 'API से सत्यापित करें',
    registryHint: 'डेमो आईडी: NV-1042, NV-2088, NV-3190',
    copySmsBtn: 'SMS पर्ची कॉपी करें',
    duplicateWarnTitle: 'इस वार्ड में पहले से समान खुला मामला है',
    consentRequiredNote:
      'शिकायत दर्ज करने के लिए सहमति अनिवार्य है। बिना सहमति के फॉर्म नहीं खुल सकता।',
    consentCheckbox:
      'मैंने पढ़ लिया है कि क्या डेटा लिया जाता है, क्यों लिया जाता है और सहमति कैसे वापस लें। मैं आगे बढ़ने की सहमति देता/देती हूँ।',
    consentAcceptBtn: 'स्वीकार करें और आगे बढ़ें',
    consentDeclineBtn: 'अस्वीकार करें',
    consentDeclinedNotice:
      'सहमति अस्वीकार की गई है। जब तक आप सहमति नहीं देते, डेटा प्रविष्टि बंद रहेगी।',
    roleTitle: 'अपना कार्यक्षेत्र चुनें',
    roleSubtitle: 'आप आज किस भूमिका में Grievance Desk का उपयोग कर रहे हैं?',
    roleCitizenTitle: 'नागरिक स्वयं-सेवा',
    roleCitizenDesc: 'अपनी भाषा में जन-सेवा शिकायत दर्ज करें और ट्रैकिंग आईडी से स्थिति देखें।',
    roleCitizenCta: 'शिकायत दर्ज / ट्रैक करें',
    roleAssistedTitle: 'सहायक मोड (स्वयंसेवक / अधिकारी)',
    roleAssistedDesc:
      'किसी नागरिक की ओर से उनकी स्पष्ट सहमति दर्ज करके शिकायत दाखिल करें।',
    roleAssistedCta: 'सहायक मोड खोलें',
    roleOfficerTitle: 'अधिकारी डैशबोर्ड',
    roleOfficerDesc:
      'शिकायत कतार देखें, <७०% विश्वास वाले मामलों की समीक्षा करें और समाधान स्वीकृत करें।',
    roleOfficerCta: 'अधिकारी लॉगिन',
    officerPinTitle: 'अधिकारी पिन सत्यापन',
    officerPinHint: 'हैकथॉन डेमो पिन: 2026',
    officerPinLabel: '4-अंकीय अधिकारी पिन',
    officerPinError: 'गलत पिन। डेमो के लिए 2026 दर्ज करें।',
    officerNameLabel: 'अधिकारी का नाम और आईडी',
    officerUnlockBtn: 'डैशबोर्ड खोलें',
    backToRoles: 'भूमिका बदलें',
    fileTitle: 'जन-सेवा शिकायत दर्ज करें',
    assistedFileTitle: 'सहायक मोड शिकायत (नागरिक की ओर से)',
    assistedBanner:
      'सहायक मोड सक्रिय है: कृपया अपनी आईडी दर्ज करें और नागरिक की स्पष्ट सहमति सत्यापित करें।',
    assistantNameLabel: 'स्वयंसेवक / अधिकारी का नाम',
    assistantIdLabel: 'स्वयंसेवक / अधिकारी आईडी',
    assistedConsentLabel: 'सहमति दर्ज करने का तरीका',
    assistedConsentCheck:
      'मैंने नागरिक को डेटा सूचना पढ़कर सुनाई और इस शिकायत के लिए उनकी स्पष्ट सहमति प्राप्त की।',
    consentVerbal: 'मौखिक सहमति (पढ़कर सुनाई गई)',
    consentWritten: 'हस्ताक्षरित कागज़ी सहमति पर्ची',
    citizenNameLabel: 'नागरिक का नाम (डेमो हेतु काल्पनिक)',
    citizenContactLabel: 'संपर्क नंबर (वैकल्पिक)',
    wardLabel: 'नागरिक वार्ड / क्षेत्र',
    issueTitleLabel: 'संक्षिप्त विषय',
    issueDescLabel: 'समस्या का विवरण लिखें (अंग्रेज़ी, हिन्दी, बांग्ला या ओड़िया)',
    issueDescPlaceholder: 'उदाहरण: वार्ड 1 के बाजार मोड़ पर तीन दिन से स्ट्रीट लाइट बंद है...',
    analyzeBtn: 'AI से विभाग का सुझाव लें',
    analyzingBtn: 'AI विश्लेषण जारी है...',
    aiReviewTitle: 'AI विभाग सुझाव — कृपया समीक्षा करें',
    aiSuggestedDept: 'सुझाया गया विभाग',
    aiConfidenceLabel: 'AI विश्वास स्तर',
    aiReasonLabel: 'एक-पंक्ति कारण',
    lowConfidenceBanner:
      'AI विश्वास 70% से कम है। गलत विभाग से बचने के लिए यह शिकायत मानव समीक्षा कतार में जाएगी जहाँ एक अधिकारी समीक्षा करेगा।',
    confirmOrChangeLabel: 'जमा करने से पहले विभाग की पुष्टि करें या बदलें:',
    submitFinalBtn: 'पुष्टि करें और शिकायत जमा करें',
    editDraftBtn: 'विवरण सुधारें',
    offlineBanner:
      'नेटवर्क या AI सेवा उपलब्ध नहीं है। आपकी शिकायत स्थानीय रूप से सहेजी गई है और नेटवर्क लौटते ही पुनः प्रयास होगा।',
    offlineModeToggle: 'ऑफ़लाइन परीक्षण',
    retrySyncBtn: 'अभी पुनः सिंक करें',
    pendingSyncLabel: 'सिंक लंबित — पुनः प्रयास कतार में',
    cloudSignInBtn: 'क्लाउड सिंक के लिए साइन इन',
    cloudSignedInAs: 'क्लाउड सिंक सक्रिय',
    cloudSignOutBtn: 'साइन आउट',
    trackTitle: 'शिकायत की स्थिति ट्रैक करें',
    trackPlaceholder: 'ट्रैकिंग आईडी दर्ज करें (जैसे GRV-2026-1011)',
    trackSearchBtn: 'खोजें',
    trackNotFound: 'इस ट्रैकिंग आईडी के लिए कोई शिकायत नहीं मिली।',
    approvedMessagesTitle: 'अधिकारी द्वारा स्वीकृत संदेश',
    noMessagesYet: 'अभी तक कोई अधिकारी संदेश नहीं भेजा गया है।',
    officerQueueTitle: 'अधिकारी समीक्षा एवं समाधान कतार',
    filterAll: 'सभी मामले',
    filterHumanTriage: 'मानव समीक्षा (<७०%)',
    statusReceived: 'प्राप्त (Received)',
    statusRouted: 'अग्रसारित (Routed)',
    statusInProgress: 'प्रगति पर (In Progress)',
    statusResolved: 'समाधानित (Resolved)',
    reassignDeptLabel: 'निर्धारित विभाग',
    moveInProgressBtn: 'प्रगति पर चिह्नित करें',
    draftReplyLabel: 'नागरिक को आधिकारिक संदेश लिखें',
    sendReplyBtn: 'संदेश की समीक्षा व स्वीकृति',
    markResolvedBtn: 'समाधान स्वीकृत करें',
    approvalModalTitleMsg: 'अधिकारी की स्पष्ट स्वीकृति — संदेश भेजें',
    approvalModalTitleResolve: 'अधिकारी की स्पष्ट स्वीकृति — समाधान बंद करें',
    approvalCheckboxMsg:
      'मैं पुष्टि करता/करती हूँ कि यह संदेश सही है और नागरिक को भेजने की स्पष्ट स्वीकृति देता/देती हूँ।',
    approvalCheckboxResolve:
      'मैं पुष्टि करता/करती हूँ कि समाधान सत्यापित हो चुका है और इसे Resolved चिह्नित करने की स्वीकृति देता/देती हूँ।',
    resolutionNoteLabel: 'सत्यापन एवं समाधान टिप्पणी (अनिवार्य)',
    confirmApprovalBtn: 'स्वीकृत करें और ऑडिट लॉग में दर्ज करें',
    cancelBtn: 'रद्द करें',
    auditTitle: 'पारदर्शी ऑडिट लॉग',
    auditSubtitle: 'हर स्थिति परिवर्तन, AI सुझाव, अधिकारी स्वीकृति और सहमति का समय-सहित रिकॉर्ड।',
    settingsTitle: 'सहमति एवं डेटा सेटिंग्स',
    settingsActiveStatus: 'सक्रिय सहमति दर्ज समय:',
    withdrawConsentBtn: 'अभी सहमति वापस लें',
    withdrawConfirmText:
      'सहमति वापस लेने से शिकायत फॉर्म बंद हो जाएगा, अधूरे ड्राफ्ट हट जाएंगे और ऑडिट लॉग में रिकॉर्ड होगा।',
    submittedSuccessTitle: 'शिकायत सफलतापूर्वक दर्ज हुई',
    submittedOfflineTitle: 'ऑफ़लाइन सहेजा गया — सिंक लंबित',
    copyTrackingId: 'आईडी कॉपी करें',
    fileAnotherBtn: 'नई शिकायत दर्ज करें',
    trackThisCaseBtn: 'स्थिति देखें',
  },
  bn: {
    brand: 'Grievance Desk',
    navHome: 'ভূমিকা বাছুন',
    navTrack: 'অবস্থা দেখুন',
    navAudit: 'অডিট লগ',
    navConsent: 'সম্মতি ও সেটিংস',
    consentTitle: 'তথ্য বিজ্ঞপ্তি ও সচেতন সম্মতি',
    consentSubtitle:
      'কোনো অভিযোগ লেখার আগে অনুগ্রহ করে জানুন আপনার তথ্য কীভাবে ব্যবহৃত হবে।',
    consentWhatTitle: 'কী তথ্য সংগ্রহ করা হয়',
    consentWhatBody:
      'আপনার অভিযোগের বিবরণ, ওয়ার্ড/এলাকা, ভাষা, নাম, ঐচ্ছিক ফোন নম্বর এবং সম্মতির সময়। ডেমোতে শুধুমাত্র কাল্পনিক তথ্য ব্যবহৃত হয়।',
    consentWhyTitle: 'কেন সংগ্রহ করা হয়',
    consentWhyBody:
      'AI-এর মাধ্যমে সঠিক বিভাগ প্রস্তাব করা, কম আত্মবিশ্বাসের মামলা মানব কর্মকর্তার কাছে পাঠানো এবং সমাধানের অগ্রগতি ট্র্যাক করার জন্য।',
    consentWithdrawTitle: 'পরে সম্মতি প্রত্যাহার করবেন কীভাবে',
    consentWithdrawBody:
      'উপরের "সম্মতি ও সেটিংস" থেকে যেকোনো সময় সম্মতি প্রত্যাহার করা যাবে। প্রত্যাহারের তথ্য অডিট লগে নথিভুক্ত থাকবে।',
    consentWhoTitle: 'কে কী দেখতে পারবেন',
    consentWhoBody:
      'নাগরিক নিজের মামলার অবস্থা ও কর্মকর্তা অনুমোদিত বার্তা দেখেন। সহায়ক স্বেচ্ছাসেবক শুধু রসিদ দেখেন। সংশ্লিষ্ট কর্মকর্তা সমাধানের জন্য বিবরণ ও ওয়ার্ড দেখেন। অডিট লগে ফোন নম্বর দেখানো হয় না।',
    readAloudBtn: 'বিজ্ঞপ্তি শুনুন',
    stopAudioBtn: 'অডিও বন্ধ করুন',
    voiceInputBtn: 'বলে লিখুন',
    listeningBtn: 'শুনছি... থামাতে চাপুন',
    quickStartersLabel: 'সাধারণ সমস্যা বাছুন (দ্রুত পূরণের জন্য)',
    largeTextBtn: 'বড় লেখা',
    registryIdLabel: 'নাগরিক আইডি (API যাচাই — কাগজ আপলোড লাগবে না)',
    registryVerifyBtn: 'API যাচাই করুন',
    registryHint: 'ডেমো আইডি: NV-1042, NV-2088, NV-3190',
    copySmsBtn: 'SMS স্লিপ কপি',
    duplicateWarnTitle: 'এই ওয়ার্ডে একই ধরনের খোলা মামলা রয়েছে',
    consentRequiredNote:
      'অভিযোগ জমা দিতে সম্মতি বাধ্যতামূলক। সম্মতি ছাড়া তথ্য প্রবেশ করা যাবে না।',
    consentCheckbox:
      'কী তথ্য নেওয়া হচ্ছে, কেন নেওয়া হচ্ছে এবং কীভাবে সম্মতি প্রত্যাহার করা যাবে তা আমি পড়েছি এবং এগিয়ে যেতে সম্মত।',
    consentAcceptBtn: 'সম্মত হোন ও এগিয়ে যান',
    consentDeclineBtn: 'প্রত্যাখ্যান করুন',
    consentDeclinedNotice:
      'সম্মতি প্রত্যাখ্যান করা হয়েছে। উপরের বিজ্ঞপ্তি গ্রহণ না করা পর্যন্ত ফর্ম বন্ধ থাকবে।',
    roleTitle: 'আপনার কর্মক্ষেত্র নির্বাচন করুন',
    roleSubtitle: 'আজ আপনি কোন ভূমিকায় Grievance Desk ব্যবহার করছেন?',
    roleCitizenTitle: 'নাগরিক স্ব-সেবা',
    roleCitizenDesc: 'নিজের ভাষায় জনসেবার অভিযোগ জানান এবং ট্র্যাকিং আইডি দিয়ে অবস্থা দেখুন।',
    roleCitizenCta: 'অভিযোগ জমা / ট্র্যাক করুন',
    roleAssistedTitle: 'সহায়ক মোড (স্বেচ্ছাসেবক / কর্মকর্তা)',
    roleAssistedDesc:
      'নাগরিকের পক্ষে তাঁদের স্পষ্ট সম্মতি নথিভুক্ত করে অভিযোগ দাখিল করুন।',
    roleAssistedCta: 'সহায়ক মোড খুলুন',
    roleOfficerTitle: 'কর্মকর্তা ড্যাশবোর্ড',
    roleOfficerDesc:
      'অভিযোগের তালিকা দেখুন, <৭০% মামলা যাচাই করুন এবং স্পষ্ট অনুমোদনের মাধ্যমে সমাধান করুন।',
    roleOfficerCta: 'কর্মকর্তা প্রবেশ',
    officerPinTitle: 'কর্মকর্তা পিন যাচাই',
    officerPinHint: 'হ্যাকাথন ডেমো পিন: 2026',
    officerPinLabel: '৪-সংখ্যার কর্মকর্তা পিন',
    officerPinError: 'ভুল পিন। ডেমোর জন্য 2026 লিখুন।',
    officerNameLabel: 'কর্মকর্তার নাম ও আইডি',
    officerUnlockBtn: 'ড্যাশবোর্ড খুলুন',
    backToRoles: 'ভূমিকা পরিবর্তন',
    fileTitle: 'জনসেবা অভিযোগ দাখিল করুন',
    assistedFileTitle: 'সহায়ক মোড অভিযোগ (নাগরিকের পক্ষে)',
    assistedBanner:
      'সহায়ক মোড চালু আছে: জমা দেওয়ার আগে আপনার আইডি লিখুন এবং নাগরিকের সম্মতি নথিভুক্ত করুন।',
    assistantNameLabel: 'স্বেচ্ছাসেবক / কর্মকর্তার নাম',
    assistantIdLabel: 'স্বেচ্ছাসেবক / কর্মকর্তা আইডি',
    assistedConsentLabel: 'সম্মতি নথিভুক্ত করার পদ্ধতি',
    assistedConsentCheck:
      'আমি নাগরিককে তথ্য বিজ্ঞপ্তি পড়ে শুনিয়েছি এবং এই অভিযোগের জন্য তাঁদের স্পষ্ট সম্মতি নিয়েছি।',
    consentVerbal: 'মৌখিক সম্মতি (পড়ে শোনানো)',
    consentWritten: 'স্বাক্ষরিত লিখিত সম্মতি পত্র',
    citizenNameLabel: 'নাগরিকের নাম (ডেমোর জন্য কাল্পনিক)',
    citizenContactLabel: 'ফোন নম্বর (ঐচ্ছিক)',
    wardLabel: 'ওয়ার্ড / এলাকা',
    issueTitleLabel: 'সংক্ষিপ্ত বিষয়',
    issueDescLabel: 'সমস্যার বিবরণ লিখুন (ইংরেজি, হিন্দি, বাংলা বা ওড়িয়া)',
    issueDescPlaceholder: 'উদাহরণ: ওয়ার্ড ২-এ রাস্তার পাশে নর্দমার জল জমে আছে...',
    analyzeBtn: 'AI বিভাগ প্রস্তাব দেখুন',
    analyzingBtn: 'AI বিশ্লেষণ চলছে...',
    aiReviewTitle: 'AI বিভাগ প্রস্তাব — অনুগ্রহ করে যাচাই করুন',
    aiSuggestedDept: 'প্রস্তাবিত বিভাগ',
    aiConfidenceLabel: 'AI আত্মবিশ্বাস',
    aiReasonLabel: 'এক-লাইনের কারণ',
    lowConfidenceBanner:
      'AI আত্মবিশ্বাস ৭০%-এর কম। ভুল বিভাগে যাওয়া এড়াতে এটি মানব পর্যালোচনা সারিতে পাঠানো হবে যাতে একজন কর্মকর্তা যাচাই করতে পারেন।',
    confirmOrChangeLabel: 'জমা দেওয়ার আগে প্রস্তাবিত বিভাগ নিশ্চিত করুন বা পরিবর্তন করুন:',
    submitFinalBtn: 'নিশ্চিত করুন ও জমা দিন',
    editDraftBtn: 'বিবরণ সম্পাদনা',
    offlineBanner:
      'নেটওয়ার্ক বা AI পরিষেবা অনুপলব্ধ। আপনার অভিযোগ স্থানীয়ভাবে সংরক্ষিত হয়েছে এবং সংযোগ ফিরলে স্বয়ংক্রিয়ভাবে পুনরায় চেষ্টা হবে।',
    offlineModeToggle: 'অফলাইন পরীক্ষা',
    retrySyncBtn: 'এখনই পুনরায় সিঙ্ক করুন',
    pendingSyncLabel: 'সিঙ্ক বাকি — পুনরায় চেষ্টার সারিতে',
    cloudSignInBtn: 'ক্লাউড সিঙ্কের জন্য সাইন ইন',
    cloudSignedInAs: 'ক্লাউড সিঙ্ক সক্রিয়',
    cloudSignOutBtn: 'সাইন আউট',
    trackTitle: 'অভিযোগের অবস্থা খুঁজুন',
    trackPlaceholder: 'ট্র্যাকিং আইডি লিখুন (যেমন GRV-2026-1013)',
    trackSearchBtn: 'খুঁজুন',
    trackNotFound: 'এই ট্র্যাকিং আইডির কোনো অভিযোগ পাওয়া যায়নি।',
    approvedMessagesTitle: 'কর্মকর্তা অনুমোদিত বার্তা',
    noMessagesYet: 'এখনও কোনো অনুমোদিত বার্তা পাঠানো হয়নি।',
    officerQueueTitle: 'কর্মকর্তা পর্যালোচনা ও সমাধান সারি',
    filterAll: 'সকল মামলা',
    filterHumanTriage: 'মানব পর্যালোচনা (<৭০%)',
    statusReceived: 'গৃহীত (Received)',
    statusRouted: 'প্রেরিত (Routed)',
    statusInProgress: 'চলমান (In Progress)',
    statusResolved: 'সমাধানকৃত (Resolved)',
    reassignDeptLabel: 'নির্ধারিত বিভাগ',
    moveInProgressBtn: 'চলমান হিসেবে চিহ্নিত করুন',
    draftReplyLabel: 'নাগরিকের জন্য আনুষ্ঠানিক বার্তা লিখুন',
    sendReplyBtn: 'বার্তা যাচাই ও অনুমোদন',
    markResolvedBtn: 'সমাধান অনুমোদন করুন',
    approvalModalTitleMsg: 'কর্মকর্তার স্পষ্ট অনুমোদন — বার্তা পাঠান',
    approvalModalTitleResolve: 'কর্মকর্তার স্পষ্ট অনুমোদন — মামলা সমাধান',
    approvalCheckboxMsg:
      'আমি নিশ্চিত করছি যে এই বার্তাটি সঠিক এবং নাগরিককে পাঠানোর স্পষ্ট অনুমোদন দিচ্ছি।',
    approvalCheckboxResolve:
      'আমি নিশ্চিত করছি যে সমস্যাটির সমাধান যাচাই হয়েছে এবং এটি Resolved হিসেবে বন্ধ করার অনুমোদন দিচ্ছি।',
    resolutionNoteLabel: 'যাচাই ও সমাধানের নোট (আবশ্যিক)',
    confirmApprovalBtn: 'অনুমোদন করুন ও অডিট লগে লিখুন',
    cancelBtn: 'বাতিল',
    auditTitle: 'স্বচ্ছ জবাবদিহিতা অডিট লগ',
    auditSubtitle:
      'প্রতিটি অবস্থা পরিবর্তন, AI প্রস্তাব, কর্মকর্তা অনুমোদন ও সম্মতির সময়সহ বিবরণ।',
    settingsTitle: 'সম্মতি ও তথ্য সেটিংস',
    settingsActiveStatus: 'সক্রিয় সম্মতি নথিভুক্ত হয়েছে:',
    withdrawConsentBtn: 'এখনই সম্মতি প্রত্যাহার করুন',
    withdrawConfirmText:
      'সম্মতি প্রত্যাহার করলে অভিযোগ ফর্ম বন্ধ হবে, অসংরক্ষিত খসড়া মুছে যাবে এবং অডিট লগে নথিভুক্ত থাকবে।',
    submittedSuccessTitle: 'অভিযোগ সফলভাবে জমা হয়েছে',
    submittedOfflineTitle: 'অফলাইনে সংরক্ষিত — সিঙ্ক বাকি',
    copyTrackingId: 'আইডি কপি',
    fileAnotherBtn: 'নতুন অভিযোগ করুন',
    trackThisCaseBtn: 'অবস্থা দেখুন',
  },
  or: {
    brand: 'Grievance Desk',
    navHome: 'ଭୂମିକା ବାଛନ୍ତୁ',
    navTrack: 'ସ୍ଥିତି ଦେଖନ୍ତୁ',
    navAudit: 'ଅଡିଟ୍ ଲଗ୍',
    navConsent: 'ସମ୍ମତି ଓ ସେଟିଂସ୍',
    consentTitle: 'ତଥ୍ୟ ସୂଚନା ଓ ସୂଚିତ ସମ୍ମତି',
    consentSubtitle:
      'ଅଭିଯୋଗ ଦାଖଲ କରିବା ପୂର୍ବରୁ ଆପଣଙ୍କ ତଥ୍ୟ କିପରି ବ୍ୟବହୃତ ହେବ ଦୟାକରି ପଢ଼ନ୍ତୁ।',
    consentWhatTitle: 'କଣ ତଥ୍ୟ ସଂଗ୍ରହ କରାଯାଏ',
    consentWhatBody:
      'ଆପଣଙ୍କ ଅଭିଯୋଗ ବିବରଣୀ, ୱାର୍ଡ/ଅଞ୍ଚଳ, ଭାଷା, ନାମ, ଇଚ୍ଛାଧୀନ ଫୋନ୍ ନମ୍ବର ଏବଂ ସମ୍ମତି ସମୟ। ଡେମୋରେ କେବଳ କାଳ୍ପନିକ ତଥ୍ୟ ବ୍ୟବହୃତ ହୁଏ।',
    consentWhyTitle: 'ଏହା କାହିଁକି ସଂଗ୍ରହ କରାଯାଏ',
    consentWhyBody:
      'AI ଦ୍ୱାରା ସଠିକ୍ ବିଭାଗ ପରାମର୍ଶ ଦେବା, କମ୍ ବିଶ୍ୱାସ ଥିବା ଅଭିଯୋଗ ମାନବ ଅଧିକାରୀଙ୍କୁ ପଠାଇବା ଏବଂ ସମାଧାନ ସ୍ଥିତି ଟ୍ରାକ୍ କରିବା ପାଇଁ।',
    consentWithdrawTitle: 'ପରେ ସମ୍ମତି ପ୍ରତ୍ୟାହାର କରିବେ କିପରି',
    consentWithdrawBody:
      'ଉପରେ ଥିବା "ସମ୍ମତି ଓ ସେଟିଂସ୍" ରୁ ଯେକୌଣସି ସମୟରେ ସମ୍ମତି ପ୍ରତ୍ୟାହାର କରିପାରିବେ। ଏହା ଅଡିଟ୍ ଲଗରେ ଲିପିବଦ୍ଧ ହେବ।',
    consentWhoTitle: 'କିଏ କଣ ଦେଖିପାରିବେ',
    consentWhoBody:
      'ନାଗରିକ ନିଜ ଅଭିଯୋଗର ସ୍ଥିତି ଓ ଅଧିକାରୀ ଅନୁମୋଦିତ ସନ୍ଦେଶ ଦେଖନ୍ତି। ସହାୟକ ସ୍ୱେଚ୍ଛାସେବୀ କେବଳ ରସିଦ ଦେଖନ୍ତି। ସମ୍ପୃକ୍ତ ଅଧିକାରୀ ସମାଧାନ ପାଇଁ ବିବରଣୀ ଓ ୱାର୍ଡ ଦେଖନ୍ତି। ଅଡିଟ୍ ଲଗରେ ଫୋନ୍ ନମ୍ବର ଦେଖାଯାଏ ନାହିଁ।',
    readAloudBtn: 'ସୂଚନା ଶୁଣନ୍ତୁ',
    stopAudioBtn: 'ଅଡିଓ ବନ୍ଦ କରନ୍ତୁ',
    voiceInputBtn: 'କହି ଲେଖନ୍ତୁ',
    listeningBtn: 'ଶୁଣୁଛି... ବନ୍ଦ କରିବାକୁ ଦବାନ୍ତୁ',
    quickStartersLabel: 'ସାଧାରଣ ସମସ୍ୟା ବାଛନ୍ତୁ (ଶୀଘ୍ର ପୂରଣ ପାଇଁ)',
    largeTextBtn: 'ବଡ଼ ଅକ୍ଷର',
    registryIdLabel: 'ନାଗରିକ ଆଇଡି (API ଯାଞ୍ଚ — କାଗଜ ଅପଲୋଡ୍ ଦରକାର ନାହିଁ)',
    registryVerifyBtn: 'API ଯାଞ୍ଚ କରନ୍ତୁ',
    registryHint: 'ଡେମୋ ଆଇଡି: NV-1042, NV-2088, NV-3190',
    copySmsBtn: 'SMS ସ୍ଲିପ୍ କପି',
    duplicateWarnTitle: 'ଏହି ୱାର୍ଡରେ ପୂର୍ବରୁ ସମାନ ଖୋଲା ମାମଲା ଅଛି',
    consentRequiredNote:
      'ଅଭିଯୋଗ ଦାଖଲ ପାଇଁ ସମ୍ମତି ବାଧ୍ୟତାମୂଳକ। ସମ୍ମତି ବିନା ତଥ୍ୟ ପ୍ରବେଶ କରାଯାଇ ପାରିବ ନାହିଁ।',
    consentCheckbox:
      'କଣ ତଥ୍ୟ ନିଆଯାଏ, କାହିଁକି ନିଆଯାଏ ଓ ସମ୍ମତି କିପରି ପ୍ରତ୍ୟାହାର କରାଯାଏ ମୁଁ ପଢ଼ିଛି ଏବଂ ଆଗକୁ ବଢ଼ିବାକୁ ସମ୍ମତ।',
    consentAcceptBtn: 'ସ୍ୱୀକାର କରନ୍ତୁ ଓ ଆଗକୁ ବଢ଼ନ୍ତୁ',
    consentDeclineBtn: 'ପ୍ରତ୍ୟାଖ୍ୟାନ କରନ୍ତୁ',
    consentDeclinedNotice:
      'ସମ୍ମତି ପ୍ରତ୍ୟାଖ୍ୟାନ କରାଯାଇଛି। ଉପର ସୂଚନା ସ୍ୱୀକାର ନ କରିବା ପର୍ଯ୍ୟନ୍ତ ଫର୍ମ ବନ୍ଦ ରହିବ।',
    roleTitle: 'ଆପଣଙ୍କ କାର୍ଯ୍ୟକ୍ଷେତ୍ର ବାଛନ୍ତୁ',
    roleSubtitle: 'ଆଜି ଆପଣ କେଉଁ ଭୂମିକାରେ Grievance Desk ବ୍ୟବହାର କରୁଛନ୍ତି?',
    roleCitizenTitle: 'ନାଗରିକ ସ୍ୱ-ସେବା',
    roleCitizenDesc: 'ନିଜ ଭାଷାରେ ଜନସେବା ଅଭିଯୋଗ ଦାଖଲ କରନ୍ତୁ ଓ ଟ୍ରାକିଂ ଆଇଡିରେ ସ୍ଥିତି ଦେଖନ୍ତୁ।',
    roleCitizenCta: 'ଅଭିଯୋଗ ଦାଖଲ / ଟ୍ରାକ୍ କରନ୍ତୁ',
    roleAssistedTitle: 'ସହାୟକ ମୋଡ୍ (ସ୍ୱେଚ୍ଛାସେବୀ / ଅଧିକାରୀ)',
    roleAssistedDesc:
      'ନାଗରିକଙ୍କ ପକ୍ଷରୁ ତାଙ୍କର ସ୍ପଷ୍ଟ ସମ୍ମତି ରେକର୍ଡ କରି ଅଭିଯୋଗ ଦାଖଲ କରନ୍ତୁ।',
    roleAssistedCta: 'ସହାୟକ ମୋଡ୍ ଖୋଲନ୍ତୁ',
    roleOfficerTitle: 'ଅଧିକାରୀ ଡ୍ୟାସବୋର୍ଡ',
    roleOfficerDesc:
      'ଅଭିଯୋଗ ଧାଡ଼ି ଦେଖନ୍ତୁ, <୭୦% ମାମଲା ସମୀକ୍ଷା କରନ୍ତୁ ଓ ସ୍ପଷ୍ଟ ଅନୁମୋଦନ ସହ ସମାଧାନ କରନ୍ତୁ।',
    roleOfficerCta: 'ଅଧିକାରୀ ପ୍ରବେଶ',
    officerPinTitle: 'ଅଧିକାରୀ ପିନ୍ ଯାଞ୍ଚ',
    officerPinHint: 'ହ୍ୟାକାଥନ୍ ଡେମୋ ପିନ୍: 2026',
    officerPinLabel: '୪-ଅଙ୍କ ବିଶିଷ୍ଟ ଅଧିକାରୀ ପିନ୍',
    officerPinError: 'ଭୁଲ୍ ପିନ୍। ଡେମୋ ପାଇଁ 2026 ଦିଅନ୍ତୁ।',
    officerNameLabel: 'ଅଧିକାରୀଙ୍କ ନାମ ଓ ଆଇଡି',
    officerUnlockBtn: 'ଡ୍ୟାସବୋର୍ଡ ଖୋଲନ୍ତୁ',
    backToRoles: 'ଭୂମିକା ବଦଳାନ୍ତୁ',
    fileTitle: 'ଜନସେବା ଅଭିଯୋଗ ଦାଖଲ କରନ୍ତୁ',
    assistedFileTitle: 'ସହାୟକ ମୋଡ୍ ଅଭିଯୋଗ (ନାଗରିକଙ୍କ ପକ୍ଷରୁ)',
    assistedBanner:
      'ସହାୟକ ମୋଡ୍ ଚାଲୁ ଅଛି: ଦାଖଲ ପୂର୍ବରୁ ଆପଣଙ୍କ ଆଇଡି ଦିଅନ୍ତୁ ଏବଂ ନାଗରିକଙ୍କ ସମ୍ମତି ଯାଞ୍ଚ କରନ୍ତୁ।',
    assistantNameLabel: 'ସ୍ୱେଚ୍ଛାସେବୀ / ଅଧିକାରୀଙ୍କ ନାମ',
    assistantIdLabel: 'ସ୍ୱେଚ୍ଛାସେବୀ / ଅଧିକାରୀ ଆଇଡି',
    assistedConsentLabel: 'ସମ୍ମତି ରେକର୍ଡ କରିବାର ପଦ୍ଧତି',
    assistedConsentCheck:
      'ମୁଁ ନାଗରିକଙ୍କୁ ତଥ୍ୟ ସୂଚନା ପଢ଼ି ଶୁଣାଇଛି ଏବଂ ଏହି ଅଭିଯୋଗ ପାଇଁ ତାଙ୍କର ସ୍ପଷ୍ଟ ସମ୍ମତି ନେଇଛି।',
    consentVerbal: 'ମୌଖିକ ସମ୍ମତି (ପଢ଼ି ଶୁଣାଯାଇଥିବା)',
    consentWritten: 'ସ୍ୱାକ୍ଷରିତ ଲିଖିତ ସମ୍ମତି ପତ୍ର',
    citizenNameLabel: 'ନାଗରିକଙ୍କ ନାମ (ଡେମୋ ପାଇଁ କାଳ୍ପନିକ)',
    citizenContactLabel: 'ଫୋନ୍ ନମ୍ବର (ଇଚ୍ଛାଧୀନ)',
    wardLabel: 'ୱାର୍ଡ / ଅଞ୍ଚଳ',
    issueTitleLabel: 'ସଂକ୍ଷିପ୍ତ ବିଷୟ',
    issueDescLabel: 'ସମସ୍ୟାର ବିବରଣୀ ଲେଖନ୍ତୁ (ଇଂରାଜୀ, ହିନ୍ଦୀ, ବଙ୍ଗଳା କିମ୍ବା ଓଡ଼ିଆ)',
    issueDescPlaceholder: 'ଉଦାହରଣ: ୱାର୍ଡ ୬ ଷ୍ଟେସନ ରୋଡରେ ଆବର୍ଜନା କୁଣ୍ଡ ଭର୍ତ୍ତି ହୋଇଛି...',
    analyzeBtn: 'AI ବିଭାଗ ପରାମର୍ଶ ନିଅନ୍ତୁ',
    analyzingBtn: 'AI ବିଶ୍ଳେଷଣ ଚାଲିଛି...',
    aiReviewTitle: 'AI ବିଭାଗ ପରାମର୍ଶ — ଦୟାକରି ଯାଞ୍ଚ କରନ୍ତୁ',
    aiSuggestedDept: 'ପରାମର୍ଶିତ ବିଭାଗ',
    aiConfidenceLabel: 'AI ବିଶ୍ୱାସ ସ୍ତର',
    aiReasonLabel: 'ଏକ-ଧାଡ଼ି କାରଣ',
    lowConfidenceBanner:
      'AI ବିଶ୍ୱାସ ୭୦% ରୁ କମ୍। ଭୁଲ୍ ବିଭାଗ ଏଡ଼ାଇବାକୁ ଏହା ମାନବ ସମୀକ୍ଷା ଧାଡ଼ିକୁ ଯିବ ଯେଉଁଠି ଜଣେ ଅଧିକାରୀ ସମୀକ୍ଷା କରିବେ।',
    confirmOrChangeLabel: 'ଦାଖଲ ପୂର୍ବରୁ ପରାମର୍ଶିତ ବିଭାଗ ନିଶ୍ଚିତ କରନ୍ତୁ କିମ୍ବା ବଦଳାନ୍ତୁ:',
    submitFinalBtn: 'ନିଶ୍ଚିତ କରନ୍ତୁ ଓ ଦାଖଲ କରନ୍ତୁ',
    editDraftBtn: 'ବିବରଣୀ ସଂଶୋଧନ',
    offlineBanner:
      'ନେଟୱାର୍କ କିମ୍ବା AI ସେବା ଉପଲବ୍ଧ ନାହିଁ। ଆପଣଙ୍କ ଅଭିଯୋଗ ସ୍ଥାନୀୟ ଭାବେ ସୁରକ୍ଷିତ ରହିଛି ଏବଂ ସଂଯୋଗ ଫେରିଲେ ଆପେ ଚେଷ୍ଟା ହେବ।',
    offlineModeToggle: 'ଅଫଲାଇନ୍ ପରୀକ୍ଷା',
    retrySyncBtn: 'ଏବେ ପୁନଃ ସିଙ୍କ୍ କରନ୍ତୁ',
    pendingSyncLabel: 'ସିଙ୍କ୍ ବାକି — ପୁନଃ ଚେଷ୍ଟା ଧାଡ଼ିରେ',
    cloudSignInBtn: 'କ୍ଲାଉଡ୍ ସିଙ୍କ୍ ପାଇଁ ସାଇନ୍ ଇନ୍',
    cloudSignedInAs: 'କ୍ଲାଉଡ୍ ସିଙ୍କ୍ ସକ୍ରିୟ',
    cloudSignOutBtn: 'ସାଇନ୍ ଆଉଟ୍',
    trackTitle: 'ଅଭିଯୋଗ ସ୍ଥିତି ଟ୍ରାକ୍ କରନ୍ତୁ',
    trackPlaceholder: 'ଟ୍ରାକିଂ ଆଇଡି ଦିଅନ୍ତୁ (ଯଥା GRV-2026-1014)',
    trackSearchBtn: 'ଖୋଜନ୍ତୁ',
    trackNotFound: 'ଏହି ଟ୍ରାକିଂ ଆଇଡି ପାଇଁ କୌଣସି ଅଭିଯୋଗ ମିଳିଲା ନାହିଁ।',
    approvedMessagesTitle: 'ଅଧିକାରୀ ଅନୁମୋଦିତ ସନ୍ଦେଶ',
    noMessagesYet: 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଅନୁମୋଦିତ ସନ୍ଦେଶ ପଠାଯାଇ ନାହିଁ।',
    officerQueueTitle: 'ଅଧିକାରୀ ସମୀକ୍ଷା ଓ ସମାଧାନ ଧାଡ଼ି',
    filterAll: 'ସମସ୍ତ ମାମଲା',
    filterHumanTriage: 'ମାନବ ସମୀକ୍ଷା (<୭୦%)',
    statusReceived: 'ଗୃହୀତ (Received)',
    statusRouted: 'ପ୍ରେରିତ (Routed)',
    statusInProgress: 'ଚାଲୁ (In Progress)',
    statusResolved: 'ସମାଧାନିତ (Resolved)',
    reassignDeptLabel: 'ନିର୍ଦ୍ଧାରିତ ବିଭାଗ',
    moveInProgressBtn: 'ଚାଲୁ ଭାବେ ଚିହ୍ନିତ କରନ୍ତୁ',
    draftReplyLabel: 'ନାଗରିକଙ୍କ ପାଇଁ ସରକାରୀ ସନ୍ଦେଶ ଲେଖନ୍ତୁ',
    sendReplyBtn: 'ସନ୍ଦେଶ ଯାଞ୍ଚ ଓ ଅନୁମୋଦନ',
    markResolvedBtn: 'ସମାଧାନ ଅନୁମୋଦନ କରନ୍ତୁ',
    approvalModalTitleMsg: 'ଅଧିକାରୀଙ୍କ ସ୍ପଷ୍ଟ ଅନୁମୋଦନ — ସନ୍ଦେଶ ପଠାନ୍ତୁ',
    approvalModalTitleResolve: 'ଅଧିକାରୀଙ୍କ ସ୍ପଷ୍ଟ ଅନୁମୋଦନ — ସମାଧାନ ବନ୍ଦ କରନ୍ତୁ',
    approvalCheckboxMsg:
      'ମୁଁ ନିଶ୍ଚିତ କରୁଛି ଯେ ଏହି ସନ୍ଦେଶ ସଠିକ୍ ଏବଂ ନାଗରିକଙ୍କୁ ପଠାଇବାକୁ ସ୍ପଷ୍ଟ ଅନୁମୋଦନ ଦେଉଛି।',
    approvalCheckboxResolve:
      'ମୁଁ ନିଶ୍ଚିତ କରୁଛି ଯେ ସମାଧାନ ଯାଞ୍ଚ ହୋଇଛି ଏବଂ ଏହାକୁ Resolved ଚିହ୍ନିତ କରିବାକୁ ଅନୁମୋଦନ ଦେଉଛି।',
    resolutionNoteLabel: 'ଯାଞ୍ଚ ଓ ସମାଧାନ ଟିପ୍ପଣୀ (ବାଧ୍ୟତାମୂଳକ)',
    confirmApprovalBtn: 'ଅନୁମୋଦନ କରନ୍ତୁ ଓ ଅଡିଟ୍ ଲଗରେ ଲେଖନ୍ତୁ',
    cancelBtn: 'ବାତିଲ୍',
    auditTitle: 'ସ୍ୱଚ୍ଛ ଉତ୍ତରଦାୟିତ୍ୱ ଅଡିଟ୍ ଲଗ୍',
    auditSubtitle:
      'ପ୍ରତ୍ୟେକ ସ୍ଥିତି ପରିବର୍ତ୍ତନ, AI ପରାମର୍ଶ, ଅଧିକାରୀ ଅନୁମୋଦନ ଓ ସମ୍ମତିର ସମୟ ସହ ବିବରଣୀ।',
    settingsTitle: 'ସମ୍ମତି ଓ ତଥ୍ୟ ସେଟିଂସ୍',
    settingsActiveStatus: 'ସକ୍ରିୟ ସମ୍ମତି ରେକର୍ଡ ସମୟ:',
    withdrawConsentBtn: 'ଏବେ ସମ୍ମତି ପ୍ରତ୍ୟାହାର କରନ୍ତୁ',
    withdrawConfirmText:
      'ସମ୍ମତି ପ୍ରତ୍ୟାହାର କଲେ ଅଭିଯୋଗ ଫର୍ମ ବନ୍ଦ ହେବ, ଅସୁରକ୍ଷିତ ଡ୍ରାଫ୍ଟ ହଟିବ ଓ ଅଡିଟ୍ ଲଗରେ ରେକର୍ଡ ହେବ।',
    submittedSuccessTitle: 'ଅଭିଯୋଗ ସଫଳତାର ସହ ଦାଖଲ ହେଲା',
    submittedOfflineTitle: 'ଅଫଲାଇନରେ ସୁରକ୍ଷିତ — ସିଙ୍କ୍ ବାକି',
    copyTrackingId: 'ଆଇଡି କପି',
    fileAnotherBtn: 'ନୂଆ ଅଭିଯୋଗ କରନ୍ତୁ',
    trackThisCaseBtn: 'ସ୍ଥିତି ଦେଖନ୍ତୁ',
  },
};
