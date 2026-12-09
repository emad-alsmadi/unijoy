/**
 * Test harness for API integration tests (node:test).
 *
 * - Each test FILE gets its own throwaway MongoDB database (dropped in stop()).
 * - The Express app runs in-process on a random port.
 * - Stripe and SendGrid are disabled so tests never touch external services;
 *   Stripe responses are simulated by stubbing paymentService where needed.
 *
 * Requires a reachable MongoDB: TEST_MONGODB_URL (default mongodb://127.0.0.1:27017).
 */
const path = require('path');

// Must be set BEFORE the app (and dotenv) are loaded: dotenv never overrides existing vars.
process.env.NODE_ENV = 'test';
process.env.STRIPE_SECRET_KEY = '';
process.env.STRIPE_WEBHOOK_SECRET = '';
process.env.SENDGRID_API_KEY = '';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.AUTH_RATE_LIMIT_MAX = '10000';
process.env.RATE_LIMIT_MAX = '100000';
process.env.FRONTEND_BASE_URL = 'http://localhost:3000';

const baseUrl = (process.env.TEST_MONGODB_URL || 'mongodb://127.0.0.1:27017').replace(/\/+$/, '');
const dbName = `unijoy_test_${process.pid}_${Date.now()}`;
process.env.MONGODB_URI = `${baseUrl}/${dbName}`;

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = require(path.join(__dirname, '..', '..', 'app.cjs'));

let server;
let base;

async function start() {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
}

async function stop() {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
}

/** Remove all documents between tests (keeps indexes). */
async function reset() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function call(method, url, { body, token } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {};
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, body: json };
}

/** Raw request for non-JSON responses (PDFs, ...): returns status, headers and body bytes. */
async function raw(method, url, { token } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return { status: res.status, headers: res.headers, bytes: Buffer.from(await res.arrayBuffer()) };
}

/** Multipart upload of one file (field defaults to "image"). */
async function upload(method, url, { token, bytes, filename = 'file.bin', type = 'application/octet-stream', field = 'image' } = {}) {
  const form = new FormData();
  form.append(field, new Blob([bytes], { type }), filename);
  const res = await fetch(base + url, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  let json = {};
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, body: json };
}

const tokenFor = (user) =>
  jwt.sign({ userId: String(user._id), role: user.role, email: user.email }, process.env.JWT_SECRET);

const oid = () => new mongoose.Types.ObjectId();
const col = (name) => mongoose.connection.db.collection(name);

/** Insert a user directly (password hashed with low cost for speed). */
async function createUser(overrides = {}) {
  const doc = {
    _id: oid(),
    name: 'Test User',
    email: `u${Math.random().toString(36).slice(2)}@test.local`,
    password: await bcrypt.hash(overrides.plainPassword || 'Strong#Pass1', 4),
    role: 'user',
    hostStatus: overrides.role === 'host' ? 'approved' : undefined,
    registeredEvents: [],
    createdEvents: [],
    ...overrides,
  };
  delete doc.plainPassword;
  await col('users').insertOne(doc);
  return doc;
}

async function createCategory(overrides = {}) {
  const doc = { _id: oid(), name: 'Science', description: 'Science events', ...overrides };
  await col('hostcategories').insertOne(doc);
  return doc;
}

async function createHall(overrides = {}) {
  const doc = { _id: oid(), name: 'Main Hall', location: 'Building 1', capacity: 100, status: 'available', ...overrides };
  await col('halls').insertOne(doc);
  return doc;
}

const DAY = 24 * 60 * 60 * 1000;

async function createEvent(overrides = {}) {
  const start = overrides.startDate || new Date(Date.now() + 10 * DAY);
  const doc = {
    _id: oid(),
    title: 'Test event',
    description: 'A description for the test event',
    date: start,
    startDate: start,
    endDate: new Date(start.getTime() + 2 * 60 * 60 * 1000),
    time: '10:00',
    capacity: 10,
    status: 'approved',
    location: 'Campus',
    price: 0,
    registeredUsers: [],
    ...overrides,
  };
  if (!doc.host) throw new Error('createEvent requires host');
  if (!doc.category) throw new Error('createEvent requires category');
  await col('events').insertOne(doc);
  return doc;
}

module.exports = {
  start,
  stop,
  reset,
  call,
  raw,
  upload,
  tokenFor,
  oid,
  col,
  createUser,
  createCategory,
  createHall,
  createEvent,
  DAY,
};
