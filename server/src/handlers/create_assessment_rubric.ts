
import { db } from '../db';
import { assessmentRubricsTable, assessmentTypesTable } from '../db/schema';
import { type CreateAssessmentRubricInput, type AssessmentRubric } from '../schema';
import { eq } from 'drizzle-orm';

export const createAssessmentRubric = async (input: CreateAssessmentRubricInput): Promise<AssessmentRubric> => {
  try {
    // Verify that the assessment type exists
    const assessmentType = await db.select()
      .from(assessmentTypesTable)
      .where(eq(assessmentTypesTable.id, input.assessment_type_id))
      .execute();

    if (assessmentType.length === 0) {
      throw new Error(`Assessment type with id ${input.assessment_type_id} not found`);
    }

    // Insert assessment rubric record
    const result = await db.insert(assessmentRubricsTable)
      .values({
        assessment_type_id: input.assessment_type_id,
        criteria_name: input.criteria_name,
        description: input.description,
        max_score: input.max_score.toString(), // Convert number to string for numeric column
        min_score: input.min_score.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const rubric = result[0];
    return {
      ...rubric,
      max_score: parseFloat(rubric.max_score), // Convert string back to number
      min_score: parseFloat(rubric.min_score) // Convert string back to number
    };
  } catch (error) {
    console.error('Assessment rubric creation failed:', error);
    throw error;
  }
};
