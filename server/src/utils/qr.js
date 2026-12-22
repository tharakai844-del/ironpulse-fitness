import crypto from 'crypto';
import QRCode from 'qrcode';

const QR_SECRET = process.env.QR_SECRET || 'ironpulse-qr-secret-change-me';

export const generateQrToken = (membershipCode) => {
  const hmac = crypto.createHmac('sha256', QR_SECRET).update(membershipCode).digest('hex').slice(0, 16);
  return `IPF:${membershipCode}:${hmac}`;
};

export const verifyQrToken = (token) => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split(':');
  if (parts.length !== 3 || parts[0] !== 'IPF') return null;
  const [, membershipCode, sig] = parts;
  const expected = crypto.createHmac('sha256', QR_SECRET).update(membershipCode).digest('hex').slice(0, 16);
  if (sig !== expected) return null;
  return membershipCode;
};

export const generateQrDataUrl = async (qrToken) => {
  return QRCode.toDataURL(qrToken, {
    width: 260,
    margin: 2,
    color: { dark: '#111111', light: '#FFFFFF' },
  });
};
