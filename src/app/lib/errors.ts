/**
 * Centralized error sanitization to ensure raw database, connection,
 * or Prisma exceptions are never leaked to end users or UI displays.
 */

export function isDatabaseError(err: unknown): boolean {
  if (!err) return false;
  const msg =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? err.message
      : JSON.stringify(err);

  const lower = msg.toLowerCase();
  return (
    lower.includes('prisma') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('fatal') ||
    lower.includes('tenant/user') ||
    lower.includes('postgres') ||
    lower.includes('querying the database') ||
    lower.includes('connection pool') ||
    lower.includes('can\'t reach database server') ||
    lower.includes('p1001') ||
    lower.includes('p2002') ||
    lower.includes('p2025')
  );
}

export function sanitizeErrorMessage(
  err: unknown,
  defaultMessage = 'An unexpected error occurred. Please try again.'
): string {
  if (!err) return defaultMessage;
  if (isDatabaseError(err)) {
    return 'Database connection unavailable. Please check your database settings or try again.';
  }
  const msg =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? err.message
      : defaultMessage;

  return msg || defaultMessage;
}

