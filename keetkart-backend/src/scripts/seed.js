/**
 * AI Auto-Seed Script
 * Automatically generates realistic data for testing
 */
const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const database = require('../config/database');
const User = require('../models/User');
const Seller = require('../models/Seller');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');
const logger = require('../utils/logger');

class AutoSeeder {
  constructor() {
    this.categories = [];
    this.sellers = [];
    this.users = [];
    this.products = [];
  }

  async seed() {
    try {
      await database.connect();
      logger.info('🌱 Starting AI Auto-Seed...');

      // Clear existing data
      await this.clearData();

      // Seed in order
      await this.seedCategories();
      await this.seedAdmin();
      await this.seedUsers(50);
      await this.seedSellers(20);
      await this.seedProducts(200);
      await this.seedOrders(500);
      await this.seedReviews(1000);

      logger.info('✅ AI Auto-Seed completed successfully!');
      logger.info(`📊 Stats: ${this.users.length} users, ${this.sellers.length} sellers, ${this.products.length} products`);

      process.exit(0);
    } catch (error) {
      logger.error('❌ Seed failed:', error);
      process.exit(1);
    }
  }

  async clearData() {
    logger.info('🧹 Clearing existing data...');
    await Promise.all([
      User.deleteMany(),
      Seller.deleteMany(),
      Category.deleteMany(),
      Product.deleteMany(),
      Order.deleteMany(),
      Review.deleteMany(),
    ]);
  }

  async seedCategories() {
    logger.info('📂 Seeding categories...');

    const categoryData = [
      {
        name: 'Electronics',
        description: 'Latest gadgets and electronic devices',
        children: [
          { name: 'Mobile Phones', description: 'Smartphones and accessories' },
          { name: 'Laptops', description: 'Notebooks and ultrabooks' },
          { name: 'Cameras', description: 'DSLR, mirrorless and action cameras' },
          { name: 'Audio', description: 'Headphones, earphones and speakers' },
          { name: 'Smart Watches', description: 'Wearable technology' },
        ],
      },
      {
        name: 'Fashion',
        description: 'Clothing, shoes and accessories',
        children: [
          { name: "Men's Clothing", description: 'Shirts, t-shirts, jeans and more' },
          { name: "Women's Clothing", description: 'Dresses, tops, ethnic wear' },
          { name: 'Footwear', description: 'Shoes, sandals and boots' },
          { name: 'Watches', description: 'Analog and digital watches' },
          { name: 'Bags & Luggage', description: 'Backpacks, handbags and suitcases' },
        ],
      },
      {
        name: 'Home & Kitchen',
        description: 'Everything for your home',
        children: [
          { name: 'Furniture', description: 'Sofas, beds and tables' },
          { name: 'Kitchen Appliances', description: 'Mixers, grinders and cooktops' },
          { name: 'Home Decor', description: 'Wall art, lighting and decor' },
          { name: 'Bedding', description: 'Mattresses, pillows and sheets' },
        ],
      },
      {
        name: 'Beauty & Personal Care',
        description: 'Cosmetics and grooming products',
        children: [
          { name: 'Skincare', description: 'Creams, serums and cleansers' },
          { name: 'Makeup', description: 'Lipstick, foundation and eyeshadow' },
          { name: 'Hair Care', description: 'Shampoo, conditioner and styling' },
          { name: 'Fragrances', description: 'Perfumes and deodorants' },
        ],
      },
      {
        name: 'Sports & Fitness',
        description: 'Sports equipment and fitness gear',
        children: [
          { name: 'Gym Equipment', description: 'Dumbbells, treadmills and yoga mats' },
          { name: 'Sports Gear', description: 'Cricket, football and badminton' },
          { name: 'Outdoor', description: 'Camping and hiking gear' },
        ],
      },
      {
        name: 'Books & Stationery',
        description: 'Books, pens and office supplies',
        children: [
          { name: 'Fiction', description: 'Novels and stories' },
          { name: 'Academic', description: 'Textbooks and reference books' },
          { name: 'Stationery', description: 'Pens, notebooks and art supplies' },
        ],
      },
      {
        name: 'Toys & Baby',
        description: 'Toys, games and baby products',
        children: [
          { name: 'Toys', description: 'Action figures, dolls and puzzles' },
          { name: 'Baby Care', description: 'Diapers, feeders and strollers' },
          { name: 'Games', description: 'Board games and video games' },
        ],
      },
      {
        name: 'Automotive',
        description: 'Car and bike accessories',
        children: [
          { name: 'Car Accessories', description: 'Seat covers, mats and electronics' },
          { name: 'Bike Accessories', description: 'Helmets, covers and parts' },
          { name: 'Tools', description: 'Car care and maintenance tools' },
        ],
      },
    ];

    for (const cat of categoryData) {
      const parent = await Category.create({
        name: cat.name,
        description: cat.description,
        image: `https://source.unsplash.com/400x400/?${cat.name.toLowerCase().replace(/\s/g, ',')}`,
        featured: true,
      });

      this.categories.push(parent);

      for (const child of cat.children) {
        const childCat = await Category.create({
          name: child.name,
          description: child.description,
          parent: parent._id,
          image: `https://source.unsplash.com/400x400/?${child.name.toLowerCase().replace(/\s/g, ',')}`,
        });
        this.categories.push(childCat);
      }
    }

    logger.info(`✅ ${this.categories.length} categories created`);
  }

