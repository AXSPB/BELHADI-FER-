export type UserRole = 'ADMIN' | 'MERCHANT' | 'AGENT';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  language: string;
  avatar?: string;
  merchantId?: string;
  agentId?: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

export type TransactionStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'EXPIRED' | 'DISPUTED';
export type AgentStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DEPLETED';
export type MerchantStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface Transaction {
  id: string;
  orderId: string;
  externalOrderId?: string;
  merchantId: string;
  agentId: string;
  playerId: string;
  amount: number;
  currency: string;
  commissionRate: number;
  commissionAmount: number;
  agentEarning: number;
  netAmount: number;
  status: TransactionStatus;
  country: string;
  screenshotUrl?: string;
  notes?: string;
  confirmedAt?: string;
  rejectedAt?: string;
  expiresAt: string;
  createdAt: string;
  paymentMethod?: { name: string; code: string };
  agent?: { name: string };
  merchant?: { name: string };
}

export interface Agent {
  id: string;
  name: string;
  country: string;
  status: AgentStatus;
  balance: number;
  totalEarned: number;
  totalProcessed: number;
  commissionRate: number;
  performanceScore: number;
  dailyLimit: number;
  dailyProcessed: number;
  isAvailable: boolean;
  minAmount: number;
  maxAmount: number;
  wallets?: AgentWallet[];
  user?: { email: string; firstName: string; lastName: string; phone?: string };
}

export interface AgentWallet {
  id: string;
  agentId: string;
  paymentMethodId: string;
  accountNumber: string;
  accountName: string;
  instructions?: string;
  isActive: boolean;
  dailyLimit: number;
  paymentMethod?: PaymentMethod;
}

export interface Merchant {
  id: string;
  name: string;
  website?: string;
  apiKey: string;
  webhookUrl?: string;
  status: MerchantStatus;
  allowedCountries: string[];
  allowedMethods: string[];
  commissionRate: number;
  minAmount: number;
  maxAmount: number;
  dailyLimit: number;
  user?: { email: string; firstName: string; lastName: string };
}

export interface Country {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  nameFr: string;
  currency: string;
  currencyCode: string;
  flagEmoji: string;
  isEnabled: boolean;
  paymentMethods?: PaymentMethod[];
}

export interface PaymentMethod {
  id: string;
  countryId: string;
  name: string;
  nameAr: string;
  nameFr: string;
  code: string;
  type: string;
  isEnabled: boolean;
  minAmount: number;
  maxAmount: number;
  country?: Country;
}

export interface Commission {
  id: string;
  merchantId?: string;
  country?: string;
  paymentMethodCode?: string;
  rate: number;
  isGlobal: boolean;
  isActive: boolean;
  merchant?: { name: string };
}

export interface BalanceLog {
  id: string;
  agentId: string;
  type: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reference?: string;
  description?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

export interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  message: string;
  timestamp: string;
}
