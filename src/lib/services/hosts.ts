import bcrypt from "bcryptjs";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { normalizeOptionalPhone } from "@/lib/domain/phone";
import { FOUNDER_TRIAL_DAYS } from "@/lib/domain/pricing";
import { validateLanguages } from "@/lib/domain/profile";
import { BookingError, TX_OPTIONS } from "./bookingCore";

export const BCRYPT_COST = 10;

const DAY_MS = 86_400_000;
const DUPLICATE_EMAIL = "A host with this email already exists.";

export type RegisterHostInput = {
  email: string;
  password: string;
  name: string;
  phone?: string;
  locationSlug: string;
  /** Codes from HOST_LANGUAGES, at least one; repeats are dropped. */
  languages: string[];
  isFounder?: boolean;
};

function checkLanguages(codes: string[]) {
  try {
    return validateLanguages(codes);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new BookingError("INVALID_INPUT", error.message);
  }
}

export async function registerHost(i: RegisterHostInput): Promise<string> {
  const phone = normalizeOptionalPhone(i.phone);
  if (phone.kind === "invalid") throw new BookingError("INVALID_INPUT", "Enter a valid phone number, such as 060 123 4567 or +381 60 123 4567.");

  const email = i.email.trim().toLowerCase();
  const languages = checkLanguages(i.languages);
  const passwordHash = await bcrypt.hash(i.password, BCRYPT_COST);
  const isFounder = i.isFounder ?? false;

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.host.findUnique({ where: { email }, select: { id: true } });
      if (existing) throw new BookingError("INVALID_INPUT", DUPLICATE_EMAIL);

      const location = await tx.location.findUnique({
        where: { slug: i.locationSlug },
        select: { id: true },
      });
      if (!location) throw new BookingError("NOT_FOUND", "Location not found.");

      const host = await tx.host.create({
        data: {
          email,
          passwordHash,
          name: i.name,
          phone: phone.kind === "valid" ? phone.value : null,
          languages: languages.join(","),
          isFounder,
          locations: { create: { locationId: location.id } },
        },
        select: { id: true, createdAt: true },
      });

      if (isFounder) {
        await tx.subscriptionPeriod.create({
          data: {
            hostId: host.id,
            plan: "STANDARD",
            startsAt: host.createdAt,
            endsAt: new Date(host.createdAt.getTime() + FOUNDER_TRIAL_DAYS * DAY_MS),
            pricePaid: 0,
            isFounder: true,
          },
        });
      }

      return host.id;
    }, TX_OPTIONS);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new BookingError("INVALID_INPUT", DUPLICATE_EMAIL);
    }
    throw error;
  }
}
