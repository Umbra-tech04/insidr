import type { BookingStatus } from "./domain/bookingStatus";
import type { GroupType } from "./domain/capacity";
import type { Plan } from "./domain/plans";
import type { Tag } from "./domain/tags";

/**
 * Domain-owned unions, re-exported so imports from @/lib/views keep working:
 * Tag (domain/tags.ts), Plan (domain/plans.ts), BookingStatus (domain/bookingStatus.ts;
 * views carry the status after effectiveStatus) and GroupType (domain/capacity.ts).
 */
export type { BookingStatus, GroupType, Plan, Tag };

// The remaining literal unions mirror the plan's string fields.
/** Location classification returned by program and dashboard queries for F2, F3, and F5. */
export type LocationKind = "CITY" | "REGION";
/** Price basis returned by program queries and getBookingForTourist for F2–F4. */
export type PriceMode = "PER_PERSON" | "PER_GROUP";
/** Review author returned by getProgram and getBookingForTourist for F3 and F4. */
export type ReviewAuthor = "TOURIST" | "HOST";
/** Verification decision returned by getHostDashboard for F5. */
export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

/** Host identity returned by program queries and getBookingForTourist for F2–F4. */
export type HostSummaryView = {
  id: string;
  name: string;
  photoUrl: string | null;
};

/** Profile fields returned for program details and the host dashboard. */
export type HostProfileView = {
  tagline: string;
  profile: { question: string; answer: string }[];
  photos: string[];
};

/** Location returned by searchPrograms, getProgram, and getHostDashboard for F2, F3, and F5. */
export type LocationView = {
  id: string;
  slug: string;
  name: string;
  kind: LocationKind;
};

/** Program badges returned by searchPrograms and getProgram for F2 and F3. */
export type BadgesView = {
  verifiedSince: number | null;
  licensedGuide: boolean;
  featured: boolean;
};

/** Availability returned by program and dashboard queries for F2, F3, and F5. Dates are ISO 8601. */
export type SlotView = {
  id: string;
  startsAt: string;
  endsAt: string;
  spotsLeft: number;
};

/** Map stop returned by getProgram for F3. */
export type StopView = {
  id: string;
  order: number;
  name: string;
  lat: number;
  lng: number;
  note: string | null;
};

/** Review returned by getProgram and getBookingForTourist for F3 and F4. */
export type ReviewView = {
  id: string;
  author: ReviewAuthor;
  rating: number;
  text: string;
  authorName: string;
};

/** Search result returned by searchPrograms for F2 (/). */
export type ProgramCardView = {
  id: string;
  title: string;
  /** Sourced from the host photo. */
  photoUrl: string | null;
  host: HostSummaryView;
  location: LocationView;
  tags: Tag[];
  priceEur: number;
  priceMode: PriceMode;
  groupType: GroupType;
  maxGuests: number;
  durationMinutes: number;
  /** Earliest bookable slot and its remaining capacity. */
  nextSlot: SlotView | null;
  badges: BadgesView;
  avgRating: number | null;
  reviewCount: number;
};

/** Program returned by getProgram for F3 (/programs/[id]). */
export type ProgramDetailView = ProgramCardView & {
  host: HostSummaryView & HostProfileView & {
    bio: string;
    languages: string[];
    isFounder: boolean;
    licensedGuide: boolean;
    verifiedSince: number | null;
    /** Agreed tours this host missed, as reported by guests. */
    noShows: number;
  };
  description: string;
  meetingPoint: string;
  /** Sorted by order. */
  stops: StopView[];
  /** Tourist reviews. */
  reviews: ReviewView[];
  /** Bookable slots with positive capacity, sorted by start time. */
  slots: SlotView[];
};

/** Booked or proposed time returned by bookings and dashboard queries for F4 and F5. */
export type BookingSlot = Pick<SlotView, "id" | "startsAt" | "endsAt">;

/** Proposal returned by bookings and dashboard queries for F4 and F5. */
export type CounterOffer = {
  slot: BookingSlot | null;
  priceEur: number | null;
};

