import { MongoClient } from 'mongodb'
import bcrypt from 'bcrypt'

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'
const mongoDbName = process.env.MONGODB_DB_NAME || 'music_school'
const mongoClientOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10000,
}

let client
let db
let connectPromise

const seedStudents = [
  {
    id: 1,
    full_name: 'Иванов Алексей Петрович',
    birth_date: '2010-09-17',
    group_number: 'ФП-1',
    specialty: 'Фортепиано',
    email: 'student1@music-school.ru',
    phone: '+7 (900) 714-87-50',
    address: 'г. Ангарск, ул. Лесная, 12',
    enrollment_date: '2024-09-01',
    photo: '/images/students/ivanov.jpg',
    gpa: 4.81,
    status: 'учится',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 2,
    full_name: 'Козлова Мария Андреевна',
    birth_date: '2011-03-05',
    group_number: 'СК-1',
    specialty: 'Скрипка',
    email: 'student2@music-school.ru',
    phone: '+7 (900) 448-85-75',
    address: 'г. Ангарск, ул. Молодёжная, 8',
    enrollment_date: '2023-09-01',
    photo: '/images/students/kozlova.jpg',
    gpa: 4.67,
    status: 'учится',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 3,
    full_name: 'Кузнецов Артём Сергеевич',
    birth_date: '2009-11-22',
    group_number: 'ВК-2',
    specialty: 'Вокал (эстрадный)',
    email: 'student3@music-school.ru',
    phone: '+7 (900) 488-19-84',
    address: 'г. Ангарск, ул. Садовая, 19',
    enrollment_date: '2022-09-01',
    photo: '/images/students/kuznetsov.jpg',
    gpa: 4.52,
    status: 'выпущен',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 4,
    full_name: 'Морозова Дарья Игоревна',
    birth_date: '2012-01-24',
    group_number: 'ГТ-1',
    specialty: 'Гитара (акустическая)',
    email: 'student4@music-school.ru',
    phone: '+7 (900) 311-26-37',
    address: 'г. Ангарск, пр-т Восточный, 44',
    enrollment_date: '2024-09-01',
    photo: '/images/students/morozov.jpg',
    gpa: 4.92,
    status: 'учится',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 5,
    full_name: 'Новикова Софья Дмитриевна',
    birth_date: '2013-06-14',
    group_number: 'ДУ-1',
    specialty: 'Духовые инструменты',
    email: 'student5@music-school.ru',
    phone: '+7 (900) 594-46-38',
    address: 'г. Ангарск, ул. Парковая, 3',
    enrollment_date: '2025-09-01',
    photo: '/images/students/novikova.jpg',
    gpa: 4.78,
    status: 'учится',
    created_at: new Date(),
    updated_at: new Date(),
  },
]

