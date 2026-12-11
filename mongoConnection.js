import mongoose from 'mongoose'

// En Vercel cada invocación puede ser una instancia "fría" o reutilizada.
// Guardamos la conexión en globalThis para reutilizarla y no abrir una nueva por cada request.
let cached = globalThis._mongooseCache
if (!cached) cached = globalThis._mongooseCache = { conn: null, promise: null }

export default async function connectMongo() {
  if (cached.conn) return cached.conn

  // En local usa Mongo local por defecto; en Vercel exige la variable de entorno.
  const uri =
    process.env.MONGODB_URI ||
    (process.env.VERCEL ? undefined : 'mongodb://127.0.0.1:27017/matiasdb')

  if (!uri) throw new Error('Falta la variable de entorno MONGODB_URI')

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000, // falla rápido en vez de colgarse
      bufferCommands: false,
    })
  }

  try {
    cached.conn = await cached.promise
  } catch (err) {
    cached.promise = null
    throw err
  }

  console.log('Connected to the Database!')
  return cached.conn
}
