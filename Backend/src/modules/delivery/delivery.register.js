// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// /**
//  * A delivery boy's own registration: number verified by OTP, then details and document photos, then the admin approves.
//  * Documents are identity papers, so they are kept outside /uploads and only the admin can open them.
//  */
// import fs from 'fs';
// import path from 'path';
// import crypto from 'crypto';
// import multer from 'multer';
// import mongoose from 'mongoose';
// import { fileURLToPath } from 'url';
// import { asyncHandler } from '../../utils/asyncHandler.js';
// import { ApiError } from '../../utils/ApiError.js';
// import { sendResponse } from '../../utils/response.js';
// import { config } from '../../config/env.js';
// import { signScopedToken } from '../../core/auth/auth.middleware.js';
// import jwt from 'jsonwebtoken';
// import { Setting } from '../../core/settings/setting.model.js';
// import { deliveryLogin } from '../../core/settings/appConfig.controller.js';
// import { notify } from '../../core/notifications/notify.js';
// import { Zone, DeliveryPartner } from './delivery.models.js';

// export const DOC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../private/rider-docs');
// fs.mkdirSync(DOC_DIR, { recursive: true });

// export const VEHICLES = ['bike', 'scooter', 'electric', 'cycle'];
// export const DOCS = ['photo', 'aadhaarFront', 'aadhaarBack', 'panCard', 'licenceFront', 'licenceBack', 'rc', 'insurance'];
// const phoneOf = (v) => String(v || '').replace(/\D/g, '').slice(-10);
// const str = (v, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
// const allowed = async () => {
//   if (!config.useDefaultOtp) throw new ApiError(501, 'SMS OTP is not connected yet');
//   if (!deliveryLogin((await Setting.findOne({ key: 'app.delivery' }).lean())?.value).allowSignup) throw new ApiError(403, 'New accounts are added by the admin');
// };
// const free = async (phone) => {
//   if (await DeliveryPartner.exists({ phone })) throw new ApiError(409, 'This number already has an account. Use "Log in".');
// };

// /** Step 1: prove the number. Returns a short-lived token that only allows finishing this registration. */
// export const startSignup = asyncHandler(async (req, res) => {
//   await allowed();
//   const phone = phoneOf(req.body?.phone);
//   if (phone.length !== 10) throw new ApiError(400, 'Enter a 10-digit mobile number');
//   await free(phone);
//   if (!req.body.otp) return sendResponse(res, 200, 'OTP sent', { hint: `Test mode: use OTP ${config.defaultOtp}` });
//   if (String(req.body.otp) !== config.defaultOtp) throw new ApiError(401, 'Incorrect OTP');
//   sendResponse(res, 200, 'Number verified', { registrationToken: signScopedToken({ purpose: 'rider-register', phone }, '1h'), phone });
// });

// export const riderRegistrationAuth = (req, _res, next) => {
//   try {
//     const p = jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''), config.jwtAccessSecret);
//     if (p.purpose !== 'rider-register') throw new Error('wrong purpose');
//     req.rider = p;
//     next();
//   } catch {
//     next(new ApiError(401, 'Your registration session expired. Please verify your number again.'));
//   }
// };

// const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } }).single('file');
// export const uploadDocument = [
//   (req, res, next) => upload(req, res, (err) => next(err ? new ApiError(400, 'The photo is too large or could not be read') : undefined)),
//   asyncHandler(async (req, res) => {
//     const data = req.file?.buffer;
//     // the app sends every picture as a JPEG; the bytes are checked, not the name
//     if (!data || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw new ApiError(400, 'Choose a photo of the document');
//     const file = `${req.rider.phone}-${Date.now()}-${crypto.randomBytes(8).toString('hex')}.jpg`;
//     await fs.promises.writeFile(path.join(DOC_DIR, file), data);
//     sendResponse(res, 201, 'Uploaded', { file });
//   }),
// ];

// /** Step 2: all the details at once; nothing is created until everything required is there. */
// export const finishSignup = asyncHandler(async (req, res) => {
//   await allowed();
//   const { phone } = req.rider;
//   await free(phone);
//   const b = req.body || {};
//   const need = (ok, message) => { if (!ok) throw new ApiError(400, message); };

//   const name = str(b.name, 80);
//   const email = str(b.email).toLowerCase();
//   const aadhaar = str(b.aadhaar).replace(/\s/g, '');
//   const pan = str(b.pan).toUpperCase();
//   const address = { line: str(b.address?.line, 200), city: str(b.address?.city, 60), state: str(b.address?.state, 60), pincode: str(b.address?.pincode, 6) };
//   const emergency = { name: str(b.emergency?.name, 80), phone: phoneOf(b.emergency?.phone) };
//   const vehicleType = b.vehicleType;
//   const motor = vehicleType !== 'cycle';
//   const vehicleModel = str(b.vehicleModel, 60);
//   const vehicleNumber = str(b.vehicleNumber, 15).toUpperCase().replace(/\s/g, '');
//   const licenceNumber = str(b.licenceNumber, 20).toUpperCase();
//   const licenceExpiry = str(b.licenceExpiry, 10);
//   const bank = { holder: str(b.bank?.holder, 80), account: str(b.bank?.account, 20).replace(/\s/g, ''), ifsc: str(b.bank?.ifsc, 11).toUpperCase(), upi: str(b.bank?.upi, 60) };

