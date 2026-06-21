/**
 * User Controller
 * Profile, addresses, wishlist, notifications
 */
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError, ValidationError } = require('../utils/AppError');

class UserController {
  getProfile = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id).select('-password -twoFactorSecret -twoFactorBackupCodes');
    ResponseHandler.success(res, user, 'Profile retrieved');
  });

  updateProfile = catchAsync(async (req, res) => {
    const allowedFields = ['name', 'phone', 'dateOfBirth', 'gender', 'preferences'];
    const updates = {};
    allowedFields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true })
      .select('-password -twoFactorSecret');

    ResponseHandler.success(res, user, 'Profile updated');
  });

  updateAvatar = catchAsync(async (req, res) => {
    // In production: upload file to Cloudinary/S3 and save URL
    const avatarUrl = req.body.avatarUrl || (req.file ? req.file.path : null);
    if (!avatarUrl) throw new ValidationError('No avatar provided');

    const user = await User.findByIdAndUpdate(req.user._id, { avatar: avatarUrl }, { new: true })
      .select('-password');

    ResponseHandler.success(res, user, 'Avatar updated');
  });

  // ---- Addresses ----
  getAddresses = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id).select('addresses');
    ResponseHandler.success(res, user.addresses || [], 'Addresses retrieved');
  });

  addAddress = catchAsync(async (req, res) => {
    const { name, phone, addressLine1, city, state, pincode, type = 'Home', isDefault = false } = req.body;
    if (!name || !phone || !addressLine1 || !city || !state || !pincode) {
      throw new ValidationError('name, phone, addressLine1, city, state, pincode are required');
    }

    const user = await User.findById(req.user._id);
    if (!user.addresses) user.addresses = [];

    const address = {
      label: type,
      name,
      phone,
      street: addressLine1,
      city,
      state,
      zipCode: pincode,
      isDefault,
    };

    if (isDefault) {
      user.addresses.forEach(a => { a.isDefault = false; });
    }

    user.addresses.push(address);
    await user.save({ validateBeforeSave: false });

    const added = user.addresses[user.addresses.length - 1];
    ResponseHandler.created(res, added, 'Address added');
  });

  updateAddress = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id);
    const address = user.addresses?.id(req.params.id);
    if (!address) throw new NotFoundError('Address');

    const allowed = ['name', 'phone', 'street', 'city', 'state', 'zipCode', 'isDefault', 'label', 'landmark', 'apartment'];
    allowed.forEach(f => {
      if (req.body[f] !== undefined) address[f] = req.body[f];
    });

    if (req.body.isDefault) {
      user.addresses.forEach(a => { a.isDefault = false; });
      address.isDefault = true;
    }

    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, address, 'Address updated');
  });

  deleteAddress = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id);
    const address = user.addresses?.id(req.params.id);
    if (!address) throw new NotFoundError('Address');
    address.deleteOne();
    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, null, 'Address deleted');
  });

  setDefaultAddress = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id);
    user.addresses?.forEach(a => { a.isDefault = a._id.toString() === req.params.id; });
    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, user.addresses, 'Default address updated');
  });

  // ---- Wishlist ----
  getWishlist = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id)
      .select('wishlist')
      .populate('wishlist', 'name images price slug rating isActive');
    ResponseHandler.success(res, user.wishlist || [], 'Wishlist retrieved');
  });

  toggleWishlist = catchAsync(async (req, res) => {
    const { productId } = req.params;
    const user = await User.findById(req.user._id).select('wishlist');
    const idx = (user.wishlist || []).findIndex(id => id.toString() === productId);

    let message;
    if (idx === -1) {
      user.wishlist = [...(user.wishlist || []), productId];
      message = 'Added to wishlist';
    } else {
      user.wishlist.splice(idx, 1);
      message = 'Removed from wishlist';
    }

    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, { inWishlist: idx === -1 }, message);
  });

  // Explicit remove (called via DELETE /wishlist/:productId)
  removeFromWishlist = catchAsync(async (req, res) => {
    const { productId } = req.params;
    const user = await User.findById(req.user._id).select('wishlist');
    const idx = (user.wishlist || []).findIndex(id => id.toString() === productId);

    if (idx === -1) {
      return ResponseHandler.success(res, { inWishlist: false }, 'Item not in wishlist');
    }

    user.wishlist.splice(idx, 1);
    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, { inWishlist: false }, 'Removed from wishlist');
  });

  // ---- Notifications ----
  getNotifications = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id).select('notifications');
    ResponseHandler.success(res, user.notifications || [], 'Notifications retrieved');
  });

  markNotificationRead = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id);
    const notif = user.notifications?.id(req.params.id);
    if (notif) { notif.isRead = true; await user.save({ validateBeforeSave: false }); }
    ResponseHandler.success(res, null, 'Notification marked as read');
  });

  markAllNotificationsRead = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id);
    (user.notifications || []).forEach(n => { n.isRead = true; });
    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, null, 'All notifications marked as read');
  });
}

module.exports = new UserController();
