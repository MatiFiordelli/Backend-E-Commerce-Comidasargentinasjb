import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    legacyId: { type: Number, required: true, unique: true }, // id original de MySQL
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true },
    type: { type: String, required: true, trim: true, index: true },
    imageUrl: { type: String, required: true, unique: true },
  },
  { timestamps: true }
)

// Colección resultante: "products" (la misma que crea el script de mongosh)
export default mongoose.model('Product', productSchema)
