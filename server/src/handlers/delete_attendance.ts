
import { db } from '../db';
import { attendanceTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function deleteAttendance(id: number): Promise<{ success: boolean }> {
  try {
    const result = await db.delete(attendanceTable)
      .where(eq(attendanceTable.id, id))
      .execute();

    return { success: true };
  } catch (error) {
    console.error('Attendance deletion failed:', error);
    throw error;
  }
}
