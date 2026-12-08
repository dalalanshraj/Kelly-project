
import mongoose from "mongoose";

const inquirySchema = new mongoose.Schema({
  inquiryType: {
    type: String,
    enum: ["contact", "booking"],
    default: "booking",
  },

  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Listing",
    required: false,
  },

  name: String,
  email: String,
  phone: String,
  subject: String,
  message: String,

  Arrival: {
    type: Date,
    required: false,
  },

  Departure: {
    type: Date,
    required: false,
  },

  Adults: String,
  Kids: String,

   // Customer's total budget
budget: {
  type: Number,
  default: null,
},

  isRead: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("Inquiry", inquirySchema);
