// shortcut: these backend services do not exist yet; each throws PendingBackendError. Swap each body for the real service call once the backend lands.
import type { GroupType, Plan, PriceMode, Tag } from "@/lib/views";

export class PendingBackendError extends Error {
  constructor(public service: string) {
    super(`${service} is not available yet`);
  }
}

/** The sentence shown above a form whose save step is not wired yet; null for any other error. */
export function pendingText(e: unknown): string | null {
  return e instanceof PendingBackendError
    ? `Not connected yet: this step needs the backend service ${e.service}, which is still on its way. Nothing was saved.`
    : null;
}

export async function addSlot(hostId: string, programId: string, startsAt: Date): Promise<void> {
  void [hostId, programId, startsAt];
  throw new PendingBackendError("addSlot");
}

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
export async function createProgram(hostId: string, input: ProgramInput): Promise<{ id: string }> {
  void [hostId, input];
  throw new PendingBackendError("createProgram");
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

export async function simulatePayment(hostId: string, plan: Plan): Promise<void> {
  void [hostId, plan];
  throw new PendingBackendError("simulatePayment");
}

export async function submitVerification(
  hostId: string,
  locationId: string,
  file: File,
): Promise<{ id: string; status: "PENDING" | "APPROVED" }> {
  void [hostId, locationId, file];
  throw new PendingBackendError("submitVerification");
}

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  phone: string;
  bio: string;
  languages: string[];
  locationId: string;
  isFounder: boolean;
};
export async function registerHost(input: RegisterInput): Promise<void> {
  void input;
  throw new PendingBackendError("registerHost");
}
