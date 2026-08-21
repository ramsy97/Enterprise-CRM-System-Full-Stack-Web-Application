import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'requiredPermissions';

/**
 * Requires one or more `module:action` permissions, e.g.
 *   @RequirePermissions('leads:create')
 * A user passes if their role has ANY of the listed permissions
 * (OR semantics). SUPER_ADMIN always passes.
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