/** Tourist booking returned by getBookingForTourist for F4 (/b/[token]). */
export type BookingView = {
  id: string;
  token: string;
  status: BookingStatus;
  /** ISO 8601 timestamp. */
  createdAt: string;
  program: Pick<
    ProgramDetailView,
    "id" | "title" | "meetingPoint" | "durationMinutes" | "priceEur" | "priceMode" | "groupType"
  >;
  host: HostSummaryView;
  slot: BookingSlot;
  guests: number;
  message: string;
  touristName: string;
  touristEmail: string;
  touristPhone: string | null;
  /** Populated only for effective COUNTER_OFFERED. */
  counterOffer: CounterOffer | null;
  /** Agreed price for effective CONFIRMED and COMPLETED. */
  finalPriceEur: number | null;
  /** Latest message from the host, when one exists. */
  hostReply: string | null;
  /** Populated only for effective CONFIRMED. */
  /** hostPhone is null when the host has no phone on file (Host.phone is optional). */
  contact: { hostPhone: string | null; hostEmail: string } | null;
  reviews: { tourist: ReviewView | null; host: ReviewView | null };
  canCancel: boolean;
  canReview: boolean;
  /** Who was reported as not showing up: the guest (by the host) or the host (by the guest). */
  noShow: { guest: boolean; host: boolean };
  /** The guest can report that the host did not show up. */
  canReportNoShow: boolean;
};

/** Open request returned by getHostDashboard for F5. */
export type HostRequestView = Pick<
  BookingView,
  "id" | "slot" | "guests" | "message" | "touristName" | "createdAt" | "counterOffer"
> & {
  status: "REQUESTED" | "COUNTER_OFFERED";
  program: Pick<ProgramCardView, "id" | "title">;
  /** Agreed tours this guest (by e-mail) missed with any host, as reported by hosts. */
  guestNoShows: number;
};

/** Upcoming confirmed agreement returned by getHostDashboard for F5. */
export type HostAgreementView = Pick<
  BookingView,
  "id" | "slot" | "guests" | "touristName" | "touristEmail" | "touristPhone"
> & {
  status: "CONFIRMED";
  program: Pick<ProgramCardView, "id" | "title">;
  finalPriceEur: number;
};

/** Agreed tour that has started (last 30 days), returned by getHostDashboard for F5. Newest first. */
export type HostPastView = Pick<BookingView, "id" | "slot" | "guests" | "touristName" | "noShow"> & {
  program: Pick<ProgramCardView, "id" | "title">;
  finalPriceEur: number;
  /** The host can report that the guest did not show up. */
  canReportNoShow: boolean;
};

/** Managed program and counter-offer slots returned by getHostDashboard for F5. */
export type HostProgramView = Pick<ProgramCardView, "id" | "title" | "location" | "priceEur"> & {
  views: number;
  upcomingSlots: SlotView[];
};

/** Host location and verification returned by getHostDashboard for F5. */
export type HostLocationView = {
  location: LocationView;
  verifiedSince: number | null;
  verification: VerificationStatus | null;
};

/** Dashboard data returned by getHostDashboard for F5 (/host/...). */
export type HostDashboardView = {
  host: HostSummaryView & HostProfileView & {
    email: string;
    plan: Plan;
    isFounder: boolean;
    licensedGuide: boolean;
  };
  subscription: {
    plan: Plan;
    active: boolean;
    /** Price in EUR of the next 30-day payment (a founder in the free trial sees the post-trial price). */
    monthlyPrice: number;
    /** ISO 8601 timestamp when a period exists. */
    currentPeriodEndsAt: string | null;
    isFounder: boolean;
  };
  limits: {
    programs: { used: number; max: number | null };
    locations: { used: number; max: number | null };
  };
  requests: HostRequestView[];
  agreements: HostAgreementView[];
  past: HostPastView[];
  programs: HostProgramView[];
  locations: HostLocationView[];
};
