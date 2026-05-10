import express from 'express'
import cors from 'cors'
import { testConnection } from './config/database.js'

export async function createApiApp() {
  const app = express()

  app.use(cors())
  app.use(express.json())

  const { default: studentsRouter } = await import('./routes/students.js')
  const { default: teachersRouter } = await import('./routes/teachers.js')
  const { default: authRouter } = await import('./routes/auth.js')

  app.use('/api/students', studentsRouter)
  app.use('/api/teachers', teachersRouter)
  app.use('/api/auth', authRouter)

  app.get('/api/health', async (req, res) => {
    try {
      const connected = await testConnection()
      res.json({
        status: connected ? 'ok' : 'error',
        database: connected ? 'connected' : 'disconnected',
      })
    } catch (error) {
      console.error('Health check error:', error)
      res.status(500).json({ status: 'error', error: error.message })
    }
  })

  return app
}
