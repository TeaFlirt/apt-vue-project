import express from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { getCollection } from '../config/database.js'

const router = express.Router()
const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || 'dev-secret'

function normalizeName(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  )
}

async function findUserByLogin(name) {
  const users = await getCollection('users')
  const normalizedName = normalizeName(name)
  const normalizedEmail = normalizeEmail(name)

  return users.findOne({
    $or: [
      { name: normalizedName },
      { email: normalizedEmail },
      { username: normalizedName },
    ],
  })
}

async function findUserById(id) {
  const users = await getCollection('users')
  return users.findOne({ id }, { projection: { password: 0 } })
}

export async function authMiddleware(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return res.status(401).json({ success: false, error: 'Требуется авторизация' })
    }

    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Недействительный токен' })
  }
}

export async function adminMiddleware(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return res.status(401).json({ success: false, error: 'Требуется авторизация' })
    }

    const decoded = jwt.verify(token, JWT_SECRET)
    if (decoded.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Требуется роль администратора' })
    }

    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Недействительный токен' })
  }
}

router.post('/register', async (req, res) => {
  try {
    const rawName = req.body?.name ?? req.body?.username ?? req.body?.login
    const rawEmail = req.body?.email
    const rawPassword = req.body?.password
    const name = normalizeName(rawName)
    const email = normalizeEmail(rawEmail)
    const password = typeof rawPassword === 'string' ? rawPassword : ''

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Заполните все поля' })
    }

    const users = await getCollection('users')
    const existing = await users.findOne({
      $or: [{ email }, { name }, { username: name }],
    })
    if (existing) {
      return res.status(400).json({ success: false, error: 'Пользователь уже существует' })
    }

    const idDoc = await users.findOne({}, { sort: { id: -1 }, projection: { id: 1 } })
    const hashed = await bcrypt.hash(password, 12)
    const now = new Date()

    const user = {
      id: idDoc?.id ? idDoc.id + 1 : 1,
      name,
      username: name,
      email,
      password: hashed,
      role: 'user',
      created_at: now,
      updated_at: now,
    }

    await users.insertOne(user)

    return res.status(201).json({
      success: true,
      id: user.id,
      message: 'Зарегистрирован',
    })
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/login', async (req, res) => {
  try {
    const name = normalizeName(req.body?.name ?? req.body?.username ?? req.body?.email)
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!name || !password) {
      return res.status(400).json({ success: false, error: 'Введите имя и пароль' })
    }

    const user = await findUserByLogin(name)
    if (!user) {
      return res.status(401).json({ success: false, error: 'Неверное имя или пароль' })
    }

    const passwordMatches = await bcrypt.compare(password, user.password)
    if (!passwordMatches) {
      return res.status(401).json({ success: false, error: 'Неверное имя или пароль' })
    }

    const token = createToken(user)

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role || 'user',
      },
    })
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return res.status(401).json({ success: false, error: 'Токен не предоставлен' })
    }

    const decoded = jwt.verify(token, JWT_SECRET)
    const user = await findUserById(decoded.id)
    if (!user) {
      return res.status(401).json({ success: false, error: 'Пользователь не найден' })
    }

    return res.json({ success: true, user })
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Недействительный токен' })
  }
})

export default router
