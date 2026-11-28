import "server-only";
import { MongoClient, ServerApiVersion, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "jmc";
const g = globalThis as unknown as { __jmcMongo?: Promise<MongoClient> | null };

function clientPromise(): Promise<MongoClient> {
  if (!uri) return Promise.reject(new Error("Thieu MONGODB_URI (.env.local tren may / Environment Variables tren Vercel)"));
  if (!g.__jmcMongo) {
    const client = new MongoClient(uri, { serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }, maxPoolSize: 5 });
    g.__jmcMongo = client.connect().then(async (c) => { await c.db(dbName).command({ ping: 1 }); return c; })
      .catch((err) => { g.__jmcMongo = null; throw err; });
  }
  return g.__jmcMongo;
}

export async function getDb(): Promise<Db> { return (await clientPromise()).db(dbName); }
export async function getCollection(name: string) { return (await getDb()).collection(name); }
