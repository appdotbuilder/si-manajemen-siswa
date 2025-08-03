
import { db } from '../db';
import { learningMaterialsTable } from '../db/schema';
import { type CreateLearningMaterialInput, type LearningMaterial } from '../schema';

export const createLearningMaterial = async (input: CreateLearningMaterialInput): Promise<LearningMaterial> => {
  try {
    // Insert learning material record
    const result = await db.insert(learningMaterialsTable)
      .values({
        title: input.title,
        description: input.description,
        class_name: input.class_name,
        batch_year: input.batch_year,
        content: input.content,
        file_url: input.file_url,
        created_by: input.created_by
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Learning material creation failed:', error);
    throw error;
  }
};
