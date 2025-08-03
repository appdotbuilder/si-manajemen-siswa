
import { db } from '../db';
import { assessmentTypesTable } from '../db/schema';
import { type AssessmentType } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getAssessmentTypesByClass(className: string, batchYear: number): Promise<AssessmentType[]> {
  try {
    const results = await db.select()
      .from(assessmentTypesTable)
      .where(and(
        eq(assessmentTypesTable.class_name, className),
        eq(assessmentTypesTable.batch_year, batchYear)
      ))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(assessmentType => ({
      ...assessmentType,
      weight_percentage: parseFloat(assessmentType.weight_percentage)
    }));
  } catch (error) {
    console.error('Failed to fetch assessment types:', error);
    throw error;
  }
}