const seedTeachers = [
  {
    id: 1,
    full_name: 'Петров Александр Александрович',
    birth_date: '1985-08-27',
    department: 'Фортепианное отделение',
    position: 'Преподаватель',
    email: 'teacher1@music-school.ru',
    phone: '+7 (999) 264-78-16',
    office: '125',
    hire_date: '2014-05-02',
    photo: '/images/teachers/alekseev.jpg',
    subjects: 'Фортепиано, сольфеджио',
    degree: 'Высшее музыкальное образование',
    experience_years: 11,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 2,
    full_name: 'Смирнова Елена Александровна',
    birth_date: '1975-12-09',
    department: 'Струнные инструменты',
    position: 'Старший преподаватель',
    email: 'teacher2@music-school.ru',
    phone: '+7 (999) 944-16-11',
    office: '108',
    hire_date: '2012-01-20',
    photo: '/images/teachers/borisova.jpg',
    subjects: 'Скрипка, ансамбль',
    degree: 'Кандидат искусствоведения',
    experience_years: 19,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 3,
    full_name: 'Волков Дмитрий Дмитриевич',
    birth_date: '1982-08-23',
    department: 'Духовые и ударные',
    position: 'Доцент',
    email: 'teacher3@music-school.ru',
    phone: '+7 (999) 479-92-86',
    office: '122',
    hire_date: '2018-12-10',
    photo: '/images/teachers/dmitriev.jpg',
    subjects: 'Ударные, оркестр',
    degree: 'Заслуженный артист РФ',
    experience_years: 14,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 4,
    full_name: 'Кузнецова Анна Дмитриевна',
    birth_date: '1981-12-15',
    department: 'Вокальное искусство',
    position: 'Профессор',
    email: 'teacher4@music-school.ru',
    phone: '+7 (999) 953-94-64',
    office: '109',
    hire_date: '2013-10-20',
    photo: '/images/teachers/efimova.jpg',
    subjects: 'Академический вокал',
    degree: 'Лауреат международных конкурсов',
    experience_years: 16,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 5,
    full_name: 'Попова Сергей Сергеевич',
    birth_date: '1986-08-17',
    department: 'Теория музыки',
    position: 'Заведующий отделением',
    email: 'teacher5@music-school.ru',
    phone: '+7 (999) 517-62-62',
    office: '126',
    hire_date: '2022-10-16',
    photo: '/images/teachers/grigorieva.jpg',
    subjects: 'Теория музыки, сольфеджио',
    degree: 'Без учёной степени',
    experience_years: 18,
    created_at: new Date(),
    updated_at: new Date(),
  },
]

const seedUsers = async () => {
  const adminPassword = await bcrypt.hash('admin123', 10)
  const userPassword = await bcrypt.hash('user123', 10)

  return [
    {
      id: 1,
      name: 'admin',
      email: 'admin@tehnikum.local',
      password: adminPassword,
      role: 'admin',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 2,
      name: 'teacher',
      email: 'teacher@music-school.ru',
      password: userPassword,
      role: 'user',
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]
}

async function createIndexes() {
  await Promise.all([
    db.collection('students').createIndex({ id: 1 }, { unique: true }),
    db.collection('students').createIndex({ email: 1 }, { unique: true }),
    db.collection('teachers').createIndex({ id: 1 }, { unique: true }),
    db.collection('teachers').createIndex({ email: 1 }, { unique: true }),
    db.collection('users').createIndex({ id: 1 }, { unique: true }),
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('users').createIndex({ name: 1 }, { unique: true }),
    db.collection('users').createIndex({ username: 1 }, { unique: true, sparse: true }),
  ])
}

async function seedCollectionIfEmpty(name, docsFactory) {
  const collection = db.collection(name)
  const count = await collection.countDocuments()
  if (count > 0) {
    return
  }

  const docs = await docsFactory()
  if (docs.length > 0) {
    await collection.insertMany(docs)
  }
}

async function seedDatabase() {
  await seedCollectionIfEmpty('students', async () => seedStudents)
  await seedCollectionIfEmpty('teachers', async () => seedTeachers)
  await seedCollectionIfEmpty('users', seedUsers)
}

export async function getDb() {
  if (db) {
    return db
  }

  if (!connectPromise) {
    client = new MongoClient(mongoUri, mongoClientOptions)
    connectPromise = client.connect().then(async (connectedClient) => {
      db = connectedClient.db(mongoDbName)
      await createIndexes()
      await seedDatabase()
      return db
    })
  }

  return connectPromise
}

export async function getCollection(name) {
  const database = await getDb()
  return database.collection(name)
}

export async function getNextNumericId(collectionName) {
  const collection = await getCollection(collectionName)
  const doc = await collection.findOne({}, { sort: { id: -1 }, projection: { id: 1 } })
  return doc?.id ? doc.id + 1 : 1
}

export async function testConnection() {
  try {
    const database = await getDb()
    await database.command({ ping: 1 })
    return true
  } catch (error) {
    console.error('[DB] Connection error:', error.message)
    return false
  }
}

export async function closeConnection() {
  if (!client) {
    return
  }

  await client.close()
  client = undefined
  db = undefined
  connectPromise = undefined
}
