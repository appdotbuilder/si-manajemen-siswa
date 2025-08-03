
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function deleteStudent(id: number): Promise<{ success: boolean }> {
  try {
    // Soft delete by setting is_active to false
    const result = await db.update(studentsTable)
      .set({ 
        is_active: false,
        updated_at: new Date()
      })
      .where(eq(studentsTable.id, id))
      .returning()
      .execute();

    // Return success based on whether a record was updated
    return { success: result.length > 0 };
  } catch (error) {
    console.error('Student deletion failed:', error);
    throw error;
  }
}
