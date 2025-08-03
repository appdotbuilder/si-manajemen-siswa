
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { type UpdateStudentInput, type Student } from '../schema';
import { eq } from 'drizzle-orm';

export const updateStudent = async (input: UpdateStudentInput): Promise<Student> => {
  try {
    // First verify the student exists
    const existingStudent = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, input.id))
      .execute();

    if (existingStudent.length === 0) {
      throw new Error(`Student with id ${input.id} not found`);
    }

    // Build the update object with only provided fields
    const updateData: Partial<typeof studentsTable.$inferInsert> = {};
    
    if (input.student_id !== undefined) updateData.student_id = input.student_id;
    if (input.full_name !== undefined) updateData.full_name = input.full_name;
    if (input.class_name !== undefined) updateData.class_name = input.class_name;
    if (input.batch_year !== undefined) updateData.batch_year = input.batch_year;
    if (input.gender !== undefined) updateData.gender = input.gender;
    if (input.address !== undefined) updateData.address = input.address;
    if (input.phone_number !== undefined) updateData.phone_number = input.phone_number;
    if (input.birth_date !== undefined) {
      // Convert Date to string format for date column
      updateData.birth_date = input.birth_date ? input.birth_date.toISOString().split('T')[0] : null;
    }
    if (input.is_active !== undefined) updateData.is_active = input.is_active;

    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    // Update the student record
    const result = await db.update(studentsTable)
      .set(updateData)
      .where(eq(studentsTable.id, input.id))
      .returning()
      .execute();

    // Convert date string back to Date object for return
    const updatedStudent = result[0];
    return {
      ...updatedStudent,
      birth_date: updatedStudent.birth_date ? new Date(updatedStudent.birth_date) : null
    };
  } catch (error) {
    console.error('Student update failed:', error);
    throw error;
  }
};
