// Tourist booking request: createRequest (EMAIL_PENDING) and confirmEmail (-> REQUESTED, mails the host).
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { isActive, type Period } from "@/lib/domain/pricing";
import { isBookable } from "@/lib/domain/slots";
import { sendMail } from "./mail";
import { BookingError, HOST_LINK, TX_OPTIONS, hasRoom, loadByToken, when } from "./bookingCore";

export type RequestInput = {
  slotId: string;
  touristName: string;
  touristEmail: string;
  touristPhone?: string;
  guests: number;
  message: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Anyone can post this form, so every text has a ceiling (the Server Action body limit is 6 MB).
export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_TOURIST_PHONE_LENGTH = 30;
export const MAX_MESSAGE_LENGTH = 3000;

function validate(i: RequestInput, maxGuests: number) {
  if (i.touristName.trim() === "") throw new BookingError("INVALID_INPUT", "Name is required");
  if (i.touristName.length > MAX_NAME_LENGTH) throw new BookingError("INVALID_INPUT", `Name can be at most ${MAX_NAME_LENGTH} characters`);
  if (i.touristEmail.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(i.touristEmail)) {
    throw new BookingError("INVALID_INPUT", "E-mail address is invalid");
  }
  if ((i.touristPhone ?? "").length > MAX_TOURIST_PHONE_LENGTH) throw new BookingError("INVALID_INPUT", "Phone number is too long");
  if (i.message.length > MAX_MESSAGE_LENGTH) {
    throw new BookingError("INVALID_INPUT", `Message can be at most ${MAX_MESSAGE_LENGTH} characters`);
  }
  if (!Number.isInteger(i.guests) || i.guests < 1) {
    throw new BookingError("INVALID_INPUT", "Guests must be a whole number of at least 1");
  }
  if (i.guests > maxGuests) throw new BookingError("INVALID_INPUT", `At most ${maxGuests} guests are allowed`);
}

export async function createRequest(i: RequestInput, now = new Date()): Promise<{ token: string }> {
  return prisma.$transaction(async (tx) => {
    const slot = await tx.slot.findUnique({
      where: { id: i.slotId },
      include: { program: { include: { host: { include: { subscriptions: true } } } } },
    });
    if (!slot) throw new BookingError("NOT_FOUND", "Slot not found");
    const { program } = slot;

    const normalizeEmail = (email: string) => email.trim().toLowerCase();
    if (normalizeEmail(i.touristEmail) === normalizeEmail(program.host.email)) {
      throw new BookingError("INVALID_INPUT", "You cannot book your own tour.");
    }
    validate(i, program.maxGuests);

    const periods = program.host.subscriptions as Period[];
    if (!isBookable(slot, isActive(periods, now), now)) {
      throw new BookingError("NOT_BOOKABLE", "This slot cannot be booked");
    }
    if (!(await hasRoom(tx, program, slot.id, i.guests))) {
      throw new BookingError("FULL", "Not enough room left in this slot");
    }

    const token = randomBytes(32).toString("base64url");
    await tx.booking.create({
      data: {
        token,
        slotId: slot.id,
        touristName: i.touristName,
        touristEmail: i.touristEmail,
        touristPhone: i.touristPhone ?? null,
        guests: i.guests,
        message: i.message,
        status: "EMAIL_PENDING",
        emailVerified: false,
      },
    });
    await sendMail(
      i.touristEmail,
      `Confirm your booking request – ${program.title}`,
      `Hi ${i.touristName}, please confirm your e-mail address to send your booking request for ${program.title} on ${when(slot.startsAt)}.`,
      `/b/${token}/confirm`,
      tx,
    );
    return { token };
  }, TX_OPTIONS);
}

export async function confirmEmail(token: string, now = new Date()): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const b = await loadByToken(tx, token);
    if (!b) throw new BookingError("NOT_FOUND", "Booking not found");

    if (b.status === "DECLINED" || b.status === "CANCELLED" || b.status === "EXPIRED") {
      throw new BookingError("BAD_STATE", `Booking is ${b.status}`);
    }
    if (b.status !== "EMAIL_PENDING") return; // already confirmed once, or further along: nothing to do

    if (now.getTime() >= b.slot.startsAt.getTime()) {
      throw new BookingError("BAD_STATE", "The slot has already started");
    }
    await tx.booking.update({ where: { id: b.id }, data: { status: "REQUESTED", emailVerified: true } });
    const { program } = b.slot;
    await sendMail(
      program.host.email,
      `New booking request – ${program.title}, ${when(b.slot.startsAt)}`,
      `${b.touristName} requested ${b.guests} guest(s) for ${program.title} on ${when(b.slot.startsAt)}. Open your dashboard to respond.`,
      HOST_LINK,
      tx,
    );
  }, TX_OPTIONS);
}
