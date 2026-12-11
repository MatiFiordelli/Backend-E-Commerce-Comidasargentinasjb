import express from 'express'
import cors from 'cors'
import connectMongo from './mongoConnection.js'
import Product from './Product.js'

const app = express()
app.use(cors())
const port = process.env.PORT || process.env.port || 3001

// Mantiene el formato de respuesta de la API vieja (image_url e id),
// así el frontend no necesita cambios.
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

const handleError = (res, err) => {
  console.error(err)
  res.status(500).json({ error: 'Database error' })
}

app.get('/', (req, res) => {
  res.send('Welcome')
})

// /breads, /empanadas, /canastitas, /pides
const typeRoute = (type) => {
  app.get(`/${type.toLowerCase()}`, async (req, res) => {
    try {
      const products = await Product.find({ type }).sort({ legacyId: 1 }).lean()
      res.json(products.map(toApi))
    } catch (err) {
      handleError(res, err)
    }
  })
}
;['Breads', 'Empanadas', 'Canastitas', 'Pides'].forEach(typeRoute)

// /:search  -> términos separados por "+", busca en name y description (OR)
// Debe ir DESPUÉS de las rutas por tipo, porque captura cualquier path.
app.get('/:search', async (req, res) => {
  try {
    const terms = req.params.search
      .split('+')
      .map((t) => t.trim())
      .filter(Boolean)

    if (!terms.length) return res.json([])

    const conditions = terms.flatMap((t) => {
      const rx = new RegExp(escapeRegex(t), 'i') // 'i' = sin distinguir mayúsculas, como LIKE
      return [{ name: rx }, { description: rx }]
    })

    const products = await Product.find({ $or: conditions }).sort({ legacyId: 1 }).lean()
    res.json(products.map(toApi))
  } catch (err) {
    handleError(res, err)
  }
})

const start = async () => {
  try {
    await connectMongo()
    app.listen(port, () => console.log('server online'))
  } catch (err) {
    console.error('hubo un problema de conexión a la base de datos', err)
    process.exit(1)
  }
}

start()
