-- Owner and admin profile writes.
--
-- Enum-only, additive, no backfill. Every mutation in
-- src/lib/directory/workflows.ts writes an AdminAuditLog row; the owner
-- create/update paths added in this change need actions of their own rather
-- than reusing PROFILE_MANUAL_CREATED, which means "an admin typed this in".
--
-- PostgreSQL 12+ allows ALTER TYPE ... ADD VALUE inside a transaction as long
-- as the new value is not USED in the same transaction. Nothing here uses them.

ALTER TYPE "DirectoryAuditAction" ADD VALUE IF NOT EXISTS 'PROFILE_SELF_CREATED';
ALTER TYPE "DirectoryAuditAction" ADD VALUE IF NOT EXISTS 'PROFILE_SELF_UPDATED';
ALTER TYPE "DirectoryAuditAction" ADD VALUE IF NOT EXISTS 'PROFILE_ADMIN_UPDATED';
