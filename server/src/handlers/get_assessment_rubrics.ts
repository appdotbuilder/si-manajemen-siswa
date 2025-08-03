
import { db } from '../db';
import { assessmentRubricsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type AssessmentRubric } from '../schema';

export async function getAssessmentRubricsByType(assessmentTypeId: number): Promise<AssessmentRubric[]> {
  try {
    const results = await db.select()
      .from(assessmentRubricsTable)
      .where(eq(assessmentRubricsTable.assessment_type_id, assessmentTypeId))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(rubric => ({
      ...rubric,
      max_score: parseFloat(rubric.max_score),
      min_score: parseFloat(rubric.min_score)
    }));
  } catch (error) {
    console.error('Failed to fetch assessment rubrics:', error);
    throw error;
  }
}
