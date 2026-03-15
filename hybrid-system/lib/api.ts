import { NextRequest } from 'next/server';

/**
 * apiFetch - universal fetch for dev/prod that prefixes API calls with the correct base URL
 *
 * Usage:
 *   apiFetch('/users', { method: 'GET' })
 *   apiFetch('https://external.com/endpoint') // untouched
 */
export async function apiFetch(
  input: string | Request,
  init?: RequestInit,
): Promise<Response> {
  let url = input;

  // If input is a string and starts with /api/, leave it as relative URL
  // This ensures cookies are sent automatically by the browser
  if (typeof input === 'string' && input.startsWith('/api/')) {
    // Keep as relative URL for proper cookie handling
    url = input;
  }
  // If input is a Request object, you could extend logic here if needed

  // Ensure credentials are included for authentication
  const finalInit: RequestInit = {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.headers || {}),
    },
  };

  return fetch(url as RequestInfo, finalInit);
}

export function getClientIP(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    //|| request.socket.remoteAddress
    'unknown'
  );
}
