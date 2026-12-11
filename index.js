import express from 'express'
import cors from 'cors'
import connectMongo from './mongoConnection.js'
import Product from './Product.js'

const app = express()
app.use(cors())

// Mantiene el formato de respuesta de la API vieja (image_url e id)
const toApi = (p) => ({
  name: p.name,
  description: p.description,
  price: p.price,
  type: p.type,
  image_url: p.imageUrl,
  id: p.legacyId,
})

// Escapa caracteres especiales para usar el texto buscado dentro de un regex
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Esta ruta no usa la base: sirve para comprobar que la función está viva
app.get('/', (req, res) => {
  res.send('Welcome')
})

// Conecta a Mongo (reutilizando la conexión) antes de las rutas de datos
app.use(async (req, res, next) => {
  try {
    await connectMongo()
    next()
  } catch (err) {
    next(err)
  }
})

// /breads, /empanadas, /canastitas, /pides
const typeRoute = (type) => {
  app.get(`/${type.toLowerCase()}`, async (req, res, next) => {
    try {
      const products = await Product.find({ type }).sort({ legacyId: 1 }).lean()
      res.json(products.map(toApi))
    } catch (err) {
      next(err)
    }
  })
}
;['Breads', 'Empanadas', 'Canastitas', 'Pides'].forEach(typeRoute)

// /:search -> términos separados por "+", busca en name y description (OR).
// Debe ir DESPUÉS de las rutas por tipo, porque captura cualquier path.
app.get('/:search', async (req, res, next) => {
  try {
    const terms = req.params.search
      .split('+')
      .map((t) => t.trim())
      .filter(Boolean)

    if (!terms.length) return res.json([])

    const conditions = terms.flatMap((t) => {
      const rx = new RegExp(escapeRegex(t), 'i')
      return [{ name: rx }, { description: rx }]
    })

    const products = await Product.find({ $or: conditions }).sort({ legacyId: 1 }).lean()
    res.json(products.map(toApi))
  } catch (err) {
    next(err)
  }
})

// Manejo de errores: responde 500 (con headers CORS, porque cors() va primero)
// y deja el detalle en los logs de Vercel.
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Database error' })
})

// Solo escucha en un puerto cuando corre en tu PC. En Vercel se exporta la app.
if (!process.env.VERCEL) {
  const port = process.env.PORT || process.env.port || 3001
  app.listen(port, () => console.log('server online'))
}

export default app
