export type GroupType = "PRIVATE" | "OPEN";

export function canConfirm(
  p: { groupType: GroupType; maxGuests: number },
  confirmedGuests: number, // sum of guests over CONFIRMED bookings on the slot
  confirmedCount: number, // number of CONFIRMED bookings on the slot
  requested: number, // guests of the booking we want to confirm
): boolean {
  if (p.groupType === "PRIVATE") {
    return confirmedCount < 1 && requested <= p.maxGuests;
  }
  return confirmedGuests + requested <= p.maxGuests;
}
