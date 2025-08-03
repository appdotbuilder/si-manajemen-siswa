
import { db } from '../db';
import { learningMaterialsTable } from '../db/schema';
import { type LearningMaterial } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getLearningMaterialsByClass(className: string, batchYear: number): Promise<LearningMaterial[]> {
  try {
    const results = await db.select()
      .from(learningMaterialsTable)
      .where(and(
        eq(learningMaterialsTable.class_name, className),
        eq(learningMaterialsTable.batch_year, batchYear)
      ))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(material => ({
      ...material,
      // No numeric fields in learning materials, so no conversion needed
    }));
  } catch (error) {
    console.error('Failed to fetch learning materials by class:', error);
    throw error;
  }
}

export async function getAllLearningMaterials(): Promise<LearningMaterial[]> {
  try {
    const results = await db.select()
      .from(learningMaterialsTable)
      .execute();

    // Convert numeric fields back to numbers
    return results.map(material => ({
      ...material,
      // No numeric fields in learning materials, so no conversion needed
    }));
  } catch (error) {
    console.error('Failed to fetch all learning materials:', error);
    throw error;
  }
}
