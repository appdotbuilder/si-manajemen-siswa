
import { db } from '../db';
import { assessmentTypesTable } from '../db/schema';
import { type CreateAssessmentTypeInput, type AssessmentType } from '../schema';

export const createAssessmentType = async (input: CreateAssessmentTypeInput): Promise<AssessmentType> => {
  try {
    // Insert assessment type record
    const result = await db.insert(assessmentTypesTable)
      .values({
        name: input.name,
        description: input.description,
        class_name: input.class_name,
        batch_year: input.batch_year,
        weight_percentage: input.weight_percentage.toString(), // Convert number to string for numeric column
        created_by: input.created_by
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const assessmentType = result[0];
    return {
      ...assessmentType,
      weight_percentage: parseFloat(assessmentType.weight_percentage) // Convert string back to number
    };
  } catch (error) {
    console.error('Assessment type creation failed:', error);
    throw error;
  }
};
