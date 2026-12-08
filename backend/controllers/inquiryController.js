import Inquiry from "../models/Inquiry.js";

// USER → CREATE INQUIRY

import mongoose from "mongoose";


 


export const createInquiry = async (req, res) => {
  try {
    const {
      inquiryType,
      property,
      name,
      email,
      phone,
      subject,
      message,
      Arrival,
      Departure,
      Adults,
      Kids,
      budget,
    } = req.body;

    const type = inquiryType || (property ? "booking" : "contact");

    if (!["contact", "booking"].includes(type)) {
      return res.status(400).json({
        error: "Invalid inquiry type",
      });
    }

    // Validate property for booking inquiries
  if (type === "booking") {
  if (!property || !mongoose.Types.ObjectId.isValid(property)) {
    return res.status(400).json({
      error: "Valid property ID is required for booking inquiry",
    });
  }
}
    if (property && !mongoose.Types.ObjectId.isValid(property)) {
      return res.status(400).json({
        error: "Invalid property ID",
      });
    }

    const inquiry = await Inquiry.create({
  inquiryType: type,
  property: property || undefined,
  name,
  email,
  phone,
  subject,
  message,
  Arrival: Arrival || undefined,
  Departure: Departure || undefined,
  Adults,
  Kids,
  budget:
    budget !== undefined && budget !== null && budget !== ""
      ? Number(budget)
      : null,
});
    const populatedInquiry = await Inquiry.findById(inquiry._id)
      .populate("property")
      .lean();

    return res.status(201).json({
      success: true,
      message: "Inquiry submitted successfully",
      inquiry: populatedInquiry,
    });

  } catch (err) {
    console.error("CREATE INQUIRY ERROR:", err);

    return res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};


 // ADMIN → GET ALL INQUIRIES AND MARK AS READ
export const getAllInquiries = async (req, res) => {
  try {
    const inquiries = await Inquiry.find()
      .populate("property")
      .sort({ createdAt: -1 });

    // Mark fetched inquiries as read
    await Inquiry.updateMany(
      { isRead: false },
      { $set: { isRead: true } }
    );

    res.json(inquiries);
  } catch (err) {
    console.error("GET INQUIRIES ERROR:", err);
    res.status(500).json({ message: "Failed to fetch inquiries" });
  }
};

// ADMIN → GET UNREAD INQUIRY COUNT
export const getUnreadInquiryCount = async (req, res) => {
  try {
    const count = await Inquiry.countDocuments({ isRead: false });
    res.json({ count });
  } catch (err) {
    console.error("UNREAD COUNT ERROR:", err);
    res.status(500).json({ message: "Failed to fetch unread count" });
  }
};


export const deleteInquiry = async (req, res) => {
  try {
    const { id } = req.params;

    const inquiry = await Inquiry.findById(id);

    if (!inquiry) {
      return res.status(404).json({ message: "Inquiry not found" });
    }

    await Inquiry.findByIdAndDelete(id);

    res.json({ message: "Inquiry deleted successfully" });

  } catch (err) {
    res.status(500).json({ message: "Delete error" });
  }
};