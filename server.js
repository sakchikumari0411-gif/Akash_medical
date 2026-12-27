require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const XLSX = require("xlsx");
const QRCode = require("qrcode");
const path = require("path");
const fs = require("fs");
const models = require("./models");

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const PORT = Number(process.env.PORT || 8001);
const JWT_SECRET = process.env.JWT_SECRET || "development-only-change-this-secret";
const demoMedicines = [
  { name:"Paracetamol", strength:"500 mg", form:"Tablet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"ORS", strength:"Standard sachet", form:"Sachet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"Cetirizine", strength:"10 mg", form:"Tablet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"Amoxicillin", strength:"500 mg", form:"Capsule", availability:"Low Stock", updated:"27 Dec 2026" },
  { name:"Metformin", strength:"500 mg", form:"Tablet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"Amlodipine", strength:"5 mg", form:"Tablet", availability:"Out of Stock", updated:"27 Dec 2026" }
];

app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit:"1mb" }));
app.use(express.static(__dirname, { extensions:["html"] }));

async function auth(req,res,next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i,"");
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch (_) {
    res.status(401).json({ success:false, message:"Authentication required." });
  }
}

app.get("/api/health", async (_req,res) => res.json({ success:true, database: mongoose.connection.readyState === 1 ? "connected" : "demo", status:"ok" }));

app.get("/api/public/medicines", async (_req,res) => {
  if (mongoose.connection.readyState === 1) {
    const medicines = await models.Medicine.find().sort({ name:1 }).lean();
    if (medicines.length) return res.json({ medicines });
  }
  res.json({ medicines:demoMedicines });
});

app.get("/api/qr", async (req,res) => {
  try {
    const url = req.query.url || `${req.protocol}://${req.get("host")}/index.html`;
    const dataUrl = await QRCode.toDataURL(url, { width:700, margin:2, color:{ dark:"#087653", light:"#ffffff" } });
    res.json({ dataUrl, url });
  } catch (error) {
    res.status(500).json({ success:false, message:"Unable to generate QR code." });
  }
});

app.post("/api/admin/login", async (req,res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success:false, message:"Email and password are required." });
  let admin;
  if (mongoose.connection.readyState === 1) admin = await models.Admin.findOne({ email:String(email).toLowerCase() });
  const envEmail = (process.env.ADMIN_EMAIL || "admin@akashmedicals.example").toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD || "ChangeMe-Use-A-Strong-Password";
  let valid = false;
  if (admin) valid = await bcrypt.compare(password, admin.passwordHash);
  if (!admin && String(email).toLowerCase() === envEmail) valid = password === envPassword;
  if (!valid) return res.status(401).json({ success:false, message:"Invalid credentials." });
  const token = jwt.sign({ email:String(email).toLowerCase(), role:"admin" }, JWT_SECRET, { expiresIn:"8h" });
  res.json({ success:true, token, admin:{ name:"Store Admin", email:String(email).toLowerCase(), role:"admin" } });
});

app.get("/api/admin/dashboard", auth, async (_req,res) => {
  let medicines = demoMedicines;
  let uploads = [];
  if (mongoose.connection.readyState === 1) {
    const dbMedicines = await models.Medicine.find().sort({ name:1 }).lean();
    if (dbMedicines.length) medicines = dbMedicines;
    uploads = await models.StockUploadHistory.find().sort({ uploadDate:-1 }).limit(10).lean();
  }
  res.json({ success:true, summary:{ medicineCount:medicines.length, inStock:medicines.filter(m=>m.availability==="In Stock").length, lowStock:medicines.filter(m=>m.availability==="Low Stock").length, outOfStock:medicines.filter(m=>m.availability==="Out of Stock").length }, medicines, uploads });
});

app.post("/api/admin/medicines/upload", auth, upload.single("file"), async (req,res) => {
  if (!req.file) return res.status(400).json({ success:false, message:"CSV or Excel file is required." });
  const name = req.file.originalname.toLowerCase();
  if (!name.endsWith(".csv") && !name.endsWith(".xls") && !name.endsWith(".xlsx")) return res.status(400).json({ success:false, message:"Only CSV, XLS and XLSX files are accepted." });
  let workbook;
  try { workbook = XLSX.read(req.file.buffer, { type:"buffer" }); }
  catch (_) { return res.status(400).json({ success:false, message:"The uploaded file could not be parsed." }); }
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval:"" });
  const normalized = rows.map((row,index) => {
    const medicine = String(row["Medicine Name"] ?? row.name ?? "").trim();
    const strength = String(row["Dosage / Strength"] ?? row["Strength"] ?? row.strength ?? "").trim();
    const form = String(row["Medicine Form"] ?? row.form ?? "").trim();
    const availability = String(row["Availability Status"] ?? row.availability ?? "").trim();
    const updated = String(row["Last Updated"] ?? row.updated ?? new Date().toISOString().slice(0,10)).trim();
    const errors = [];
    if (!medicine) errors.push("Medicine Name is required.");
    if (!strength) errors.push("Dosage / Strength is required.");
    if (!["Tablet","Sachet","Capsule","Liquid","Cream","Other"].includes(form)) errors.push("Medicine Form must be Tablet, Sachet, Capsule, Liquid, Cream or Other.");
    if (!["In Stock","Low Stock","Out of Stock"].includes(availability)) errors.push("Availability Status must be In Stock, Low Stock or Out of Stock.");
    return { row:index+2, medicine:{ name:medicine, strength, form, availability, updated }, errors };
  });
  const valid = normalized.filter(r=>r.errors.length===0);
  const rejected = normalized.filter(r=>r.errors.length>0);
  if (mongoose.connection.readyState === 1 && valid.length) {
    await models.Medicine.deleteMany({});
    await models.Medicine.insertMany(valid.map(r=>r.medicine));
  }
  if (mongoose.connection.readyState === 1) await models.StockUploadHistory.create({ fileName:req.file.originalname, uploadedBy:req.admin.email, successfulRows:valid.length, rejectedRows:rejected.length, validationErrors:rejected.map(r=>({row:r.row,errors:r.errors})) });
  res.json({ success:true, summary:{ uploaded:valid.length, rejected:rejected.length, total:normalized.length }, rejected:rejected.map(r=>({ row:r.row, medicine:r.medicine, errors:r.errors })) });
});

async function start() {
  if (process.env.MONGODB_URI) {
    try { await mongoose.connect(process.env.MONGODB_URI); console.log("MongoDB connected"); }
    catch (error) { console.warn("MongoDB unavailable; running demo mode:", error.message); }
  }
  if (mongoose.connection.readyState === 1) {
    const email = (process.env.ADMIN_EMAIL || "admin@akashmedicals.example").toLowerCase();
    const exists = await models.Admin.findOne({ email });
    if (!exists) {
      const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || "ChangeMe-Use-A-Strong-Password", 12);
      await models.Admin.create({ name:"Store Admin", email, passwordHash, role:"admin" });
    }
  }
}

async function startServer() {
  await start();
  app.listen(PORT, () => console.log(`Akash Medicals running at http://localhost:${PORT}`));
}

if (require.main === module) {
  startServer();
} else {
  start();
}

module.exports = app;
