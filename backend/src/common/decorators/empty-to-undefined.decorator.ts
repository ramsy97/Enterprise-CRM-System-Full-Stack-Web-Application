import { Transform } from 'class-transformer';

/**
 * Converts empty-string values to undefined so that @IsOptional() fields
 * (UUIDs, emails, numbers, enums) are skipped instead of failing validation
 * when clients send "" for unselected form fields.
 */
export const EmptyToUndefined = () =>
  Transform(({ value }) => (value === '' ? undefined : value));
