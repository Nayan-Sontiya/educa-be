// models/PaymentTransaction.js
const mongoose = require("mongoose");

const paymentTransactionSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GuidanceSessionBooking",
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    professionalId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    professionalType: {
      type: String,
      enum: ["industry_expert", "counsellor"],
      required: true,
    },

    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },

    amount: { type: Number, required: true }, // Total amount paid by student
    platformCommissionPercent: { type: Number, default: 15 }, // Configurable %
    platformCommissionAmount: { type: Number, required: true }, // Platform fee
    professionalEarnings: { type: Number, required: true }, // Net to professional

    paymentMethod: {
      type: String,
      enum: ["UPI", "Credit Card", "Debit Card", "Net Banking", "Wallet"],
      default: "UPI",
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Successful",
        "Failed",
        "Cancelled",
        "Refunded",
        "Partially Refunded",
      ],
      default: "Pending",
      index: true,
    },

    invoiceNumber: { type: String, unique: true, sparse: true },
    invoiceUrl: { type: String },

    payoutStatus: {
      type: String,
      enum: ["Pending", "Processing", "Completed", "Failed"],
      default: "Pending",
    },
    payoutDate: { type: Date },
    payoutReference: { type: String },

    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PaymentTransaction", paymentTransactionSchema);
