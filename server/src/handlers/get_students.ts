
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { type Student, type GetStudentsByClassInput } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getAllStudents(): Promise<Student[]> {
  try {
    const results = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.is_active, true))
      .execute();

    // Convert birth_date from string to Date object
    return results.map(student => ({
      ...student,
      birth_date: student.birth_date ? new Date(student.birth_date) : null
    }));
  } catch (error) {
    console.error('Failed to fetch all students:', error);
    throw error;
  }
}

export async function getStudentsByClass(input: GetStudentsByClassInput): Promise<Student[]> {
  try {
    const results = await db.select()
      .from(studentsTable)
      .where(
        and(
          eq(studentsTable.class_name, input.class_name),
          eq(studentsTable.batch_year, input.batch_year),
          eq(studentsTable.is_active, true)
        )
      )
      .execute();

    // Convert birth_date from string to Date object
    return results.map(student => ({
      ...student,
      birth_date: student.birth_date ? new Date(student.birth_date) : null
    }));
  } catch (error) {
    console.error('Failed to fetch students by class:', error);
    throw error;
  }
}

export async function getStudentById(id: number): Promise<Student | null> {
  try {
    const results = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const student = results[0];
    // Convert birth_date from string to Date object
    return {
      ...student,
      birth_date: student.birth_date ? new Date(student.birth_date) : null
    };
  } catch (error) {
    console.error('Failed to fetch student by ID:', error);
    throw error;
  }
}
