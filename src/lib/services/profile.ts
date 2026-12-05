import { prisma } from "@/lib/db";
import { validateProfile } from "@/lib/domain/profile";
import { BookingError, TX_OPTIONS } from "./bookingCore";

export type UpdateHostProfileInput = {
  tagline: string;
  answers: string[];
  photoUrls: string[];
};

export async function updateHostProfile(hostId: string, i: UpdateHostProfileInput): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const host = await tx.host.findUnique({ where: { id: hostId }, select: { id: true } });
    if (!host) throw new BookingError("NOT_FOUND", "Host not found.");

    let profile: ReturnType<typeof validateProfile>;
    try {
      profile = validateProfile(i);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      throw new BookingError("INVALID_INPUT", error.message);
    }

    const { tagline, answers, photoUrls } = profile;
    await tx.hostPhoto.deleteMany({ where: { hostId } });
    await tx.host.update({
      where: { id: hostId },
      data: {
        tagline,
        answers: JSON.stringify(answers),
        photoUrl: photoUrls[0] ?? null,
        photos: { create: photoUrls.map((url, order) => ({ url, order })) },
      },
    });
  }, TX_OPTIONS);
}