//   need(name.length > 1, 'Enter your full name');
//   need(!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Check your e-mail address');
//   need(/^\d{12}$/.test(aadhaar), 'Aadhaar number has 12 digits');
//   need(/^[A-Z]{5}\d{4}[A-Z]$/.test(pan), 'Check your PAN number (like ABCDE1234F)');
//   need(address.line && address.city && address.state && /^\d{6}$/.test(address.pincode), 'Fill your full address with a 6-digit pincode');
//   need(emergency.name && emergency.phone.length === 10 && emergency.phone !== phone, 'Give an emergency contact with a different 10-digit number');
//   need(VEHICLES.includes(vehicleType), 'Choose your vehicle');
//   if (motor) {
//     need(vehicleModel && vehicleNumber.length >= 6, 'Enter the vehicle model and number');
//     need(licenceNumber.length >= 8, 'Enter your driving licence number');
//     need(/^\d{4}-\d{2}-\d{2}$/.test(licenceExpiry) && new Date(licenceExpiry) > new Date(), 'Your driving licence must not be expired');
//   }
//   const bankOk = bank.holder && /^\d{9,18}$/.test(bank.account) && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(bank.ifsc);
//   need(bankOk || /^[\w.-]+@[\w.-]+$/.test(bank.upi), 'Give bank details (name, account, IFSC) or a UPI ID');

//   const required = ['photo', 'aadhaarFront', 'aadhaarBack', 'panCard', ...(motor ? ['licenceFront', 'licenceBack', 'rc'] : [])];
//   const documents = {};
//   for (const key of DOCS) {
//     const file = path.basename(str(b.documents?.[key], 100));
//     // only files uploaded in a registration of this same number can be attached
//     if (file && file.startsWith(`${phone}-`) && fs.existsSync(path.join(DOC_DIR, file))) documents[key] = file;
//   }
//   need(required.every((k) => documents[k]), 'Upload all the required photos');

//   const zone = mongoose.isValidObjectId(b.zone) && (await Zone.exists({ _id: b.zone, active: true }));
//   await DeliveryPartner.create({
//     phone, name, zones: zone ? [zone._id] : [], active: false, pending: true,
//     vehicle: motor ? `${vehicleModel} ${vehicleNumber}` : 'Cycle',
//     kyc: { email, aadhaar, pan, address, emergency, vehicleType, vehicleModel, vehicleNumber, licenceNumber, licenceExpiry: motor ? licenceExpiry : '', bank, documents },
//   });
//   await notify({ role: 'ADMIN', type: 'delivery', title: 'New delivery boy wants to join', body: `${name} (${phone}) sent their documents`, link: '/admin/ecommerce/delivery-boys' });
//   sendResponse(res, 201, 'Sent for approval', { pending: true });
// });

// // ---------- admin ----------
// const find = async (id) => {
//   const p = mongoose.isValidObjectId(id) && (await DeliveryPartner.findById(id).select('+kyc').lean());
//   if (!p) throw new ApiError(404, 'Delivery boy not found');
//   return p;
// };
// export const riderKyc = asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await find(req.params.id)));

// /** Sends one of a rider's private photos (the caller has already checked who may see it). */
// export const sendRiderDocument = async (res, riderId, key) => {
//   const file = (await find(riderId)).kyc?.documents?.[key];
//   if (!DOCS.includes(key) || !file) throw new ApiError(404, 'Document not found');
//   res.set('Cache-Control', 'private, no-store');
//   res.sendFile(path.join(DOC_DIR, path.basename(file)), (err) => err && !res.headersSent && res.status(404).end());
// };
// export const riderDocument = asyncHandler(async (req, res) => sendRiderDocument(res, req.params.id, req.params.key));

// /** Rejecting a sign-up removes it with its documents, so the person can apply again. */
// export const rejectRider = asyncHandler(async (req, res) => {
//   const p = await find(req.params.id);
//   if (!p.pending) throw new ApiError(409, 'Only a waiting sign-up can be rejected');
//   for (const file of Object.values(p.kyc?.documents || {})) await fs.promises.rm(path.join(DOC_DIR, path.basename(file)), { force: true });
//   await DeliveryPartner.deleteOne({ _id: p._id });
//   sendResponse(res, 200, 'Rejected', {});
// });
