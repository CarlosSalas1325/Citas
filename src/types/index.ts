export const Role = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  PROFESIONAL: 'PROFESIONAL',
  RECEPCIONISTA: 'RECEPCIONISTA',
  PACIENTE: 'PACIENTE',
  CLIENTE: 'CLIENTE',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const AppointmentStatus = {
  PENDIENTE: 'PENDIENTE',
  CONFIRMADA: 'CONFIRMADA',
  COMPLETADA: 'COMPLETADA',
  CANCELADA: 'CANCELADA',
} as const;
export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const BusinessType = {
  ODONTOLOGIA: 'ODONTOLOGIA',
  MANICURISTA: 'MANICURISTA',
  GENERAL: 'GENERAL',
} as const;
export type BusinessType = (typeof BusinessType)[keyof typeof BusinessType];

export interface Business {
  id: string;
  name: string;
  type: BusinessType;
  slug: string;
  phone: string;
  address: string;
  logoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  businessId: string;
  name: string;
  /** Null for a Google account that has not completed its profile yet. */
  phone: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  role: Role;
  isVerified: boolean;
  /** True while the account still has no phone — the app routes to /complete-profile. */
  needsProfile?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  isActive: boolean;
  createdAt: string;
  products?: ServiceProduct[];
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  stock: number;
  unit: string;
  price: number;
  minStock: number;
  isActive?: boolean;
  createdAt: string;
}

export interface ServiceProduct {
  id: string;
  serviceId: string;
  productId: string;
  quantityUsed: number;
  product?: Product;
}

export interface Appointment {
  id: string;
  businessId: string;
  patientId: string;
  professionalId: string;
  serviceId: string;
  status: AppointmentStatus;
  dateTime: string;
  totalPrice: number;
  notes?: string;
  createdAt: string;
  patient?: { name: string; phone: string };
  professional?: { name: string };
  service?: { name: string; price: number; duration: number };
  extraProducts?: AppointmentProduct[];
}

export interface AppointmentProduct {
  id: string;
  appointmentId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface DashboardStats {
  todayAppointments: number;
  todayRevenue: number;
  lowStockProducts: Product[];
  appointments: Appointment[];
}

export interface PortfolioItem {
  id: string;
  businessId: string;
  userId: string;
  title: string;
  description?: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  authorName?: string;
}

export interface BusinessSchedule {
  id: string;
  businessId: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isActive: boolean;
}

export interface AvailableSlot {
  time: string;
  available: boolean;
  professionalId?: string;
  professionalName?: string;
}

/** Minimal business shape returned by the Google business picker. */
export interface BusinessChoice {
  id: string;
  name: string;
  type: BusinessType;
  slug: string;
}

/**
 * Answer from POST /auth/google when the server could not resolve which business the
 * Google identity belongs to. Resend the same credential with the chosen businessId.
 */
export interface GoogleBusinessPrompt {
  needsBusiness: true;
  isNewUser: boolean;
  email: string;
  name: string;
  businesses: BusinessChoice[];
}

export const SubscriptionStatus = {
  INCOMPLETE: 'incomplete',
  INCOMPLETE_EXPIRED: 'incomplete_expired',
  TRIALING: 'trialing',
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  CANCELED: 'canceled',
  UNPAID: 'unpaid',
  PAUSED: 'paused',
} as const;
export type SubscriptionStatus =
  (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export interface Subscription {
  id: string;
  status: SubscriptionStatus;
  priceId: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAt: string | null;
  canceledAt: string | null;
  /** Still running, but set to end at currentPeriodEnd instead of renewing. */
  cancelAtPeriodEnd: boolean;
}

export interface Invoice {
  id: string;
  number: string | null;
  status: string | null;
  /** Amounts are in the currency's minor unit (cents), as Stripe reports them. */
  amountPaid: number;
  amountDue: number;
  currency: string;
  created: number;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
}

/** Whether the business may use the product right now, and why. */
export interface BusinessAccess {
  state: 'trial' | 'subscribed' | 'expired';
  allowed: boolean;
  trialDaysLeft: number;
  trialEndsAt: string | null;
  subscriptionStatus: string | null;
}

export interface BillingState {
  hasSubscription: boolean;
  billingEmail: string | null;
  access: BusinessAccess;
  subscription: Subscription | null;
  invoices: Invoice[];
}
