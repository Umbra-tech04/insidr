import { BookingError } from "@/lib/services/bookings";
import { registerHost as registerHostService } from "@/lib/services/hosts";
import { addSlot as addSlotService, createProgram as createProgramService } from "@/lib/services/programs";
import { simulatePayment as simulatePaymentService } from "@/lib/services/subscription";
import { submitVerification as submitVerificationService } from "@/lib/services/verification";
import { errorText } from "@/lib/ui/format";
import type { GroupType, Plan, PriceMode, Tag } from "@/lib/views";

// Thin adapters from the host pages to the backend services. saveHostProfile still has no backend.

export class PendingBackendError extends Error {
  constructor(public service: string) {
    super(`${service} is not available yet`);
  }
}

/**
 * The sentence for an error from these calls, or null if it is not one we expect (then rethrow it).
 * INVALID_INPUT messages are written for people ("Conflicts with the slot on …"), so they are shown as they are.
 */
export function actionErrorText(e: unknown): string | null {
  if (e instanceof PendingBackendError)
    return `Not connected yet: this step needs the backend service ${e.service}, which is still on its way. Nothing was saved.`;
  if (e instanceof BookingError) return e.code === "INVALID_INPUT" ? e.message : errorText(e.code);
  return null;
}

/** Returns the new slot's id. */
export const addSlot = (hostId: string, programId: string, startsAt: Date): Promise<string> =>
  addSlotService(hostId, programId, startsAt);

export type StopInput = { name: string; lat: number; lng: number; note: string | null };
export type ProgramInput = {
  title: string;
  description: string;
  locationId: string;
  tags: Tag[];
  priceEur: number;
  priceMode: PriceMode;
  groupType: GroupType;
  maxGuests: number;
  durationMinutes: number;
  meetingPoint: string;
  stops: StopInput[];
};
/** Returns the new tour's id. */
export function createProgram(hostId: string, input: ProgramInput): Promise<string> {
  const stops = input.stops.map(({ note, ...stop }) => (note === null ? stop : { ...stop, note }));
  return createProgramService(hostId, { ...input, stops });
}

export type ProfileInput = {
  tagline: string;
  bio: string;
  answers: [string, string, string];
  languages: string[];
  photos: string[];
};
export async function saveHostProfile(hostId: string, input: ProfileInput): Promise<void> {
  void [hostId, input];
  throw new PendingBackendError("saveHostProfile");
}

export const simulatePayment = (hostId: string, plan: Plan): Promise<void> => simulatePaymentService(hostId, plan);

export const submitVerification = (
  hostId: string,
  locationId: string,
  file: File,
): Promise<{ id: string; status: "PENDING" | "APPROVED" }> => submitVerificationService(hostId, locationId, file);

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  phone: string;
  locationSlug: string;
  isFounder: boolean;
};
export async function registerHost({ phone, ...input }: RegisterInput): Promise<void> {
  await registerHostService({ ...input, ...(phone ? { phone } : {}) });
}
