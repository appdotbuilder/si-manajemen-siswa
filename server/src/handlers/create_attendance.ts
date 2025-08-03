
import { db } from '../db';
import { attendanceTable, studentsTable } from '../db/schema';
import { type CreateAttendanceInput, type Attendance } from '../schema';
import { eq, inArray } from 'drizzle-orm';

export async function createAttendance(input: CreateAttendanceInput): Promise<Attendance> {
  try {
    // Verify student exists
    const student = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, input.student_id))
      .execute();

    if (student.length === 0) {
      throw new Error(`Student with id ${input.student_id} not found`);
    }

    // Convert Date to string for database storage (YYYY-MM-DD format)
    const attendanceDateString = input.attendance_date.toISOString().split('T')[0];

    // Insert attendance record
    const result = await db.insert(attendanceTable)
      .values({
        student_id: input.student_id,
        attendance_date: attendanceDateString,
        status: input.status,
        notes: input.notes
      })
      .returning()
      .execute();

    // Convert date string back to Date object for return
    const attendance = result[0];
    return {
      ...attendance,
      attendance_date: new Date(attendance.attendance_date)
    };
  } catch (error) {
    console.error('Attendance creation failed:', error);
    throw error;
  }
}

export async function createBulkAttendance(inputs: CreateAttendanceInput[]): Promise<Attendance[]> {
  try {
    if (inputs.length === 0) {
      return [];
    }

    // Verify all students exist
    const studentIds = [...new Set(inputs.map(input => input.student_id))];
    const students = await db.select()
      .from(studentsTable)
      .where(inArray(studentsTable.id, studentIds))
      .execute();

    // Check all student IDs exist
    const existingStudentIds = new Set(students.map(s => s.id));
    const missingStudentIds = studentIds.filter(id => !existingStudentIds.has(id));
    
    if (missingStudentIds.length > 0) {
      throw new Error(`Students with ids ${missingStudentIds.join(', ')} not found`);
    }

    // Convert Date objects to strings and prepare values for insertion
    const values = inputs.map(input => ({
      student_id: input.student_id,
      attendance_date: input.attendance_date.toISOString().split('T')[0],
      status: input.status,
      notes: input.notes
    }));

    const results = await db.insert(attendanceTable)
      .values(values)
      .returning()
      .execute();

    // Convert date strings back to Date objects for return
    return results.map(attendance => ({
      ...attendance,
      attendance_date: new Date(attendance.attendance_date)
    }));
  } catch (error) {
    console.error('Bulk attendance creation failed:', error);
    throw error;
  }
}
