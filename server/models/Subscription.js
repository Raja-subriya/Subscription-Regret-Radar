const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [100, 'Service name cannot exceed 100 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      default: 'General'
    },
    planType: {
      type: String,
      enum: {
        values: ['trial', 'subscription'],
        message: 'Plan type must be either trial or subscription'
      },
      default: 'subscription'
    },
    monthlyCost: {
      type: Number,
      required: [true, 'Monthly cost is required'],
      min: [0, 'Monthly cost cannot be negative']
    },
    trialEndDate: {
      type: Date,
      default: null
    },
    nextBillingDate: {
      type: Date,
      default: null
    },
    lastUsedDate: {
      type: Date,
      required: [true, 'Last used date is required'],
      default: Date.now
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'cancelled', 'archived'],
        message: 'Status must be active, cancelled, or archived'
      },
      default: 'active'
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);