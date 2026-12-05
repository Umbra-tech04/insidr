export const DOC_TYPES: Record<string, string> = {
  RENTAL_CONTRACT: "Rental contract",
  UTILITY_BILL: "Utility bill",
  EMPLOYER_CERTIFICATE: "Employer certificate",
  STUDENT_CERTIFICATE: "Student certificate",
  GUIDE_LICENCE: "Guide licence",
};

export const isDocType = (type: string): boolean => Object.hasOwn(DOC_TYPES, type);

export { FIRST_VERIFIED_YEAR as FIRST_YEAR } from "@/lib/services/verification";
