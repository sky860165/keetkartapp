/**
 * Email Service - Keetkart Official
 * Uses keetkart0@gmail.com for all communications
 */
const nodemailer = require('nodemailer');
const logger = require('./logger');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER || 'keetkart0@gmail.com',
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    this.from = `"${process.env.FROM_NAME || 'Keetkart'}" <${process.env.FROM_EMAIL || 'keetkart0@gmail.com'}>`;
    this.replyTo = process.env.REPLY_TO_EMAIL || 'keetkart0@gmail.com';
    this.supportEmail = process.env.SUPPORT_EMAIL || 'keetkart0@gmail.com';
  }

  async send(to, subject, html, options = {}) {
    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        replyTo: this.replyTo,
        to,
        subject,
        html,
        ...options,
      });

      logger.info(`✅ Email sent from keetkart0@gmail.com to ${to}: ${info.messageId}`);
      return info;
    } catch (error) {
      logger.error('❌ Email send error:', error);
      throw error;
    }
  }

  // ==================== EMAIL TEMPLATES ====================

  async sendVerificationEmail(email, verifyUrl) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your Keetkart Account</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #4F46E5, #7C3AED); padding: 40px 20px; text-align: center; }
          .header h1 { color: white; margin: 0; font-size: 28px; }
          .header p { color: rgba(255,255,255,0.9); margin: 10px 0 0; }
          .content { padding: 40px 30px; }
          .content h2 { color: #1f2937; margin-top: 0; }
          .content p { color: #4b5563; line-height: 1.6; }
          .btn { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
          .btn:hover { opacity: 0.9; }
          .link-box { background: #f3f4f6; padding: 15px; border-radius: 8px; word-break: break-all; font-size: 13px; color: #6b7280; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb; }
          .footer p { color: #9ca3af; font-size: 12px; margin: 0; }
          .social { margin-top: 15px; }
          .social a { color: #4F46E5; text-decoration: none; margin: 0 10px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛒 Keetkart</h1>
            <p>India's Most Trusted Marketplace</p>
          </div>
          <div class="content">
            <h2>Welcome to Keetkart!</h2>
            <p>Thank you for joining India's fastest growing marketplace. Please verify your email address to get started.</p>
            <div style="text-align: center;">
              <a href="${verifyUrl}" class="btn">Verify Email Address</a>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <div class="link-box">${verifyUrl}</div>
            <p style="margin-top: 20px; font-size: 13px; color: #9ca3af;">This link expires in 24 hours. If you didn't create this account, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>Sent from keetkart0@gmail.com</p>
            <p>Need help? Contact us at keetkart0@gmail.com</p>
            <div class="social">
              <a href="#">Website</a> | <a href="#">Support</a> | <a href="#">FAQ</a>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.send(email, 'Verify Your Keetkart Account', html);
  }

  async sendPasswordResetEmail(email, resetUrl) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Keetkart Password</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #EF4444, #DC2626); padding: 40px 20px; text-align: center; }
          .header h1 { color: white; margin: 0; font-size: 28px; }
          .content { padding: 40px 30px; }
          .content h2 { color: #1f2937; margin-top: 0; }
          .btn { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #EF4444, #DC2626); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
          .link-box { background: #f3f4f6; padding: 15px; border-radius: 8px; word-break: break-all; font-size: 13px; color: #6b7280; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb; }
          .footer p { color: #9ca3af; font-size: 12px; margin: 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Password Reset</h1>
          </div>
          <div class="content">
            <h2>Reset Your Password</h2>
            <p>You requested a password reset for your Keetkart account. Click the button below to reset your password:</p>
            <div style="text-align: center;">
              <a href="${resetUrl}" class="btn">Reset Password</a>
            </div>
            <p>Or copy and paste this link:</p>
            <div class="link-box">${resetUrl}</div>
            <p style="margin-top: 20px; font-size: 13px; color: #9ca3af;">This link expires in 10 minutes. If you didn't request this, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>Sent from keetkart0@gmail.com</p>
            <p>Need help? Contact keetkart0@gmail.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.send(email, 'Reset Your Keetkart Password', html);
  }

  async sendOrderConfirmation(email, order) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Order Confirmation - Keetkart</title>
        <style>
          body { font-family: 'Segoe UI', sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; }
          .header { background: linear-gradient(135deg, #10B981, #059669); padding: 30px; text-align: center; color: white; }
          .content { padding: 30px; }
          .order-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 20px 0; }
          .item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .total { font-size: 20px; font-weight: bold; color: #059669; text-align: right; margin-top: 15px; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Order Confirmed!</h1>
            <p>Order #${order.orderNumber}</p>
          </div>
          <div class="content">
            <p>Thank you for shopping with Keetkart! Your order has been confirmed.</p>
            <div class="order-box">
              <h3>Order Summary</h3>
              ${order.items.map(item => `
                <div class="item">
                  <span>${item.name} x ${item.quantity}</span>
                  <span>₹${item.total.toFixed(2)}</span>
                </div>
              `).join('')}
              <div class="total">Total: ₹${order.total.toFixed(2)}</div>
            </div>
            <p>We'll send you tracking information once your order ships.</p>
          </div>
          <div class="footer">
            <p>Sent from keetkart0@gmail.com</p>
            <p>Questions? Contact keetkart0@gmail.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.send(email, `Order Confirmation - ${order.orderNumber}`, html);
  }

  async sendSellerVerificationResult(email, status, reason = '') {
    const isApproved = status === 'verified';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Seller Verification - Keetkart</title>
        <style>
          body { font-family: 'Segoe UI', sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; }
          .header { background: ${isApproved ? 'linear-gradient(135deg, #10B981, #059669)' : 'linear-gradient(135deg, #EF4444, #DC2626)'}; padding: 30px; text-align: center; color: white; }
          .content { padding: 30px; }
          .status-box { background: ${isApproved ? '#f0fdf4' : '#fef2f2'}; border: 1px solid ${isApproved ? '#bbf7d0' : '#fecaca'}; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center; }
          .btn { display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; text-decoration: none; border-radius: 8px; margin-top: 15px; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${isApproved ? '✅ Verified!' : '❌ Not Approved'}</h1>
          </div>
          <div class="content">
            <div class="status-box">
              <h2>${isApproved ? 'Congratulations!' : "We're Sorry"}</h2>
              <p>${isApproved 
                ? 'Your seller account has been verified. You can now start selling on Keetkart!' 
                : 'Your seller verification was not approved at this time.'}</p>
              ${!isApproved && reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
              ${isApproved ? '<a href="https://seller.keetkart.com" class="btn">Go to Seller Dashboard</a>' : ''}
            </div>
          </div>
          <div class="footer">
            <p>Sent from keetkart0@gmail.com</p>
            <p>Need help? Contact keetkart0@gmail.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.send(email, `Seller Verification ${isApproved ? 'Approved' : 'Update'} - Keetkart`, html);
  }

  async sendWelcomeEmail(email, name) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Welcome to Keetkart</title>
        <style>
          body { font-family: 'Segoe UI', sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; }
          .header { background: linear-gradient(135deg, #4F46E5, #7C3AED); padding: 40px; text-align: center; color: white; }
          .content { padding: 40px; text-align: center; }
          .features { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 30px 0; }
          .feature { padding: 20px; background: #f9fafb; border-radius: 8px; }
          .btn { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛒 Welcome to Keetkart, ${name}!</h1>
            <p>Your shopping journey begins now</p>
          </div>
          <div class="content">
            <h2>What makes Keetkart special?</h2>
            <div class="features">
              <div class="feature">
                <h3>🚀 Fast Delivery</h3>
                <p>Same-day delivery in major cities</p>
              </div>
              <div class="feature">
                <h3>💰 Best Prices</h3>
                <p>Lowest prices guaranteed</p>
              </div>
              <div class="feature">
                <h3>⭐ Top Quality</h3>
                <p>Verified sellers only</p>
              </div>
              <div class="feature">
                <h3>🔄 Easy Returns</h3>
                <p>7-day hassle-free returns</p>
              </div>
            </div>
            <a href="https://keetkart.com" class="btn">Start Shopping</a>
          </div>
          <div class="footer">
            <p>Sent from keetkart0@gmail.com</p>
            <p>Questions? Contact keetkart0@gmail.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.send(email, 'Welcome to Keetkart!', html);
  }

  async sendContactFormSubmission(name, email, subject, message) {
    const html = `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Subject:</strong> ${subject}</p>
      <p><strong>Message:</strong></p>
      <blockquote>${message}</blockquote>
      <hr>
      <p>Sent from Keetkart Contact Form</p>
    `;

    return this.send(
      this.supportEmail,
      `Contact Form: ${subject}`,
      html,
      { replyTo: email }
    );
  }

  // ==================== PAYMENT OTP EMAIL ====================
  async sendPaymentOTP(email, name, otp, amount, paymentMethod) {
    const methodLabel = { upi: 'UPI Payment', card: 'Card Payment', netbanking: 'Net Banking' }[paymentMethod] || 'Online Payment';
    const html = `
      <!DOCTYPE html><html><head><meta charset="UTF-8"><title>Payment OTP - Keetkart</title>
      <style>
        body{font-family:'Segoe UI',sans-serif;background:#f5f5f5;margin:0;padding:20px}
        .container{max-width:500px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.1)}
        .header{background:linear-gradient(135deg,#4F46E5,#7C3AED);padding:36px 20px 24px;text-align:center}
        .header h1{color:#fff;margin:0;font-size:24px} .header p{color:rgba(255,255,255,.85);margin:8px 0 0;font-size:14px}
        .content{padding:36px 30px;text-align:center}
        .amount-box{background:#f0f9ff;border:2px solid #bae6fd;border-radius:12px;padding:16px;margin:20px 0}
        .amount-box .label{font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.05em}
        .amount-box .amount{font-size:28px;font-weight:800;color:#1e40af;margin-top:4px}
        .otp-box{background:linear-gradient(135deg,#4F46E5,#7C3AED);border-radius:16px;padding:28px;margin:24px 0}
        .otp-label{font-size:12px;color:rgba(255,255,255,.7);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px}
        .otp-code{font-size:48px;font-weight:900;color:#fff;letter-spacing:10px;font-family:'Courier New',monospace}
        .warning{background:#fef3c7;border-left:4px solid #f59e0b;border-radius:8px;padding:12px 16px;margin:20px 0;text-align:left}
        .warning p{margin:0;font-size:13px;color:#92400e}
        .footer{background:#f9fafb;padding:20px;text-align:center;border-top:1px solid #e5e7eb}
        .footer p{color:#9ca3af;font-size:12px;margin:4px 0}
      </style></head>
      <body><div class="container">
        <div class="header"><h1>🔐 Payment Verification</h1><p>Keetkart Secure Checkout</p></div>
        <div class="content">
          <p style="color:#374151;font-size:15px">Hello <strong>${name}</strong>,</p>
          <p style="color:#6b7280;font-size:14px">Use this OTP to verify your <strong>${methodLabel}</strong> on Keetkart.</p>
          <div class="amount-box">
            <div class="label">Amount to Pay</div>
            <div class="amount">₹${Number(amount).toLocaleString('en-IN',{minimumFractionDigits:2})}</div>
          </div>
          <div class="otp-box">
            <div class="otp-label">Your One-Time Password</div>
            <div class="otp-code">${otp}</div>
          </div>
          <div class="warning">
            <p>⏱️ This OTP expires in <strong>10 minutes</strong>.</p>
            <p style="margin-top:6px">🚫 <strong>Never share this OTP</strong> — Keetkart will never ask for it.</p>
          </div>
          <p style="font-size:13px;color:#9ca3af">If you did not initiate this payment, contact support immediately.</p>
        </div>
        <div class="footer">
          <p>🛒 Keetkart — India's Most Trusted Marketplace</p>
          <p>Sent from keetkart0@gmail.com</p>
        </div>
      </div></body></html>
    `;
    return this.send(email, `${otp} is your Keetkart Payment OTP`, html);
  }
}

module.exports = new EmailService();
