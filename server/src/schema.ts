
import { z } from 'zod';

// Enums
export const genderEnum = z.enum(['MALE', 'FEMALE']);
export const attendanceStatusEnum = z.enum(['PRESENT', 'ABSENT', 'SICK', 'EXCUSED']);
export const teacherRoleEnum = z.enum(['ADMIN', 'TEACHER', 'HEAD_TEACHER']);

// Teacher schemas
export const teacherSchema = z.object({
  id: z.number(),
  username: z.string(),
  password_hash: z.string(),
  full_name: z.string(),
  email: z.string().email().nullable(),
  role: teacherRoleEnum,
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Teacher = z.infer<typeof teacherSchema>;

export const teacherLoginInputSchema = z.object({
  username: z.string(),
  password: z.string()
});

export type TeacherLoginInput = z.infer<typeof teacherLoginInputSchema>;

export const createTeacherInputSchema = z.object({
  username: z.string(),
  password: z.string(),
  full_name: z.string(),
  email: z.string().email().nullable(),
  role: teacherRoleEnum
});

export type CreateTeacherInput = z.infer<typeof createTeacherInputSchema>;

// Student schemas
export const studentSchema = z.object({
  id: z.number(),
  student_id: z.string().nullable(),
  full_name: z.string(),
  class_name: z.string(),
  batch_year: z.number().int(),
  gender: genderEnum,
  address: z.string().nullable(),
  phone_number: z.string().nullable(),
  birth_date: z.coerce.date().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Student = z.infer<typeof studentSchema>;

export const createStudentInputSchema = z.object({
  student_id: z.string().nullable(),
  full_name: z.string(),
  class_name: z.string(),
  batch_year: z.number().int(),
  gender: genderEnum,
  address: z.string().nullable(),
  phone_number: z.string().nullable(),
  birth_date: z.coerce.date().nullable()
});

export type CreateStudentInput = z.infer<typeof createStudentInputSchema>;

export const updateStudentInputSchema = z.object({
  id: z.number(),
  student_id: z.string().nullable().optional(),
  full_name: z.string().optional(),
  class_name: z.string().optional(),
  batch_year: z.number().int().optional(),
  gender: genderEnum.optional(),
  address: z.string().nullable().optional(),
  phone_number: z.string().nullable().optional(),
  birth_date: z.coerce.date().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateStudentInput = z.infer<typeof updateStudentInputSchema>;

// Attendance schemas
export const attendanceSchema = z.object({
  id: z.number(),
  student_id: z.number(),
  attendance_date: z.coerce.date(),
  status: attendanceStatusEnum,
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Attendance = z.infer<typeof attendanceSchema>;

export const createAttendanceInputSchema = z.object({
  student_id: z.number(),
  attendance_date: z.coerce.date(),
  status: attendanceStatusEnum,
  notes: z.string().nullable()
});

export type CreateAttendanceInput = z.infer<typeof createAttendanceInputSchema>;

export const updateAttendanceInputSchema = z.object({
  id: z.number(),
  status: attendanceStatusEnum.optional(),
  notes: z.string().nullable().optional()
});

export type UpdateAttendanceInput = z.infer<typeof updateAttendanceInputSchema>;

// Daily Journal schemas
export const dailyJournalSchema = z.object({
  id: z.number(),
  class_name: z.string(),
  batch_year: z.number().int(),
  journal_date: z.coerce.date(),
  material_topic: z.string(),
  content: z.string(),
  teacher_id: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type DailyJournal = z.infer<typeof dailyJournalSchema>;

export const createDailyJournalInputSchema = z.object({
  class_name: z.string(),
  batch_year: z.number().int(),
  journal_date: z.coerce.date(),
  material_topic: z.string(),
  content: z.string(),
  teacher_id: z.number()
});

export type CreateDailyJournalInput = z.infer<typeof createDailyJournalInputSchema>;

// Learning Material schemas
export const learningMaterialSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  class_name: z.string(),
  batch_year: z.number().int(),
  content: z.string(),
  file_url: z.string().nullable(),
  created_by: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type LearningMaterial = z.infer<typeof learningMaterialSchema>;

export const createLearningMaterialInputSchema = z.object({
  title: z.string(),
  description: z.string().nullable(),
  class_name: z.string(),
  batch_year: z.number().int(),
  content: z.string(),
  file_url: z.string().nullable(),
  created_by: z.number()
});

export type CreateLearningMaterialInput = z.infer<typeof createLearningMaterialInputSchema>;

// Assessment Type schemas
export const assessmentTypeSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  class_name: z.string(),
  batch_year: z.number().int(),
  weight_percentage: z.number(),
  created_by: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AssessmentType = z.infer<typeof assessmentTypeSchema>;

export const createAssessmentTypeInputSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  class_name: z.string(),
  batch_year: z.number().int(),
  weight_percentage: z.number(),
  created_by: z.number()
});

export type CreateAssessmentTypeInput = z.infer<typeof createAssessmentTypeInputSchema>;

// Assessment Rubric schemas
export const assessmentRubricSchema = z.object({
  id: z.number(),
  assessment_type_id: z.number(),
  criteria_name: z.string(),
  description: z.string().nullable(),
  max_score: z.number(),
  min_score: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AssessmentRubric = z.infer<typeof assessmentRubricSchema>;

export const createAssessmentRubricInputSchema = z.object({
  assessment_type_id: z.number(),
  criteria_name: z.string(),
  description: z.string().nullable(),
  max_score: z.number(),
  min_score: z.number()
});

export type CreateAssessmentRubricInput = z.infer<typeof createAssessmentRubricInputSchema>;

// Student Assessment schemas
export const studentAssessmentSchema = z.object({
  id: z.number(),
  student_id: z.number(),
  assessment_rubric_id: z.number(),
  score: z.number(),
  notes: z.string().nullable(),
  assessed_by: z.number(),
  assessment_date: z.coerce.date(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type StudentAssessment = z.infer<typeof studentAssessmentSchema>;

export const createStudentAssessmentInputSchema = z.object({
  student_id: z.number(),
  assessment_rubric_id: z.number(),
  score: z.number(),
  notes: z.string().nullable(),
  assessed_by: z.number(),
  assessment_date: z.coerce.date()
});

export type CreateStudentAssessmentInput = z.infer<typeof createStudentAssessmentInputSchema>;

// Query schemas
export const getStudentsByClassInputSchema = z.object({
  class_name: z.string(),
  batch_year: z.number().int()
});

export type GetStudentsByClassInput = z.infer<typeof getStudentsByClassInputSchema>;

export const getAttendanceByDateRangeInputSchema = z.object({
  start_date: z.coerce.date(),
  end_date: z.coerce.date(),
  class_name: z.string().optional(),
  batch_year: z.number().int().optional()
});

export type GetAttendanceByDateRangeInput = z.infer<typeof getAttendanceByDateRangeInputSchema>;
