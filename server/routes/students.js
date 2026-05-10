import express from 'express'
import { getCollection, getNextNumericId } from '../config/database.js'
import { adminMiddleware } from './auth.js'

const router = express.Router()

function normalizeStudent(student) {
  if (!student) {
    return student
  }

  return {
    id: student.id,
    full_name: student.full_name || '',
    birth_date: student.birth_date || '',
    group_number: student.group_number || '',
    specialty: student.specialty || '',
    email: student.email || '',
    phone: student.phone || '',
    address: student.address || '',
    enrollment_date: student.enrollment_date || '',
    photo: student.photo || '',
    gpa: typeof student.gpa === 'number' ? student.gpa : Number(student.gpa || 0),
    status: student.status || 'учится',
    created_at: student.created_at || null,
    updated_at: student.updated_at || null,
  }
}

function buildStudentUpdate(body) {
  return {
    full_name: body.full_name || '',
    birth_date: body.birth_date || '',
    group_number: body.group_number || '',
    specialty: body.specialty || '',
    email: body.email || '',
    phone: body.phone || '',
    address: body.address || '',
    enrollment_date: body.enrollment_date || '',
    photo: body.photo || '',
    gpa: Number(body.gpa || 0),
    status: body.status || 'учится',
    updated_at: new Date(),
  }
}

router.get('/', async (req, res) => {
  try {
    const students = await getCollection('students')
    const rows = await students.find({}).sort({ full_name: 1 }).toArray()
    const data = rows.map(normalizeStudent)

    res.json({ success: true, rows: data, data, count: data.length })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/status/:status', async (req, res) => {
  try {
    const students = await getCollection('students')
    const rows = await students.find({ status: req.params.status }).sort({ full_name: 1 }).toArray()
    const data = rows.map(normalizeStudent)

    res.json({ success: true, rows: data, data, count: data.length })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const students = await getCollection('students')
    const student = await students.findOne({ id })

    if (!student) {
      return res.status(404).json({ success: false, error: 'Студент не найден' })
    }

    const data = normalizeStudent(student)
    res.json({ success: true, rows: data, data })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/', adminMiddleware, async (req, res) => {
  try {
    const {
      full_name,
      birth_date,
      group_number,
      specialty,
      email,
      phone,
      address,
      enrollment_date,
      photo,
      gpa,
      status,
    } = req.body

    if (!full_name || !birth_date || !group_number || !specialty || !email || !phone || !enrollment_date) {
      return res.status(400).json({ success: false, error: 'Заполните обязательные поля' })
    }

    const students = await getCollection('students')
    const now = new Date()
    const student = {
      id: await getNextNumericId('students'),
      full_name,
      birth_date,
      group_number,
      specialty,
      email,
      phone,
      address: address || '',
      enrollment_date,
      photo: photo || '',
      gpa: Number(gpa || 0),
      status: status || 'учится',
      created_at: now,
      updated_at: now,
    }

    await students.insertOne(student)

    res.status(201).json({
      success: true,
      id: student.id,
      message: 'Студент добавлен',
      data: normalizeStudent(student),
    })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, error: 'Студент с таким email уже существует' })
    }

    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id)
    const students = await getCollection('students')
    const existing = await students.findOne({ id })

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Студент не найден' })
    }

    const update = buildStudentUpdate(req.body)
    await students.updateOne({ id }, { $set: update })

    res.json({
      success: true,
      message: 'Студент обновлён',
      data: normalizeStudent({ ...existing, ...update, id }),
    })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, error: 'Студент с таким email уже существует' })
    }

    res.status(500).json({ success: false, error: error.message })
  }
})

router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id)
    const students = await getCollection('students')
    const result = await students.deleteOne({ id })

    if (!result.deletedCount) {
      return res.status(404).json({ success: false, error: 'Студент не найден' })
    }

    res.json({ success: true, message: 'Студент удалён' })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
