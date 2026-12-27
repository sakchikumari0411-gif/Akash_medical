const mongoose = require("mongoose");

const Admin = mongoose.model("Admin", new mongoose.Schema({
  name: { type: String, default: "Store Admin" },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["admin"], default: "admin" }
}, { timestamps: true }));

const Pharmacy = mongoose.model("Pharmacy", new mongoose.Schema({
  name: { type: String, required: true },
  address: String, phone: String, openingHours: { type: String, default: "[Please confirm opening hours]" },
  rating: Number, ratingCount: Number
}, { timestamps: true }));

const DrugLicence = mongoose.model("DrugLicence", new mongoose.Schema({
  firmName: String, form20Number: String, form20Validity: String,
  form21Number: String, form21Validity: String, licenceHolderName: String,
  licensedPremisesAddress: String, isDemo: { type: Boolean, default: true }
}, { timestamps: true }));

const Pharmacist = mongoose.model("Pharmacist", new mongoose.Schema({
  name: String, registrationNumber: String, professionalDetails: String,
  photoConsent: { type: Boolean, default: false }, isDemo: { type: Boolean, default: true }
}, { timestamps: true }));

const Medicine = mongoose.model("Medicine", new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  strength: String, form: { type: String, enum: ["Tablet","Sachet","Capsule","Liquid","Cream","Other"], default: "Other" },
  availability: { type: String, enum: ["In Stock","Low Stock","Out of Stock"], required: true },
  updated: { type: String, default: () => new Date().toISOString().slice(0, 10) }
}, { timestamps: true }));

const StockUploadHistory = mongoose.model("StockUploadHistory", new mongoose.Schema({
  fileName: String, uploadedBy: String, uploadDate: { type: Date, default: Date.now },
  successfulRows: Number, rejectedRows: Number, validationErrors: [mongoose.Schema.Types.Mixed]
}, { timestamps: true }));

module.exports = { Admin, Pharmacy, DrugLicence, Pharmacist, Medicine, StockUploadHistory };
