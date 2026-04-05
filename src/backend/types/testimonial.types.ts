export interface ListTestimonialsOptions {
  activeOnly?: boolean;
}

export interface TestimonialWritePayload {
  authorName?: string;
  roleLabel?: string;
  quote?: string;
  rating?: number | string;
  sortOrder?: number | string;
  active?: boolean;
}

export interface TestimonialInviteCreatePayload {
  serviceRequestId?: string;
  referenceCode?: string;
  expiresInDays?: number | string;
}

export interface TestimonialInviteSubmitPayload {
  authorName?: string;
  roleLabel?: string;
  quote?: string;
  rating?: number | string;
}
