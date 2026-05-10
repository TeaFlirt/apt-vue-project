import express from 'express'
import { getCollection, getNextNumericId } from '../config/database.js'
import { adminMiddleware } from './auth.js'

const router = express.Router()

function normalizeTeacher(teacher) {
  if (!teacher) {
    return teacher
  }

  return {
    id: teacher.id,
    full_name: teacher.full_name || '',
    birth_date: teacher.birth_date || '',
    department: teacher.department || '',
    position: teacher.position || '',
    email: teacher.email || '',
    phone: teacher.phone || '',
    office: teacher.office || '',
    hire_date: teacher.hire_date || '',
    photo: teacher.photo || '',
    subjects: teacher.subjects || '',
    degree: teacher.degree || '',
    experience_years: Number(teacher.experience_years || 0),
    created_at: teacher.created_at || null,
    updated_at: teacher.updated_at || null,
  }
}

function buildTeacherUpdate(body) {
  return {
    full_name: body.full_name || '',
    birth_date: body.birth_date || '',
    department: body.department || '',
    position: body.position || '',
    email: body.email || '',
    phone: body.phone || '',
    office: body.office || '',
    hire_date: body.hire_date || '',
    photo: body.photo || '',
    subjects: body.subjects || '',
    degree: body.degree || '',
    experience_years: Number(body.experience_years || 0),
    updated_at: new Date(),
  }
}

router.get('/', async (req, res) => {
  try {
    const teachers = await getCollection('teachers')
    const rows = await teachers.find({}).sort({ full_name: 1 }).toArray()
    const data = rows.map(normalizeTeacher)

    res.json({ success: true, rows: data, data, count: data.length })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/department/:department', async (req, res) => {
  try {
    const teachers = await getCollection('teachers')
    const rows = await teachers.find({ department: req.params.department }).sort({ full_name: 1 }).toArray()
    const data = rows.map(normalizeTeacher)

    res.json({ success: true, rows: data, data, count: data.length })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/search/:query', async (req, res) => {
  try {
    const query = req.params.query
    const teachers = await getCollection('teachers')
    const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    const rows = await teachers
      .find({
        $or: [
          { full_name: regex },
          { department: regex },
          { subjects: regex },
        ],
      })
      .sort({ full_name: 1 })
      .toArray()
    const data = rows.map(normalizeTeacher)

    res.json({ success: true, rows: data, data, count: data.length })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/stats/by-department', async (req, res) => {
  try {
    const teachers = await getCollection('teachers')
    const rows = await teachers
      .aggregate([
        {
          $group: {
            _id: '$department',
            teacher_count: { $sum: 1 },
            avg_experience: { $avg: '$experience_years' },
          },
        },
        {
          $project: {
            _id: 0,
            department: '$_id',
            teacher_count: 1,
            avg_experience: { $round: ['$avg_experience', 4] },
          },
        },
        { $sort: { teacher_count: -1, department: 1 } },
      ])
      .toArray()

    res.json({ success: true, data: rows, rows, count: rows.length })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const teachers = await getCollection('teachers')
    const teacher = await teachers.findOne({ id })

    if (!teacher) {
      return res.status(404).json({ success: false, error: 'Преподаватель не найден' })
    }

    const data = normalizeTeacher(teacher)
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
      department,
      position,
      email,
      phone,
      office,
      hire_date,
      photo,
      subjects,
      degree,
      experience_years,
    } = req.body

    if (!full_name || !birth_date || !department || !position || !email || !phone || !hire_date) {
      return res.status(400).json({ success: false, error: 'Заполните все обязательные поля' })
    }

    const teachers = await getCollection('teachers')
    const now = new Date()
    const teacher = {
      id: await getNextNumericId('teachers'),
      full_name,
      birth_date,
      department,
      position,
      email,
      phone,
      office: office || '',
      hire_date,
      photo: photo || '',
      subjects: subjects || '',
      degree: degree || '',
      experience_years: Number(experience_years || 0),
      created_at: now,
      updated_at: now,
    }

    await teachers.insertOne(teacher)

    res.status(201).json({
      success: true,
      id: teacher.id,
      message: 'Преподаватель добавлен',
      user: req.user,
      data: normalizeTeacher(teacher),
    })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, error: 'Преподаватель с таким email уже существует' })
    }

    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id)
    const teachers = await getCollection('teachers')
    const existing = await teachers.findOne({ id })

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Преподаватель не найден' })
    }

    const update = buildTeacherUpdate(req.body)
    await teachers.updateOne({ id }, { $set: update })

    res.json({
      success: true,
      message: 'Преподаватель обновлён',
      user: req.user,
      data: normalizeTeacher({ ...existing, ...update, id }),
    })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, error: 'Преподаватель с таким email уже существует' })
    }

    res.status(500).json({ success: false, error: error.message })
  }
})

router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id)
    const teachers = await getCollection('teachers')
    const result = await teachers.deleteOne({ id })

    if (!result.deletedCount) {
      return res.status(404).json({ success: false, error: 'Преподаватель не найден' })
    }

    res.json({ success: true, message: 'Преподаватель удалён', user: req.user })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
