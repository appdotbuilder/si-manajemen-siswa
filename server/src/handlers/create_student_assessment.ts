
import { db } from '../db';
import { studentAssessmentsTable, studentsTable, assessmentRubricsTable, teachersTable } from '../db/schema';
import { type CreateStudentAssessmentInput, type StudentAssessment } from '../schema';
import { eq } from 'drizzle-orm';

export const createStudentAssessment = async (input: CreateStudentAssessmentInput): Promise<StudentAssessment> => {
  try {
    // Validate that student exists
    const student = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, input.student_id))
      .execute();
    
    if (student.length === 0) {
      throw new Error(`Student with id ${input.student_id} not found`);
    }

    // Validate that assessment rubric exists
    const rubric = await db.select()
      .from(assessmentRubricsTable)
      .where(eq(assessmentRubricsTable.id, input.assessment_rubric_id))
      .execute();
    
    if (rubric.length === 0) {
      throw new Error(`Assessment rubric with id ${input.assessment_rubric_id} not found`);
    }

    // Validate that teacher exists
    const teacher = await db.select()
      .from(teachersTable)
      .where(eq(teachersTable.id, input.assessed_by))
      .execute();
    
    if (teacher.length === 0) {
      throw new Error(`Teacher with id ${input.assessed_by} not found`);
    }

    // Insert student assessment record
    const result = await db.insert(studentAssessmentsTable)
      .values({
        student_id: input.student_id,
        assessment_rubric_id: input.assessment_rubric_id,
        score: input.score.toString(), // Convert number to string for numeric column
        notes: input.notes,
        assessed_by: input.assessed_by,
        assessment_date: input.assessment_date.toISOString().split('T')[0] // Convert Date to YYYY-MM-DD string
      })
      .returning()
      .execute();

    // Convert numeric and date fields back to proper types before returning
    const assessment = result[0];
    return {
      ...assessment,
      score: parseFloat(assessment.score), // Convert string back to number
      assessment_date: new Date(assessment.assessment_date) // Convert string back to Date
    };
  } catch (error) {
    console.error('Student assessment creation failed:', error);
    throw error;
  }
};
