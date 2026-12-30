// Copied from the backend's packages/shared-types (tradefuel monorepo) so this app builds on its own.
// Don't edit here: run `pnpm types:sync` in this folder after changing the backend's types.

// Plain types shared by the services and, later, the Next.js dashboard and
// mobile app. Keep this package free of runtime dependencies.

export const USER_ROLES = ["ADMIN", "STAFF", "CLIENT"] as const;
/** ADMIN/STAFF = Trade Fuel team; CLIENT = a contractor using the dashboard/app. */
export type UserRole = (typeof USER_ROLES)[number];

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: UserRole;
  emailVerified: boolean;
  isActive: boolean;
  /** False for Google-only accounts until they set a password. */
  hasPassword: boolean;
  googleLinked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthTokens {
  /** Short-lived JWT, sent as `Authorization: Bearer <token>`. */
  accessToken: string;
  /** Seconds until the access token expires. */
  accessTokenExpiresIn: number;
  /** Opaque, single-use; exchange at POST /auth/refresh for a new pair. */
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}

/** Claims inside the access token. */
export interface AccessTokenPayload {
  typ: "access";
  sub: string;
  email: string;
  role: UserRole;
}

/** What JwtAuthGuard attaches to `request.user`. */
export interface RequestUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// What crm-service returns and accepts: one contractor business and its job flow.

