
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { type CreateStudentInput, type Student } from '../schema';

export const createStudent = async (input: CreateStudentInput): Promise<Student> => {
  try {
    // Insert student record
    const result = await db.insert(studentsTable)
      .values({
        student_id: input.student_id,
        full_name: input.full_name,
        class_name: input.class_name,
        batch_year: input.batch_year,
        gender: input.gender,
        address: input.address,
        phone_number: input.phone_number,
        birth_date: input.birth_date ? input.birth_date.toISOString().split('T')[0] : null
      })
      .returning()
      .execute();

    // Convert birth_date string back to Date object for return
    const student = result[0];
    return {
      ...student,
      birth_date: student.birth_date ? new Date(student.birth_date) : null
    };
  } catch (error) {
    console.error('Student creation failed:', error);
    throw error;
  }
};
