import type { CustomerStatus } from "@/features/customers/types";

/** Shapes returned by the Cardora backend (see the backend README). */
export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type CustomerRecord = {
  id: string;
  customerId: string; // CUS-000001
  fullName: string;
  mobile: string;
  email?: string;
  address?: string;
  status: CustomerStatus;
  isActive: boolean;
  vehicleCount: number;
  invitedAt?: string;
  activatedAt?: string;
  deliveredAt?: string;
  createdAt: string;
};

export type VehicleOwner = Pick<
  CustomerRecord,
  "id" | "customerId" | "fullName" | "mobile"
>;

export type VehicleRecord = {
  id: string;
  /** The owner's id, or the owner itself when the backend populated it. */
  customer: string | VehicleOwner;
  year: number;
  make: string;
  model: string;
  trim?: string;
  vin: string;
  stockNumber?: string;
  odometerAtDelivery?: number;
  purchaseDate?: string; // YYYY-MM-DD
  deliveryDate?: string; // YYYY-MM-DD
  deliveryLocation?: string;
  createdAt: string;
};

export const documentTypes = [
  "photo",
  "invoice",
  "registration",
  "insurance",
  "other",
] as const;
export type DocumentType = (typeof documentTypes)[number];

export type DocumentRecord = {
  id: string;
  vehicle: string;
  type: DocumentType;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
};