export const JOB_STAGES = ["Request", "Qualifying", "Quoted", "Approved", "In progress", "Done", "Lost"] as const;
export type JobStage = (typeof JOB_STAGES)[number];
export const LEAD_STATUSES = ["New", "Contacted", "Qualified", "Booked", "Won", "Lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const SOURCES = ["Google Ads", "Meta Ads", "Google LSA", "Organic", "Landing page", "Referral"] as const;
export type Source = (typeof SOURCES)[number];
export const PHOTO_TAGS = ["Before", "Progress", "After"] as const;
export type PhotoTag = (typeof PHOTO_TAGS)[number];
export const PAY_METHODS = ["Card", "Bank transfer", "Cash", "Check"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const CHANNELS = ["Facebook", "Instagram", "Google"] as const;
export type Channel = (typeof CHANNELS)[number];
export const MEMBER_ROLES = ["Owner", "Manager", "Office", "Technician"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
export const CALL_OUTCOMES = ["Answered", "Missed", "Voicemail"] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];
export const CAMPAIGN_CHANNELS = ["Google Ads", "Meta Ads", "Google LSA"] as const;
export type CampaignChannel = (typeof CAMPAIGN_CHANNELS)[number];
export const CAMPAIGN_STATUSES = ["Active", "Learning", "Paused"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export const REVIEW_PLATFORMS = ["Google", "Facebook", "Yelp"] as const;
export type ReviewPlatform = (typeof REVIEW_PLATFORMS)[number];
export const COMPANY_STATUSES = ["Onboarding", "Active", "At risk", "Paused"] as const;
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];
export const PLANS = ["Ads management", "Ads + landing pages", "Homeowner leads"] as const;

export interface AiSettings { answerCalls: boolean; textBack: boolean; blockSpam: boolean; ringSeconds: number; from: string; to: string; greeting: string }
export interface PaymentSettings { card: boolean; bank: boolean; reminders: boolean; feePaidBy: "business" | "customer" }
/** Emails to the business's owners and managers. */
export interface NotifySettings { newLead: boolean; missedCall: boolean; quoteAnswered: boolean; invoicePaid: boolean }

export interface CompanyInfo {
  id: string; name: string; trade: string; phone: string; email: string; website: string; address: string;
  serviceArea: string; hours: string; services: string[]; plan: string; status: CompanyStatus; isDemo: boolean; intakeKey: string;
}
export interface CompanySummary { id: string; name: string; trade: string; isDemo: boolean }

export interface Note { id: string; text: string; at: string }
/** thumb: 480px copy for grids; null for sample photos and older uploads (use src). */
export interface Photo { id: string; src: string; thumb: string | null; tag: PhotoTag }
export interface LineItem { id: string; description: string; qty: number; price: number }
export interface Lead {
  id: string; ref: string; name: string; phone: string; email: string; city: string; service: string; source: Source;
  status: LeadStatus; value: number; message: string; notes: Note[]; jobId: string | null; createdAt: string;
}
export interface Customer {
  id: string; ref: string; name: string; phone: string; email: string; address: string; city: string; notes: string;
  unsubscribed: boolean; createdAt: string;
}
export interface Job {
  id: string; ref: string; customerId: string; title: string; service: string; address: string; city: string; stage: JobStage;
  source: string; value: number; urgent: boolean; photos: Photo[]; notes: Note[]; bookedAt: string | null; reviewAsked: boolean; createdAt: string;
}
interface Doc {
  id: string; ref: string; customerId: string; jobId: string; items: LineItem[]; taxPct: number; terms: string;
  /** Goes in the homeowner's link: /q/<token> or /pay/<token>. */
  token: string; createdAt: string; sentAt: string | null;
}
export interface Quote extends Doc { status: "Draft" | "Sent" | "Viewed" | "Accepted" | "Declined"; signedName: string | null; signedAt: string | null }
export interface Invoice extends Doc { status: "Draft" | "Sent" | "Paid"; quoteId: string | null; due: string; reminders: number; paidAt: string | null; method: PayMethod | null }
export interface Message { id: string; from: "customer" | "assistant" | "you"; text: string; at: string }
export interface Thread {
  id: string; name: string; phone: string; customerId: string | null; kind: "Missed call" | "Text" | "Web form";
  autoReply: boolean; spam: boolean; unread: boolean; createdAt: string; messages: Message[];
}
export interface Appointment {
  id: string; customerId: string | null; customer: string; service: string; address: string; start: string; durationMin: number; tech: string;
  status: "Confirmed" | "Pending" | "Completed";
}
export interface Post { id: string; text: string; photo: string | null; channels: Channel[]; date: string; status: "Needs approval" | "Scheduled" | "Posted" }
export interface Showcase { id: string; jobId: string; title: string; text: string; status: "Draft" | "Published" }
export interface EmailCampaign {
  id: string; subject: string; body: string; customerIds: string[]; status: "Draft" | "Sent"; createdAt: string; sentAt: string | null;
  delivered: number; failed: number;
}
export interface PriceItem { id: string; service: string; description: string; price: number; unit: string }
export interface Call { id: string; caller: string; phone: string; source: Source; durationSec: number; outcome: CallOutcome; firstTime: boolean; at: string }
export interface Campaign { id: string; name: string; channel: CampaignChannel; status: CampaignStatus; budget: number }
export interface AdStat { campaignId: string; date: string; spend: number; impressions: number; clicks: number; leads: number }
export interface Review { id: string; author: string; rating: number; platform: ReviewPlatform; text: string; reply: string | null; at: string }
export interface Site { id: string; name: string; url: string; type: "Website" | "Landing page"; status: "Live" | "Draft"; visitors: number; conversion: number; speed: number }
export interface SupportRequest { id: string; text: string; status: "Open" | "Done"; createdAt: string }
export interface Bill { id: string; ref: string; description: string; amount: number; status: "Due" | "Paid"; date: string }
export interface Member { id: string; name: string | null; email: string; role: MemberRole; status: "Active" | "Invited"; you: boolean }

/** GET /crm/workspace: everything one business's dashboard shows. */
export interface Workspace {
  company: CompanyInfo;
  /** The signed-in person's role here; the Trade Fuel team counts as Owner. */
  role: MemberRole;
  /** Whether this server can send email (SMTP is set up and this isn't the sample business). */
  canEmail: boolean;
  leads: Lead[]; customers: Customer[]; jobs: Job[]; quotes: Quote[]; invoices: Invoice[]; threads: Thread[]; appointments: Appointment[];
  posts: Post[]; showcases: Showcase[]; emails: EmailCampaign[]; priceList: PriceItem[]; calls: Call[]; campaigns: Campaign[]; adStats: AdStat[];
  reviews: Review[]; sites: Site[]; requests: SupportRequest[]; bills: Bill[]; members: Member[];
  ai: AiSettings; payments: PaymentSettings; notify: NotifySettings;
}

/** Whether an email really went out, so the screen never claims more than happened. */
export interface SendResult { id: string; emailed: boolean; reason?: "no-email" | "not-set-up" | "sample" | "failed" }

/** Trade Fuel team's client list. */
export interface ClientRow {
  id: string; name: string; owner: string; trade: string; plan: string; status: CompanyStatus; isDemo: boolean;
  billed: number; leads30: number; spend30: number; openRequests: number; createdAt: string;
}

interface PublicDoc { business: { name: string; phone: string }; customer: string; title: string; items: LineItem[]; taxPct: number; terms: string; date: string }
export interface PublicQuote extends PublicDoc { status: Quote["status"]; signedName: string | null; signedAt: string | null }
export interface PublicInvoice extends PublicDoc {
  ref: string; status: Invoice["status"]; due: string; paidAt: string | null; method: PayMethod | null;
  options: { card: boolean; bank: boolean; feePaidBy: "business" | "customer" };
  /** Online payment is only a test button until Stripe is connected; false in production. */
  testPayments: boolean;
}
export interface PublicInvite { company: string; email: string; role: MemberRole }

export const subtotal = (d: { items: LineItem[] }) => d.items.reduce((s, i) => s + i.qty * i.price, 0);
export const total = (d: { items: LineItem[]; taxPct: number }) => Math.round(subtotal(d) * (1 + d.taxPct / 100) * 100) / 100;
