import { NextResponse } from 'next/server';

const BAD_USER_AGENTS = [
  'sqlmap',
  'nikto',
  'censys',
  'python-requests',
  'go-http-client',
  'curl',
  'wget',
  'scrapy',
  'zgrab',
  'semrushbot',
  'ahrefsbot',
  'mj12bot',
  'netsparker',
  'httpx',
  'nmap',
  'masscan'
];

export function middleware(req) {
  const userAgent = (req.headers.get('user-agent') || '').toLowerCase();
  const honeypotHeader = req.headers.get('x-honeypot-check');

  // 1. Block known malicious scanner & scraper User-Agents
  if (BAD_USER_AGENTS.some(bot => userAgent.includes(bot))) {
    return new NextResponse(JSON.stringify({ error: 'Access Denied' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // 2. Honeypot check for automated bot traffic
  if (honeypotHeader && honeypotHeader === 'true') {
    return new NextResponse(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Pass allowed traffic through
  const response = NextResponse.next();
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
