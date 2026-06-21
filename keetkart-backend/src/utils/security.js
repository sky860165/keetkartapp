/**
 * Security Utilities
 * Encryption, hashing, and security helpers
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

class SecurityUtils {
  // Encrypt sensitive data
  static encrypt(text, key = process.env.ENCRYPTION_KEY) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(key.padEnd(32).slice(0, 32)), iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag();
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  }

  // Decrypt sensitive data
  static decrypt(encryptedData, key = process.env.ENCRYPTION_KEY) {
    const parts = encryptedData.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key.padEnd(32).slice(0, 32)), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  // Hash password
  static async hashPassword(password) {
    return await bcrypt.hash(password, parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12);
  }

  // Compare password
  static async comparePassword(candidatePassword, hashedPassword) {
    return await bcrypt.compare(candidatePassword, hashedPassword);
  }

  // Generate secure random token
  static generateToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  // Hash token (for storage)
  static hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // Generate OTP
  // SECURITY FIX: Use crypto.randomInt() instead of Math.random() — cryptographically secure
  static generateOTP(length = 6) {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return crypto.randomInt(min, max + 1).toString();
  }

  // Mask sensitive data
  static maskEmail(email) {
    const [local, domain] = email.split('@');
    const maskedLocal = local.charAt(0) + '*'.repeat(local.length - 2) + local.charAt(local.length - 1);
    return `${maskedLocal}@${domain}`;
  }

  static maskPhone(phone) {
    return phone.slice(0, 2) + '*'.repeat(phone.length - 4) + phone.slice(-2);
  }

  static maskCardNumber(cardNumber) {
    return '*'.repeat(cardNumber.length - 4) + cardNumber.slice(-4);
  }

  // Sanitize input
  static sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    return input
      .replace(/[<>]/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim();
  }

  // Generate CSRF token
  static generateCSRFToken() {
    return crypto.randomBytes(32).toString('base64');
  }

  // Verify CSRF token
  static verifyCSRFToken(token, storedToken) {
    return crypto.timingSafeEqual(
      Buffer.from(token),
      Buffer.from(storedToken)
    );
  }
}

module.exports = SecurityUtils;