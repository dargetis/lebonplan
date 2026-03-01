/* eslint-disable no-undef */
/**
 * Usage:
 *   mongosh "$MONGO_DATABASE_URL/<db>" --file scripts/migrate-announcements-units.mjs
 *
 * Expected current database:
 * - collection: announcements
 * Old fields:
 * - weight
 * - length
 * - thickness
 * New fields:
 * - weight_grams
 * - length_cm
 * - thickness_cm
 */

const collection = db.getCollection('Announcement');
const dryRun = typeof process !== 'undefined' && process.env?.DRY_RUN === '1';

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeWeight(value) {
  if (value === null || value === undefined) return null;
  if (!isFiniteNumber(value) || value < 0) {
    throw new Error(`Invalid weight value: ${JSON.stringify(value)}`);
  }
  return Math.round(value * 1000);
}

function normalizeDimension(value, fieldName) {
  if (value === null || value === undefined) return null;
  if (!isFiniteNumber(value) || value < 0) {
    throw new Error(`Invalid ${fieldName} value: ${JSON.stringify(value)}`);
  }
  return Math.round(value);
}

const cursor = collection.find({
  $or: [
    { weight: { $exists: true } },
    { length: { $exists: true } },
    { thickness: { $exists: true } },
  ],
});

let scanned = 0;
let migrated = 0;
let unchanged = 0;
const invalid = [];

while (cursor.hasNext()) {
  const doc = cursor.next();
  scanned += 1;

  try {
    const nextWeightGrams = normalizeWeight(doc.weight);
    const nextLengthCm = normalizeDimension(doc.length, 'length');
    const nextThicknessCm = normalizeDimension(doc.thickness, 'thickness');

    const update = {
      $unset: {
        weight: '',
        length: '',
        thickness: '',
      },
      $set: {},
    };

    if (nextWeightGrams !== null) update.$set.weight_grams = nextWeightGrams;
    if (nextLengthCm !== null) update.$set.length_cm = nextLengthCm;
    if (nextThicknessCm !== null) update.$set.thickness_cm = nextThicknessCm;

    if (Object.keys(update.$set).length === 0) {
      delete update.$set;
    }

    if (dryRun) {
      printjson({ dryRun: true, id: doc._id, update });
      migrated += 1;
      continue;
    }

    const result = collection.updateOne({ _id: doc._id }, update);
    if (result.modifiedCount > 0) {
      migrated += 1;
    } else {
      unchanged += 1;
    }
  } catch (error) {
    invalid.push({
      id: doc._id,
      message: error.message,
      source: {
        weight: doc.weight,
        length: doc.length,
        thickness: doc.thickness,
      },
    });
  }
}

if (invalid.length > 0) {
  printjson({
    ok: false,
    scanned,
    migrated,
    unchanged,
    invalid,
  });
  throw new Error(`Migration aborted: ${invalid.length} invalid announcement document(s) found.`);
}

printjson({
  ok: true,
  scanned,
  migrated,
  unchanged,
  dryRun,
});