  async seedAdmin() {
    logger.info('👤 Creating admin user...');

    const admin = await User.create({
      name: 'Super Admin',
      email: process.env.ADMIN_EMAIL || 'admin@keetkart.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@123',
      passwordConfirm: process.env.ADMIN_PASSWORD || 'Admin@123',
      role: 'superadmin',
      roles: ['buyer', 'admin', 'superadmin'],
      isEmailVerified: true,
      isActive: true,
    });

    this.users.push(admin);
    logger.info('✅ Admin created');
  }

  async seedUsers(count) {
    logger.info(`👥 Seeding ${count} users...`);

    const roles = ['buyer'];
    for (let i = 0; i < count; i++) {
      const firstName = faker.person.firstName();
      const lastName = faker.person.lastName();
      const user = await User.create({
        name: `${firstName} ${lastName}`,
        email: faker.internet.email({ firstName, lastName }).toLowerCase(),
        phone: `+91${faker.string.numeric(10)}`,
        password: 'Password123',
        passwordConfirm: 'Password123',
        role: roles[Math.floor(Math.random() * roles.length)],
        isEmailVerified: Math.random() > 0.2,
        isActive: true,
        addresses: [{
          label: 'Home',
          name: `${firstName} ${lastName}`,
          phone: `+91${faker.string.numeric(10)}`,
          street: faker.location.streetAddress(),
          city: faker.location.city(),
          state: faker.location.state(),
          zipCode: faker.location.zipCode(),
          isDefault: true,
        }],
      });
      this.users.push(user);
    }

    logger.info(`✅ ${count} users created`);
  }

  async seedSellers(count) {
    logger.info(`🏪 Seeding ${count} sellers...`);

    const businessTypes = ['individual', 'proprietorship', 'partnership', 'llp', 'private_limited'];
    const sellerUsers = this.users.slice(1, count + 1);

    for (let i = 0; i < count; i++) {
      const user = sellerUsers[i];
      if (!user) continue;

      const businessName = faker.company.name();
      const seller = await Seller.create({
        user: user._id,
        businessName,
        businessEmail: faker.internet.email({ firstName: businessName.replace(/\s/g, '') }).toLowerCase(),
        businessPhone: `+91${faker.string.numeric(10)}`,
        businessType: businessTypes[Math.floor(Math.random() * businessTypes.length)],
        businessDescription: faker.company.catchPhrase(),
        logo: `https://source.unsplash.com/200x200/?logo,${i}`,
        banner: `https://source.unsplash.com/1200x400/?store,${i}`,
        businessAddress: {
          street: faker.location.streetAddress(),
          city: faker.location.city(),
          state: faker.location.state(),
          zipCode: faker.location.zipCode(),
        },
        gstNumber: `22${faker.string.alpha(5).toUpperCase()}${faker.string.numeric(4)}${faker.string.alpha(1).toUpperCase()}${faker.string.numeric(1)}${faker.string.alpha(1).toUpperCase()}${faker.string.numeric(3)}`,
        panNumber: `${faker.string.alpha(5).toUpperCase()}${faker.string.numeric(4)}${faker.string.alpha(1).toUpperCase()}`,
        bankDetails: {
          accountHolderName: user.name,
          accountNumber: faker.string.numeric(16),
          ifscCode: `${faker.string.alpha(4).toUpperCase()}0${faker.string.numeric(6)}`,
          bankName: faker.company.name() + ' Bank',
          branchName: faker.location.city(),
          accountType: 'current',
        },
        verificationStatus: Math.random() > 0.3 ? 'verified' : 'pending',
        isActive: Math.random() > 0.3,
        ratings: {
          average: parseFloat((Math.random() * 2 + 3).toFixed(1)),
          count: Math.floor(Math.random() * 500),
        },
        metrics: {
          totalProducts: 0,
          totalOrders: Math.floor(Math.random() * 1000),
          totalRevenue: Math.floor(Math.random() * 1000000),
        },
      });

      // Update user role
      await user.addRole('seller');
      // BUG FIX: link the new Seller document back onto the User
      user.sellerId = seller._id;
      await user.save({ validateBeforeSave: false });
      this.sellers.push(seller);
    }

    logger.info(`✅ ${this.sellers.length} sellers created`);
  }

