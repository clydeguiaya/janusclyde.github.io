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

export default function middleware(request) {
  const userAgent = (request.headers.get('user-agent') || '').toLowerCase();
  const honeypotHeader = request.headers.get('x-honeypot-check');

  // 1. Block known scanner & scraper User-Agents
  if (BAD_USER_AGENTS.some(bot => userAgent.includes(bot))) {
    return new Response(JSON.stringify({ error: 'Access Denied' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // 2. Honeypot header check for automated bot requests
  if (honeypotHeader && honeypotHeader === 'true') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
