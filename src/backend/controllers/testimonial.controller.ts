import * as testimonialService from '../services/testimonial.service';
import type {
  ListTestimonialsOptions,
  TestimonialInviteCreatePayload,
  TestimonialInviteSubmitPayload,
  TestimonialWritePayload,
} from '../types/testimonial.types';

export async function listTestimonials(tenantId: string, options: ListTestimonialsOptions = {}) {
  return testimonialService.listTestimonials(tenantId, options);
}

export async function getTestimonial(id: string, tenantId?: string) {
  return testimonialService.getTestimonial(id, tenantId);
}

export async function createTestimonial(tenantId: string, payload: TestimonialWritePayload) {
  return testimonialService.createTestimonial(tenantId, payload);
}

export async function listTestimonialInvites(tenantId: string, options: { limit?: number } = {}) {
  return testimonialService.listTestimonialInvites(tenantId, options);
}

export async function createTestimonialInvite(
  tenantId: string,
  payload: TestimonialInviteCreatePayload,
  createdByUserId?: string
) {
  return testimonialService.createTestimonialInvite(tenantId, payload, createdByUserId);
}

export async function getInviteByToken(token: string) {
  return testimonialService.getInviteByToken(token);
}

export async function submitInviteFeedback(token: string, payload: TestimonialInviteSubmitPayload) {
  return testimonialService.submitInviteFeedback(token, payload);
}

export async function updateTestimonial(id: string, tenantId: string, payload: TestimonialWritePayload) {
  return testimonialService.updateTestimonial(id, tenantId, payload);
}

export async function disableTestimonial(id: string, tenantId: string) {
  return testimonialService.disableTestimonial(id, tenantId);
}

export async function resolveTenantFromDomain(domain?: string) {
  return testimonialService.resolveTenantFromDomain(domain);
}

export async function listPublicTestimonials(domain?: string) {
  return testimonialService.listPublicTestimonials(domain);
}