  async seedProducts(count) {
    logger.info(`📦 Seeding ${count} products...`);

    const brands = {
      'Mobile Phones': ['Apple', 'Samsung', 'OnePlus', 'Xiaomi', 'Realme', 'Vivo', 'Oppo', 'Nothing'],
      'Laptops': ['Apple', 'Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'MSI'],
      'Audio': ['Sony', 'Boat', 'JBL', 'Sennheiser', 'Bose', 'Skullcandy'],
      "Men's Clothing": ['Nike', 'Adidas', 'Puma', "Levi's", 'Wrangler', 'Van Heusen'],
      "Women's Clothing": ['Zara', 'H&M', 'Forever 21', 'Mango', 'Biba', 'W'],
      'Footwear': ['Nike', 'Adidas', 'Puma', 'Reebok', 'Crocs', 'Bata'],
      'Kitchen Appliances': ['Philips', 'Prestige', 'Bajaj', 'Havells', 'Butterfly'],
      'Furniture': ['IKEA', 'Urban Ladder', 'Pepperfry', 'Godrej', 'Nilkamal'],
    };

    for (let i = 0; i < count; i++) {
      const category = this.categories[Math.floor(Math.random() * this.categories.length)];
      const seller = this.sellers[Math.floor(Math.random() * this.sellers.length)];
      const categoryBrands = brands[category.name] || ['Generic Brand'];
      const brand = categoryBrands[Math.floor(Math.random() * categoryBrands.length)];

      const price = Math.floor(Math.random() * 50000) + 500;
      const comparePrice = price + Math.floor(Math.random() * price * 0.3);

      const product = await Product.create({
        seller: seller._id,
        name: `${brand} ${faker.commerce.productName()}`,
        brand,
        description: faker.commerce.productDescription(),
        shortDescription: faker.lorem.sentence(),
        highlights: Array.from({ length: 5 }, () => faker.commerce.productAdjective()),
        price,
        comparePrice,
        costPrice: Math.floor(price * 0.6),
        sku: `FK-${faker.string.alphanumeric(8).toUpperCase()}`,
        barcode: faker.string.numeric(13),
        quantity: Math.floor(Math.random() * 500) + 10,
        category: category._id,
        images: Array.from({ length: 5 }, (_, j) => ({
          url: `https://source.unsplash.com/600x600/?${category.name.toLowerCase().replace(/\s/g, ',')},${j}`,
          alt: `${brand} product image ${j + 1}`,
          isPrimary: j === 0,
          order: j,
        })),
        specifications: Array.from({ length: 8 }, () => ({
          group: 'General',
          name: faker.commerce.productMaterial(),
          value: faker.commerce.productAdjective(),
        })),
        tags: [brand.toLowerCase(), category.name.toLowerCase(), faker.commerce.productAdjective()],
        status: 'active',
        isActive: true,
        isFeatured: Math.random() > 0.8,
        isNewArrival: Math.random() > 0.7,
        isBestSeller: Math.random() > 0.85,
        ratings: {
          average: parseFloat((Math.random() * 2 + 3).toFixed(1)),
          count: Math.floor(Math.random() * 1000),
        },
        salesCount: Math.floor(Math.random() * 5000),
        viewCount: Math.floor(Math.random() * 10000),
        warranty: {
          available: true,
          period: Math.floor(Math.random() * 24) + 6,
          type: 'manufacturer',
        },
      });

      this.products.push(product);
    }

    logger.info(`✅ ${this.products.length} products created`);
  }

  async seedOrders(count) {
    logger.info(`📋 Seeding ${count} orders...`);

    const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const paymentMethods = ['cod', 'card', 'upi', 'netbanking', 'wallet'];
    const paymentStatuses = ['pending', 'authorized', 'captured', 'failed'];

    for (let i = 0; i < count; i++) {
      const user = this.users[Math.floor(Math.random() * this.users.length)];
      const numItems = Math.floor(Math.random() * 4) + 1;
      const items = [];
      let subtotal = 0;

      for (let j = 0; j < numItems; j++) {
        const product = this.products[Math.floor(Math.random() * this.products.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const itemTotal = product.price * quantity;
        subtotal += itemTotal;

        items.push({
          product: product._id,
          seller: product.seller,
          name: product.name,
          image: product.images[0]?.url || '',
          sku: product.sku,
          price: product.price,
          quantity,
          subtotal: itemTotal,
          tax: Math.round(itemTotal * 0.18),
          discount: 0,
          total: Math.round(itemTotal * 1.18),
          sellerEarnings: Math.round(itemTotal * 0.975),
          platformFee: Math.round(itemTotal * 0.025),
        });
      }

      const tax = Math.round(subtotal * 0.18);
      const shippingCost = subtotal > 500 ? 0 : 50;
      const total = subtotal + tax + shippingCost;

      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const paymentStatus = status === 'cancelled' ? 'cancelled' : 
        paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)];

      await Order.create({
        user: user._id,
        items,
        sellerSplits: this.groupBySeller(items),
        subtotal,
        tax,
        shippingCost,
        total,
        shippingAddress: user.addresses[0] || {
          name: user.name,
          phone: user.phone,
          street: faker.location.streetAddress(),
          city: faker.location.city(),
          state: faker.location.state(),
          zipCode: faker.location.zipCode(),
        },
        paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
        paymentStatus,
        status,
        statusHistory: [{ status, timestamp: new Date() }],
      });
    }

    logger.info(`✅ ${count} orders created`);
  }

  groupBySeller(items) {
    const groups = {};
    items.forEach(item => {
      const sid = item.seller.toString();
      if (!groups[sid]) {
        groups[sid] = {
          seller: item.seller,
          items: [],
          subtotal: 0,
          tax: 0,
          shipping: 0,
          discount: 0,
          total: 0,
          sellerEarnings: 0,
          platformFee: 0,
        };
      }
      groups[sid].items.push(item._id || item);
      groups[sid].subtotal += item.subtotal;
      groups[sid].tax += item.tax;
      groups[sid].total += item.total;
      groups[sid].sellerEarnings += item.sellerEarnings;
      groups[sid].platformFee += item.platformFee;
    });
    return Object.values(groups);
  }

  async seedReviews(count) {
    logger.info(`⭐ Seeding ${count} reviews...`);

    for (let i = 0; i < count; i++) {
      const product = this.products[Math.floor(Math.random() * this.products.length)];
      const user = this.users[Math.floor(Math.random() * this.users.length)];
      const rating = Math.floor(Math.random() * 5) + 1;

      await Review.create({
        user: user._id,
        product: product._id,
        order: new mongoose.Types.ObjectId(),
        rating,
        detailedRatings: {
          quality: Math.floor(Math.random() * 5) + 1,
          value: Math.floor(Math.random() * 5) + 1,
          shipping: Math.floor(Math.random() * 5) + 1,
          packaging: Math.floor(Math.random() * 5) + 1,
        },
        title: faker.lorem.sentence(5),
        comment: faker.lorem.paragraphs(2),
        pros: [faker.commerce.productAdjective(), faker.commerce.productAdjective()],
        cons: [faker.commerce.productAdjective()],
        isVerifiedPurchase: Math.random() > 0.3,
        helpful: {
          count: Math.floor(Math.random() * 100),
        },
        isActive: true,
      });
    }

    logger.info(`✅ ${count} reviews created`);
  }
}

// Run seeder
const seeder = new AutoSeeder();
seeder.seed();