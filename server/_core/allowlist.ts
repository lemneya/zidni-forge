/**
 * Staff Allowlist for Zidni Forge
 * 
 * CONFIDENTIAL - Internal Use Only
 * 
 * This module implements explicit allowlist-based access control.
 * Only users whose Manus Open ID is in the allowlist can access Zidni Forge.
 * 
 * Access Policy:
 * - Zidni Forge is a top-secret internal app factory
 * - Only Mohiyidine and personally approved staff have access
 * - No public signup, no marketing, no public docs
 */

import { ENV } from './env';
import { logAuthSuccess, logAuthDenied, type AuditRole, extractIp, maskOpenId } from './auditLog';
import { alertAuthDenied } from './auditAlert';
import { getRequestId } from './requestId';
import type { Request } from 'express';

/**
 * Access levels for staff members
 */
export type AccessLevel = 'owner' | 'admin' | 'staff' | 'readonly';

/**
 * Staff member entry
 */
export interface StaffMember {
  openId: string;
  name: string;
  accessLevel: AccessLevel;
  addedAt: string;
  addedBy: string;
  notes?: string;
}

/**
 * The owner's Open ID (from environment)
 * This is the primary admin who can add/remove staff
 */
const OWNER_OPEN_ID = ENV.ownerOpenId;
const OWNER_NAME = process.env.OWNER_NAME || 'Owner';

/**
 * Hardcoded allowlist of approved staff
 * 
 * To add a new staff member:
 * 1. Get their Manus Open ID from their profile
 * 2. Add an entry to this array
 * 3. Deploy the update
 * 
 * In production, this could be moved to a database table
 * with an admin UI for the owner to manage.
 */
const STAFF_ALLOWLIST: StaffMember[] = [
  // Owner is always included automatically
  {
    openId: OWNER_OPEN_ID,
    name: OWNER_NAME,
    accessLevel: 'owner',
    addedAt: '2024-01-01T00:00:00Z',
    addedBy: 'system',
    notes: 'Primary owner - full access',
  },
  // Add approved staff members here:
  // {
  //   openId: 'manus_xxxxxxxx',
  //   name: 'Staff Name',
  //   accessLevel: 'staff',
  //   addedAt: '2024-12-26T00:00:00Z',
  //   addedBy: OWNER_OPEN_ID,
  //   notes: 'Role description',
  // },
];

/**
 * Check if a user is on the allowlist
 */
export function isAllowedUser(openId: string): boolean {
  return STAFF_ALLOWLIST.some(member => member.openId === openId);
}

/**
 * Get staff member details
 */
export function getStaffMember(openId: string): StaffMember | null {
  return STAFF_ALLOWLIST.find(member => member.openId === openId) || null;
}

/**
 * Check if user is the owner
 */
export function isOwner(openId: string): boolean {
  return openId === OWNER_OPEN_ID;
}

/**
 * Check if user has admin access (owner or admin level)
 */
export function hasAdminAccess(openId: string): boolean {
  const member = getStaffMember(openId);
  return member !== null && (member.accessLevel === 'owner' || member.accessLevel === 'admin');
}

/**
 * Check if user has write access (owner, admin, or staff level)
 */
export function hasWriteAccess(openId: string): boolean {
  const member = getStaffMember(openId);
  return member !== null && member.accessLevel !== 'readonly';
}

/**
 * Get user's access level
 */
export function getAccessLevel(openId: string): AccessLevel | null {
  const member = getStaffMember(openId);
  return member?.accessLevel || null;
}

/**
 * Get all staff members (for admin view)
 * Only returns data if requester is owner
 */
export function getAllStaff(requesterOpenId: string): StaffMember[] | null {
  if (!isOwner(requesterOpenId)) {
    return null;
  }
  return [...STAFF_ALLOWLIST];
}

/**
 * Validate access and return denial reason if not allowed
 */
export function validateAccess(openId: string): { allowed: boolean; reason?: string } {
  if (!openId) {
    return {
      allowed: false,
      reason: 'Authentication required. Please log in with your Manus account.',
    };
  }
  
  if (!isAllowedUser(openId)) {
    return {
      allowed: false,
      reason: 'Access denied. Zidni Forge is a private internal tool. Contact the owner if you believe you should have access.',
    };
  }
  
  return { allowed: true };
}

/**
 * Access control middleware result
 */
export interface AccessCheckResult {
  allowed: boolean;
  member: StaffMember | null;
  reason?: string;
}

/**
 * Full access check with member details
 */
export function checkAccess(openId: string): AccessCheckResult {
  const validation = validateAccess(openId);
  
  if (!validation.allowed) {
    return {
      allowed: false,
      member: null,
      reason: validation.reason,
    };
  }
  
  return {
    allowed: true,
    member: getStaffMember(openId),
  };
}

/**
 * Log access attempt (for audit trail)
 * Gate 3: Now writes to audit_logs database table
 */
export function logAccessAttempt(
  openId: string,
  allowed: boolean,
  endpoint: string,
  reason?: string,
  req?: Request,
  userId?: number
): void {
  const timestamp = new Date().toISOString();
  const member = getStaffMember(openId);
  const requestId = getRequestId();
  
  // Console log for immediate visibility
  const logEntry: Record<string, unknown> = {
    type: 'ACCESS_ATTEMPT',
    timestamp,
    requestId,
    openId: openId ? `${openId.substring(0, 8)}...` : 'anonymous',
    allowed,
    endpoint,
    accessLevel: member?.accessLevel || 'none',
  };
  
  // Include denial reason for failed attempts
  if (!allowed && reason) {
    logEntry.reason = reason;
    logEntry.status = 403;
  }
  
  console.log(JSON.stringify(logEntry));
  
  // Gate 3: Write to audit_logs database (async, non-blocking)
  const role: AuditRole = (member?.accessLevel as AuditRole) || 'none';
  
  if (allowed && req && userId) {
    // Log successful auth
    logAuthSuccess(userId, openId, role, req).catch(err => {
      console.error('Failed to write auth success audit log:', err);
    });
  } else if (!allowed && req) {
    // Log denied auth (403)
    logAuthDenied(openId, reason || 'Unknown reason', req).catch(err => {
      console.error('Failed to write auth denied audit log:', err);
    });
    
    // Gate 5: Send real-time alert to owner for AUTH_DENIED
    alertAuthDenied({
      requestId,
      openIdMasked: maskOpenId(openId) || 'anonymous',
      ip: extractIp(req) || undefined,
      errorCode: '403',
      errorMessage: reason || 'Access denied',
      metadata: { endpoint },
    }).catch(err => {
      console.error('Failed to send auth denied alert:', err);
    });
  }
}
