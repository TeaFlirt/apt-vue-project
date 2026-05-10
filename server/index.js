import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { getDb } from './config/database.js'
import { createApiApp } from './app.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

const app = express()
const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3000)
const apiApp = await createApiApp()

app.use('/images', express.static(path.join(rootDir, 'images')))
app.use('/assets', express.static(path.join(rootDir, 'assets')))
app.use(express.static(rootDir))
app.use(apiApp)

app.get('*', (req, res) => {
  res.sendFile(path.join(rootDir, 'index.html'))
})

async function start() {
  try {
    await getDb()
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`)
      console.log(`Root: ${rootDir}`)
      console.log(`MongoDB: ${process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'} / ${process.env.MONGODB_DB_NAME || 'music_school'}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exitCode = 1
  }
}

await start()

export default app
