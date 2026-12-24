require("dotenv").config();
const mongoose = require("mongoose");

const collections = [
  "users",
  "properties",
  "chatmessages",
  "tenantrequests",
  "wishlists"
];

async function migrate() {
  const source = await mongoose.createConnection(
    process.env.MONGO_URI
  ).asPromise();

  const target = await mongoose.createConnection(
    process.env.MONGO_ATLAS_URI
  ).asPromise();

  try {
    console.log("Local DB:", source.name);
    console.log("Atlas DB:", target.name);

    if (source.name !== "rentnest" || target.name !== "test") {
      throw new Error("Database name mismatch. Migration stopped.");
    }

    for (const name of collections) {
      const count = await target.db.collection(name).countDocuments();
      if (count !== 0) {
        throw new Error(`Atlas collection ${name} is not empty. Migration stopped.`);
      }
    }

    for (const name of collections) {
      const docs = await source.db.collection(name).find({}).toArray();

      if (docs.length) {
        await target.db.collection(name).insertMany(docs);
      }

      console.log(`${name}: ${docs.length} documents copied`);
    }

    console.log("Migration completed successfully!");
  } finally {
    await source.close();
    await target.close();
  }
}

migrate().catch(err => {
  console.error("Migration stopped:", err.message);
  process.exitCode = 1;
});

