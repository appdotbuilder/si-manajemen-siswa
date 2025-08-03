
import { db } from '../db';
import { studentAssessmentsTable } from '../db/schema';
import { type StudentAssessment } from '../schema';
import { eq } from 'drizzle-orm';

export async function getStudentAssessmentsByStudent(studentId: number): Promise<StudentAssessment[]> {
  try {
    const results = await db.select()
      .from(studentAssessmentsTable)
      .where(eq(studentAssessmentsTable.student_id, studentId))
      .execute();

    // Convert numeric and date fields back to proper types
    return results.map(assessment => ({
      ...assessment,
      score: parseFloat(assessment.score),
      assessment_date: new Date(assessment.assessment_date)
    }));
  } catch (error) {
    console.error('Failed to fetch student assessments by student:', error);
    throw error;
  }
}

export async function getStudentAssessmentsByRubric(rubricId: number): Promise<StudentAssessment[]> {
  try {
    const results = await db.select()
      .from(studentAssessmentsTable)
      .where(eq(studentAssessmentsTable.assessment_rubric_id, rubricId))
      .execute();

    // Convert numeric and date fields back to proper types
    return results.map(assessment => ({
      ...assessment,
      score: parseFloat(assessment.score),
      assessment_date: new Date(assessment.assessment_date)
    }));
  } catch (error) {
    console.error('Failed to fetch student assessments by rubric:', error);
    throw error;
  }
}
