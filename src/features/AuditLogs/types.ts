import type { ApiEnvelope, ApiPagedEnvelope } from "@shared/api/contracts";

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export interface AuditLogSearchRequest {
  page?: number | null;
  size?: number | null;
  userIds?: number[] | null;
  organizationIds?: number[] | null;
  sections?: number[] | null;
  actions?: number[] | null;
  operations?: string[] | null;
  success?: boolean | null;
  statusCodes?: number[] | null;
  from?: string | null;
  to?: string | null;
  search?: string | null;
  ascending?: boolean | null;
}

export interface AuditLogItemDto {
  id: number;
  timestamp: string;
  userId: number | null;
  userLogin: string | null;
  userFullName: string | null;
  userRole: string | null;
  organizationId: number | null;
  organizationName: string | null;
  section: number;
  action: number;
  description: string;
  statusCode: number;
  success: boolean;
  operation: string | null;
  request: JsonValue;
  response: JsonValue;
}

export interface AuditEnumOptionDto {
  value: number;
  name: string;
  title: string;
}

export interface AuditLogFilterOptionsDto {
  sections: AuditEnumOptionDto[];
  actions: AuditEnumOptionDto[];
}

export type AuditLogSearchResponse = ApiPagedEnvelope<AuditLogItemDto[]>;
export type AuditLogFilterOptionsResponse = ApiEnvelope<AuditLogFilterOptionsDto>;
