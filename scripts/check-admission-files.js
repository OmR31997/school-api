const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
const rootFolder = (process.env.CLOUDINARY_ROOT_FOLDER || '').trim().replace(/^\/+|\/+$/g, '');

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required in environment variables.');
}

if (!cloudName || !apiKey || !apiSecret) {
  throw new Error('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required in environment variables.');
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

async function run() {
  console.log('--- Checking MongoDB ---');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const docs = await db.collection('galleries').find({
    $or: [
      { eventType: /admission/i },
      { directory: /admission/i },
      { eventName: /admission/i },
      { fileUrl: /admission/i },
    ],
  }).toArray();
  console.log('MongoDB Admission count:', docs.length);
  docs.forEach((d) => console.log('DB ID:', d._id, 'name:', d.eventName, 'dir:', d.directory, 'urls:', d.fileUrl));

  const prefix = rootFolder ? `${rootFolder}/assets/Documents` : 'assets/Documents';
  console.log(`\n--- Checking Cloudinary (${cloudName}) ---`);
  const rawResources = await cloudinary.api.resources({ type: 'upload', resource_type: 'raw', prefix, max_results: 50 });
  console.log(`Raw resources in ${cloudName}:`, rawResources.resources.length);
  rawResources.resources.forEach((r) => console.log('  ', r.public_id, r.secure_url));

  const imgResources = await cloudinary.api.resources({ type: 'upload', resource_type: 'image', prefix, max_results: 50 });
  console.log(`Image resources in ${cloudName}:`, imgResources.resources.length);
  imgResources.resources.forEach((r) => console.log('  ', r.public_id, r.secure_url));

  await mongoose.disconnect();
}

run();
