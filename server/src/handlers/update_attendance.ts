
import { db } from '../db';
import { attendanceTable } from '../db/schema';
import { type UpdateAttendanceInput, type Attendance } from '../schema';
import { eq } from 'drizzle-orm';

export const updateAttendance = async (input: UpdateAttendanceInput): Promise<Attendance> => {
  try {
    // Build update object with only provided fields
    const updateData: Partial<{
      status: 'PRESENT' | 'ABSENT' | 'SICK' | 'EXCUSED';
      notes: string | null;
    }> = {};

    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    if (input.notes !== undefined) {
      updateData.notes = input.notes;
    }

    // Update attendance record
    const result = await db
      .update(attendanceTable)
      .set(updateData)
      .where(eq(attendanceTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Attendance record with id ${input.id} not found`);
    }

    // Convert date string back to Date object for return type
    const attendance = result[0];
    return {
      ...attendance,
      attendance_date: new Date(attendance.attendance_date),
      created_at: attendance.created_at,
      updated_at: attendance.updated_at
    };
  } catch (error) {
    console.error('Attendance update failed:', error);
    throw error;
  }
};
