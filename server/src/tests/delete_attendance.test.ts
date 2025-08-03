
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { attendanceTable, studentsTable } from '../db/schema';
import { deleteAttendance } from '../handlers/delete_attendance';
import { eq } from 'drizzle-orm';

// Test data - use string dates for database insertion
const testStudent = {
  student_id: 'ST001',
  full_name: 'Test Student',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE' as const,
  address: 'Test Address',
  phone_number: '1234567890',
  birth_date: '2008-01-01'
};

describe('deleteAttendance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an attendance record', async () => {
    // Create prerequisite student
    const studentResult = await db.insert(studentsTable)
      .values(testStudent)
      .returning()
      .execute();
    
    const student = studentResult[0];

    // Create attendance record
    const attendanceResult = await db.insert(attendanceTable)
      .values({
        student_id: student.id,
        attendance_date: '2024-01-15',
        status: 'PRESENT',
        notes: 'Test attendance record'
      })
      .returning()
      .execute();

    const attendance = attendanceResult[0];

    // Delete the attendance record
    const result = await deleteAttendance(attendance.id);

    expect(result.success).toBe(true);

    // Verify record is deleted
    const deletedAttendance = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, attendance.id))
      .execute();

    expect(deletedAttendance).toHaveLength(0);
  });

  it('should succeed even when attendance record does not exist', async () => {
    const nonExistentId = 99999;

    const result = await deleteAttendance(nonExistentId);

    expect(result.success).toBe(true);
  });

  it('should not affect other attendance records', async () => {
    // Create prerequisite student
    const studentResult = await db.insert(studentsTable)
      .values(testStudent)
      .returning()
      .execute();
    
    const student = studentResult[0];

    // Create two attendance records
    const attendance1Result = await db.insert(attendanceTable)
      .values({
        student_id: student.id,
        attendance_date: '2024-01-15',
        status: 'PRESENT',
        notes: 'First record'
      })
      .returning()
      .execute();

    const attendance2Result = await db.insert(attendanceTable)
      .values({
        student_id: student.id,
        attendance_date: '2024-01-16',
        status: 'ABSENT',
        notes: 'Second record'
      })
      .returning()
      .execute();

    const attendance1 = attendance1Result[0];
    const attendance2 = attendance2Result[0];

    // Delete first attendance record
    const result = await deleteAttendance(attendance1.id);

    expect(result.success).toBe(true);

    // Verify first record is deleted
    const deletedAttendance = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, attendance1.id))
      .execute();

    expect(deletedAttendance).toHaveLength(0);

    // Verify second record still exists
    const remainingAttendance = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, attendance2.id))
      .execute();

    expect(remainingAttendance).toHaveLength(1);
    expect(remainingAttendance[0].status).toEqual('ABSENT');
  });
});
