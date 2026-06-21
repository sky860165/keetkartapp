/**
 * Fraud Detection System
 * Advanced fraud prevention for orders and payments
 */
const logger = require('./logger');
const redis = require('../config/redis');

class FraudDetection {
  constructor() {
    this.riskWeights = {
      newAccount: 30,
      highValueOrder: 20,
      multipleCards: 25,
      suspiciousIP: 40,
      velocity: 35,
      unusualLocation: 30,
      proxyVPN: 25,
      failedPayments: 45,
    };
    this.threshold = 70;
  }

  async assessOrderRisk(userId, orderData, req) {
    const riskFactors = [];
    let totalRisk = 0;

    // 1. New account check
    const userAge = await this.getAccountAge(userId);
    if (userAge < 7) { // Less than 7 days old
      totalRisk += this.riskWeights.newAccount;
      riskFactors.push({ factor: 'new_account', weight: this.riskWeights.newAccount });
    }

    // 2. High value order check
    if (orderData.total > 50000) { // ₹50,000
      totalRisk += this.riskWeights.highValueOrder;
      riskFactors.push({ factor: 'high_value_order', weight: this.riskWeights.highValueOrder });
    }

    // 3. Velocity check (multiple orders in short time)
    const recentOrders = await this.getRecentOrdersCount(userId, 24);
    if (recentOrders > 3) {
      totalRisk += this.riskWeights.velocity;
      riskFactors.push({ factor: 'order_velocity', weight: this.riskWeights.velocity, details: `${recentOrders} orders in 24h` });
    }

    // 4. IP/Location check
    const ipRisk = await this.assessIPRisk(req.ip, userId);
    if (ipRisk.isSuspicious) {
      totalRisk += this.riskWeights.suspiciousIP;
      riskFactors.push({ factor: 'suspicious_ip', weight: this.riskWeights.suspiciousIP });
    }

    // 5. Failed payment history
    const failedPayments = await this.getFailedPaymentsCount(userId, 24);
    if (failedPayments > 2) {
      totalRisk += this.riskWeights.failedPayments;
      riskFactors.push({ factor: 'failed_payments', weight: this.riskWeights.failedPayments });
    }

    const result = {
      riskScore: Math.min(totalRisk, 100),
      riskLevel: this.getRiskLevel(totalRisk),
      riskFactors,
      requiresReview: totalRisk >= this.threshold,
      requires3DS: totalRisk >= 50,
    };

    logger.audit('FRAUD_CHECK', {
      userId,
      orderValue: orderData.total,
      riskScore: result.riskScore,
      riskLevel: result.riskLevel,
    });

    return result;
  }

  async getAccountAge(userId) {
    const User = require('../models/User');
    const user = await User.findById(userId).select('createdAt');
    if (!user) return 0;
    return Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24));
  }

  async getRecentOrdersCount(userId, hours) {
    const Order = require('../models/Order');
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    return await Order.countDocuments({ user: userId, createdAt: { $gte: since } });
  }

  async assessIPRisk(ip, userId) {
    const key = `ip_risk:${ip}`;
    const cached = await redis.get(key);
    if (cached) return cached;

    // Check if IP is from VPN/Proxy/Tor
    const isSuspicious = await this.checkIPReputation(ip);
    const result = { isSuspicious, checkedAt: new Date().toISOString() };

    await redis.set(key, result, 3600);
    return result;
  }

  async checkIPReputation(ip) {
    // In production, integrate with IP reputation services
    // For now, basic checks
    const privateIPs = /^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/;
    return privateIPs.test(ip);
  }

  async getFailedPaymentsCount(userId, hours) {
    const Order = require('../models/Order');
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    return await Order.countDocuments({
      user: userId,
      paymentStatus: 'failed',
      createdAt: { $gte: since },
    });
  }

  getRiskLevel(score) {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'medium';
    if (score >= 20) return 'low';
    return 'minimal';
  }
}

module.exports = new FraudDetection();