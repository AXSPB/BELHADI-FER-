import crypto from 'crypto';

export function generateHmacSignature(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyHmacSignature(payload: string, secret: string, signature: string): boolean {
  const expected = generateHmacSignature(payload, secret);
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function generateApiKey(): string {
  return `lph_${crypto.randomBytes(24).toString('hex')}`;
}

export function generateApiSecret(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function generateOrderId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TXN-${timestamp}-${random}`;
}

export function hashPassword(password: string): string {
  return crypto.pbkdf2Sync(password, 'localpay-salt', 10000, 64, 'sha512').toString('hex');
}
