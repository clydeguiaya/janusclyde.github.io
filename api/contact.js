import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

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

const memoryStore = new Map();

function memoryRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = 5;

  const record = memoryStore.get(ip) || { count: 0, resetTime: now + windowMs };

  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + windowMs;
  } else {
    record.count += 1;
  }

  memoryStore.set(ip, record);

  const resetInSeconds = Math.ceil((record.resetTime - now) / 1000);
  const success = record.count <= maxRequests;

  return { success, resetInSeconds };
}

export default async function handler(req, res) {
  // 1. Block known scanner & scraper User-Agents
  const userAgent = (req.headers['user-agent'] || '').toLowerCase();
  if (BAD_USER_AGENTS.some(bot => userAgent.includes(bot))) {
    return res.status(403).json({ error: 'Access Denied' });
  }

  // 2. Only allow POST requests
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  // 3. Extract Client IP
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.headers['x-real-ip'] || '127.0.0.1';

  let success = true;
  let resetInSeconds = 60;

  // Rate Limiting via Upstash Redis if env vars exist, else fallback to memory store
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const redis = new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      });

      const ratelimit = new Ratelimit({
        redis: redis,
        limiter: Ratelimit.slidingWindow(5, '1 m'),
        analytics: true,
      });

      const result = await ratelimit.limit(`ratelimit_contact_${ip}`);
      success = result.success;
      resetInSeconds = Math.ceil((result.reset - Date.now()) / 1000);
    } catch (err) {
      console.error('Upstash Ratelimit error, falling back to memory store:', err);
      const fallback = memoryRateLimit(ip);
      success = fallback.success;
      resetInSeconds = fallback.resetInSeconds;
    }
  } else {
    const fallback = memoryRateLimit(ip);
    success = fallback.success;
    resetInSeconds = fallback.resetInSeconds;
  }

  // Handle Rate Limit Exceeded
  if (!success) {
    res.setHeader('Retry-After', resetInSeconds);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(429).json({
      error: 'Too many requests. Please wait a minute before submitting again.',
      retryAfterSeconds: resetInSeconds
    });
  }

  const { name, email, subject, message, _honeypot } = req.body || {};

  // Honeypot check: Silent drop if bot filled out hidden field
  if (_honeypot) {
    return res.status(200).json({ success: true, message: 'Message sent successfully.' });
  }

  // Validation
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message fields are required.' });
  }

  res.setHeader('Cache-Control', 'no-store, max-age=0');
  return res.status(200).json({
    success: true,
    message: 'Message received! Thank you for reaching out.'
  });
}
