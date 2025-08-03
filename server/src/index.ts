
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  teacherLoginInputSchema,
  createTeacherInputSchema,
  createStudentInputSchema,
  updateStudentInputSchema,
  getStudentsByClassInputSchema,
  createAttendanceInputSchema,
  updateAttendanceInputSchema,
  getAttendanceByDateRangeInputSchema,
  createDailyJournalInputSchema,
  createLearningMaterialInputSchema,
  createAssessmentTypeInputSchema,
  createAssessmentRubricInputSchema,
  createStudentAssessmentInputSchema
} from './schema';

// Import handlers
import { loginTeacher } from './handlers/auth_login';
import { createTeacher } from './handlers/create_teacher';
import { createStudent } from './handlers/create_student';
import { getAllStudents, getStudentsByClass, getStudentById } from './handlers/get_students';
import { updateStudent } from './handlers/update_student';
import { deleteStudent } from './handlers/delete_student';
import { createAttendance, createBulkAttendance } from './handlers/create_attendance';
import { getAttendanceByDateRange, getAttendanceByStudent } from './handlers/get_attendance';
import { updateAttendance } from './handlers/update_attendance';
import { deleteAttendance } from './handlers/delete_attendance';
import { createDailyJournal } from './handlers/create_daily_journal';
import { getDailyJournalsByClass, getDailyJournalById } from './handlers/get_daily_journals';
import { createLearningMaterial } from './handlers/create_learning_material';
import { getLearningMaterialsByClass, getAllLearningMaterials } from './handlers/get_learning_materials';
import { createAssessmentType } from './handlers/create_assessment_type';
import { getAssessmentTypesByClass } from './handlers/get_assessment_types';
import { createAssessmentRubric } from './handlers/create_assessment_rubric';
import { getAssessmentRubricsByType } from './handlers/get_assessment_rubrics';
import { createStudentAssessment } from './handlers/create_student_assessment';
import { getStudentAssessmentsByStudent, getStudentAssessmentsByRubric } from './handlers/get_student_assessments';
import { exportAttendanceToExcel, importAttendanceFromExcel } from './handlers/export_attendance';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Authentication
  loginTeacher: publicProcedure
    .input(teacherLoginInputSchema)
    .mutation(({ input }) => loginTeacher(input)),

  // Teacher Management
  createTeacher: publicProcedure
    .input(createTeacherInputSchema)
    .mutation(({ input }) => createTeacher(input)),

  // Student Management
  createStudent: publicProcedure
    .input(createStudentInputSchema)
    .mutation(({ input }) => createStudent(input)),
  
  getAllStudents: publicProcedure
    .query(() => getAllStudents()),
  
  getStudentsByClass: publicProcedure
    .input(getStudentsByClassInputSchema)
    .query(({ input }) => getStudentsByClass(input)),
  
  getStudentById: publicProcedure
    .input(z.number())
    .query(({ input }) => getStudentById(input)),
  
  updateStudent: publicProcedure
    .input(updateStudentInputSchema)
    .mutation(({ input }) => updateStudent(input)),
  
  deleteStudent: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deleteStudent(input)),

  // Attendance Management
  createAttendance: publicProcedure
    .input(createAttendanceInputSchema)
    .mutation(({ input }) => createAttendance(input)),
  
  createBulkAttendance: publicProcedure
    .input(z.array(createAttendanceInputSchema))
    .mutation(({ input }) => createBulkAttendance(input)),
  
  getAttendanceByDateRange: publicProcedure
    .input(getAttendanceByDateRangeInputSchema)
    .query(({ input }) => getAttendanceByDateRange(input)),
  
  getAttendanceByStudent: publicProcedure
    .input(z.object({
      studentId: z.number(),
      startDate: z.coerce.date(),
      endDate: z.coerce.date()
    }))
    .query(({ input }) => getAttendanceByStudent(input.studentId, input.startDate, input.endDate)),
  
  updateAttendance: publicProcedure
    .input(updateAttendanceInputSchema)
    .mutation(({ input }) => updateAttendance(input)),
  
  deleteAttendance: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deleteAttendance(input)),

  // Daily Journal Management
  createDailyJournal: publicProcedure
    .input(createDailyJournalInputSchema)
    .mutation(({ input }) => createDailyJournal(input)),
  
  getDailyJournalsByClass: publicProcedure
    .input(z.object({
      className: z.string(),
      batchYear: z.number().int()
    }))
    .query(({ input }) => getDailyJournalsByClass(input.className, input.batchYear)),
  
  getDailyJournalById: publicProcedure
    .input(z.number())
    .query(({ input }) => getDailyJournalById(input)),

  // Learning Material Management
  createLearningMaterial: publicProcedure
    .input(createLearningMaterialInputSchema)
    .mutation(({ input }) => createLearningMaterial(input)),
  
  getLearningMaterialsByClass: publicProcedure
    .input(z.object({
      className: z.string(),
      batchYear: z.number().int()
    }))
    .query(({ input }) => getLearningMaterialsByClass(input.className, input.batchYear)),
  
  getAllLearningMaterials: publicProcedure
    .query(() => getAllLearningMaterials()),

  // Assessment Type Management
  createAssessmentType: publicProcedure
    .input(createAssessmentTypeInputSchema)
    .mutation(({ input }) => createAssessmentType(input)),
  
  getAssessmentTypesByClass: publicProcedure
    .input(z.object({
      className: z.string(),
      batchYear: z.number().int()
    }))
    .query(({ input }) => getAssessmentTypesByClass(input.className, input.batchYear)),

  // Assessment Rubric Management
  createAssessmentRubric: publicProcedure
    .input(createAssessmentRubricInputSchema)
    .mutation(({ input }) => createAssessmentRubric(input)),
  
  getAssessmentRubricsByType: publicProcedure
    .input(z.number())
    .query(({ input }) => getAssessmentRubricsByType(input)),

  // Student Assessment Management
  createStudentAssessment: publicProcedure
    .input(createStudentAssessmentInputSchema)
    .mutation(({ input }) => createStudentAssessment(input)),
  
  getStudentAssessmentsByStudent: publicProcedure
    .input(z.number())
    .query(({ input }) => getStudentAssessmentsByStudent(input)),
  
  getStudentAssessmentsByRubric: publicProcedure
    .input(z.number())
    .query(({ input }) => getStudentAssessmentsByRubric(input)),

  // Export/Import
  exportAttendanceToExcel: publicProcedure
    .input(z.object({
      className: z.string().optional(),
      batchYear: z.number().int().optional(),
      startDate: z.coerce.date().optional(),
      endDate: z.coerce.date().optional()
    }))
    .mutation(({ input }) => exportAttendanceToExcel(input.className, input.batchYear, input.startDate, input.endDate)),
  
  importAttendanceFromExcel: publicProcedure
    .input(z.object({
      fileUrl: z.string()
    }))
    .mutation(({ input }) => importAttendanceFromExcel(input.fileUrl)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();
