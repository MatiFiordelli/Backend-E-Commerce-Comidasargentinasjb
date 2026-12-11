import mongoose from 'mongoose'

export default async function connectMongo() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/matiasdb'
  await mongoose.connect(uri)
  console.log('Connected to the Database!')
}
