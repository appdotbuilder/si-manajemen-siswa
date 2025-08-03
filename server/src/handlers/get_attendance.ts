
import { db } from '../db';
import { attendanceTable, studentsTable } from '../db/schema';
import { type Attendance, type GetAttendanceByDateRangeInput } from '../schema';
import { eq, and, gte, lte, SQL } from 'drizzle-orm';

export async function getAttendanceByDateRange(input: GetAttendanceByDateRangeInput): Promise<Attendance[]> {
  try {
    // Convert dates to strings for comparison with date columns
    const startDateStr = input.start_date.toISOString().split('T')[0];
    const endDateStr = input.end_date.toISOString().split('T')[0];
    
    const conditions: SQL<unknown>[] = [];
    
    // Always apply date range filter
    conditions.push(gte(attendanceTable.attendance_date, startDateStr));
    conditions.push(lte(attendanceTable.attendance_date, endDateStr));
    
    // Apply class and batch year filters if provided
    if (input.class_name && input.batch_year) {
      // Join with students table to filter by class and batch
      const results = await db.select()
        .from(attendanceTable)
        .innerJoin(
          studentsTable,
          eq(attendanceTable.student_id, studentsTable.id)
        )
        .where(
          and(
            ...conditions,
            eq(studentsTable.class_name, input.class_name),
            eq(studentsTable.batch_year, input.batch_year)
          )
        )
        .execute();
      
      // Handle joined result structure and convert date strings back to Date objects
      return results.map(result => ({
        ...(result as any).attendance,
        attendance_date: new Date((result as any).attendance.attendance_date)
      }));
    } else {
      // Query without join
      const results = await db.select()
        .from(attendanceTable)
        .where(and(...conditions))
        .execute();
      
      // Convert date strings back to Date objects
      return results.map(result => ({
        ...result,
        attendance_date: new Date(result.attendance_date)
      }));
    }
  } catch (error) {
    console.error('Get attendance by date range failed:', error);
    throw error;
  }
}

export async function getAttendanceByStudent(studentId: number, startDate: Date, endDate: Date): Promise<Attendance[]> {
  try {
    // Convert dates to strings for comparison with date columns
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    const results = await db.select()
      .from(attendanceTable)
      .where(
        and(
          eq(attendanceTable.student_id, studentId),
          gte(attendanceTable.attendance_date, startDateStr),
          lte(attendanceTable.attendance_date, endDateStr)
        )
      )
      .execute();
    
    // Convert date strings back to Date objects
    return results.map(result => ({
      ...result,
      attendance_date: new Date(result.attendance_date)
    }));
  } catch (error) {
    console.error('Get attendance by student failed:', error);
    throw error;
  }
}
