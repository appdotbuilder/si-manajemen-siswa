
import { serial, text, pgTable, timestamp, integer, boolean, date, numeric, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const genderEnum = pgEnum('gender', ['MALE', 'FEMALE']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['PRESENT', 'ABSENT', 'SICK', 'EXCUSED']);
export const teacherRoleEnum = pgEnum('teacher_role', ['ADMIN', 'TEACHER', 'HEAD_TEACHER']);

// Teachers table
export const teachersTable = pgTable('teachers', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  full_name: text('full_name').notNull(),
  email: text('email'),
  role: teacherRoleEnum('role').notNull().default('TEACHER'),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Students table
export const studentsTable = pgTable('students', {
  id: serial('id').primaryKey(),
  student_id: text('student_id'),
  full_name: text('full_name').notNull(),
  class_name: text('class_name').notNull(),
  batch_year: integer('batch_year').notNull(),
  gender: genderEnum('gender').notNull(),
  address: text('address'),
  phone_number: text('phone_number'),
  birth_date: date('birth_date'),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Attendance table
export const attendanceTable = pgTable('attendance', {
  id: serial('id').primaryKey(),
  student_id: integer('student_id').notNull().references(() => studentsTable.id),
  attendance_date: date('attendance_date').notNull(),
  status: attendanceStatusEnum('status').notNull(),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Daily Journal table
export const dailyJournalsTable = pgTable('daily_journals', {
  id: serial('id').primaryKey(),
  class_name: text('class_name').notNull(),
  batch_year: integer('batch_year').notNull(),
  journal_date: date('journal_date').notNull(),
  material_topic: text('material_topic').notNull(),
  content: text('content').notNull(),
  teacher_id: integer('teacher_id').notNull().references(() => teachersTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Learning Materials table
export const learningMaterialsTable = pgTable('learning_materials', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  class_name: text('class_name').notNull(),
  batch_year: integer('batch_year').notNull(),
  content: text('content').notNull(),
  file_url: text('file_url'),
  created_by: integer('created_by').notNull().references(() => teachersTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Assessment Types table
export const assessmentTypesTable = pgTable('assessment_types', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  class_name: text('class_name').notNull(),
  batch_year: integer('batch_year').notNull(),
  weight_percentage: numeric('weight_percentage', { precision: 5, scale: 2 }).notNull(),
  created_by: integer('created_by').notNull().references(() => teachersTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Assessment Rubrics table
export const assessmentRubricsTable = pgTable('assessment_rubrics', {
  id: serial('id').primaryKey(),
  assessment_type_id: integer('assessment_type_id').notNull().references(() => assessmentTypesTable.id),
  criteria_name: text('criteria_name').notNull(),
  description: text('description'),
  max_score: numeric('max_score', { precision: 5, scale: 2 }).notNull(),
  min_score: numeric('min_score', { precision: 5, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Student Assessments table
export const studentAssessmentsTable = pgTable('student_assessments', {
  id: serial('id').primaryKey(),
  student_id: integer('student_id').notNull().references(() => studentsTable.id),
  assessment_rubric_id: integer('assessment_rubric_id').notNull().references(() => assessmentRubricsTable.id),
  score: numeric('score', { precision: 5, scale: 2 }).notNull(),
  notes: text('notes'),
  assessed_by: integer('assessed_by').notNull().references(() => teachersTable.id),
  assessment_date: date('assessment_date').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const teachersRelations = relations(teachersTable, ({ many }) => ({
  dailyJournals: many(dailyJournalsTable),
  learningMaterials: many(learningMaterialsTable),
  assessmentTypes: many(assessmentTypesTable),
  studentAssessments: many(studentAssessmentsTable)
}));

export const studentsRelations = relations(studentsTable, ({ many }) => ({
  attendance: many(attendanceTable),
  assessments: many(studentAssessmentsTable)
}));

export const attendanceRelations = relations(attendanceTable, ({ one }) => ({
  student: one(studentsTable, {
    fields: [attendanceTable.student_id],
    references: [studentsTable.id]
  })
}));

export const dailyJournalsRelations = relations(dailyJournalsTable, ({ one }) => ({
  teacher: one(teachersTable, {
    fields: [dailyJournalsTable.teacher_id],
    references: [teachersTable.id]
  })
}));

export const learningMaterialsRelations = relations(learningMaterialsTable, ({ one }) => ({
  createdBy: one(teachersTable, {
    fields: [learningMaterialsTable.created_by],
    references: [teachersTable.id]
  })
}));

export const assessmentTypesRelations = relations(assessmentTypesTable, ({ one, many }) => ({
  createdBy: one(teachersTable, {
    fields: [assessmentTypesTable.created_by],
    references: [teachersTable.id]
  }),
  rubrics: many(assessmentRubricsTable)
}));

export const assessmentRubricsRelations = relations(assessmentRubricsTable, ({ one, many }) => ({
  assessmentType: one(assessmentTypesTable, {
    fields: [assessmentRubricsTable.assessment_type_id],
    references: [assessmentTypesTable.id]
  }),
  studentAssessments: many(studentAssessmentsTable)
}));

export const studentAssessmentsRelations = relations(studentAssessmentsTable, ({ one }) => ({
  student: one(studentsTable, {
    fields: [studentAssessmentsTable.student_id],
    references: [studentsTable.id]
  }),
  assessmentRubric: one(assessmentRubricsTable, {
    fields: [studentAssessmentsTable.assessment_rubric_id],
    references: [assessmentRubricsTable.id]
  }),
  assessedBy: one(teachersTable, {
    fields: [studentAssessmentsTable.assessed_by],
    references: [teachersTable.id]
  })
}));

// Export all tables for relation queries
export const tables = {
  teachers: teachersTable,
  students: studentsTable,
  attendance: attendanceTable,
  dailyJournals: dailyJournalsTable,
  learningMaterials: learningMaterialsTable,
  assessmentTypes: assessmentTypesTable,
  assessmentRubrics: assessmentRubricsTable,
  studentAssessments: studentAssessmentsTable
};
