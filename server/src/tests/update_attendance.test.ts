
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { attendanceTable, studentsTable } from '../db/schema';
import { type UpdateAttendanceInput } from '../schema';
import { updateAttendance } from '../handlers/update_attendance';
import { eq } from 'drizzle-orm';

describe('updateAttendance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update attendance status', async () => {
    // Create test student
    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S001',
        full_name: 'Test Student',
        class_name: '10A',
        batch_year: 2024,
        gender: 'MALE',
        address: 'Test Address',
        phone_number: '123456789',
        birth_date: '2008-01-15' // Use string format for date column
      })
      .returning()
      .execute();

    // Create initial attendance record
    const attendanceResult = await db.insert(attendanceTable)
      .values({
        student_id: studentResult[0].id,
        attendance_date: '2024-01-15', // Use string format for date column
        status: 'PRESENT',
        notes: 'Initial note'
      })
      .returning()
      .execute();

    const attendanceId = attendanceResult[0].id;

    // Update attendance status
    const updateInput: UpdateAttendanceInput = {
      id: attendanceId,
      status: 'ABSENT'
    };

    const result = await updateAttendance(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(attendanceId);
    expect(result.status).toEqual('ABSENT');
    expect(result.notes).toEqual('Initial note'); // Should remain unchanged
    expect(result.student_id).toEqual(studentResult[0].id);
    expect(result.attendance_date).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update attendance notes', async () => {
    // Create test student
    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S002',
        full_name: 'Test Student 2',
        class_name: '10B',
        batch_year: 2024,
        gender: 'FEMALE',
        address: 'Test Address 2',
        phone_number: '987654321',
        birth_date: '2008-02-20' // Use string format for date column
      })
      .returning()
      .execute();

    // Create initial attendance record
    const attendanceResult = await db.insert(attendanceTable)
      .values({
        student_id: studentResult[0].id,
        attendance_date: '2024-01-16', // Use string format for date column
        status: 'SICK',
        notes: null
      })
      .returning()
      .execute();

    const attendanceId = attendanceResult[0].id;

    // Update attendance notes
    const updateInput: UpdateAttendanceInput = {
      id: attendanceId,
      notes: 'Updated with medical certificate'
    };

    const result = await updateAttendance(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(attendanceId);
    expect(result.status).toEqual('SICK'); // Should remain unchanged
    expect(result.notes).toEqual('Updated with medical certificate');
    expect(result.student_id).toEqual(studentResult[0].id);
  });

  it('should update both status and notes', async () => {
    // Create test student
    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S003',
        full_name: 'Test Student 3',
        class_name: '11A',
        batch_year: 2023,
        gender: 'MALE',
        address: null,
        phone_number: null,
        birth_date: null
      })
      .returning()
      .execute();

    // Create initial attendance record
    const attendanceResult = await db.insert(attendanceTable)
      .values({
        student_id: studentResult[0].id,
        attendance_date: '2024-01-17', // Use string format for date column
        status: 'PRESENT',
        notes: 'Was late'
      })
      .returning()
      .execute();

    const attendanceId = attendanceResult[0].id;

    // Update both status and notes
    const updateInput: UpdateAttendanceInput = {
      id: attendanceId,
      status: 'EXCUSED',
      notes: 'Family emergency - excused absence'
    };

    const result = await updateAttendance(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(attendanceId);
    expect(result.status).toEqual('EXCUSED');
    expect(result.notes).toEqual('Family emergency - excused absence');
    expect(result.student_id).toEqual(studentResult[0].id);
  });

  it('should save updated attendance to database', async () => {
    // Create test student
    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S004',
        full_name: 'Test Student 4',
        class_name: '12A',
        batch_year: 2022,
        gender: 'FEMALE',
        address: 'Test Address 4',
        phone_number: '111222333',
        birth_date: '2007-03-10' // Use string format for date column
      })
      .returning()
      .execute();

    // Create initial attendance record
    const attendanceResult = await db.insert(attendanceTable)
      .values({
        student_id: studentResult[0].id,
        attendance_date: '2024-01-18', // Use string format for date column
        status: 'PRESENT',
        notes: null
      })
      .returning()
      .execute();

    const attendanceId = attendanceResult[0].id;

    // Update attendance
    const updateInput: UpdateAttendanceInput = {
      id: attendanceId,
      status: 'ABSENT',
      notes: 'Unexcused absence'
    };

    await updateAttendance(updateInput);

    // Verify changes were saved to database
    const savedAttendance = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, attendanceId))
      .execute();

    expect(savedAttendance).toHaveLength(1);
    expect(savedAttendance[0].status).toEqual('ABSENT');
    expect(savedAttendance[0].notes).toEqual('Unexcused absence');
    expect(savedAttendance[0].student_id).toEqual(studentResult[0].id);
  });

  it('should throw error for non-existent attendance record', async () => {
    const updateInput: UpdateAttendanceInput = {
      id: 99999,
      status: 'PRESENT'
    };

    await expect(updateAttendance(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should handle null notes update', async () => {
    // Create test student
    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S005',
        full_name: 'Test Student 5',
        class_name: '9A',
        batch_year: 2025,
        gender: 'MALE',
        address: 'Test Address 5',
        phone_number: '555666777',
        birth_date: '2009-04-25' // Use string format for date column
      })
      .returning()
      .execute();

    // Create initial attendance record with notes
    const attendanceResult = await db.insert(attendanceTable)
      .values({
        student_id: studentResult[0].id,
        attendance_date: '2024-01-19', // Use string format for date column
        status: 'PRESENT',
        notes: 'Had a question about homework'
      })
      .returning()
      .execute();

    const attendanceId = attendanceResult[0].id;

    // Update notes to null
    const updateInput: UpdateAttendanceInput = {
      id: attendanceId,
      notes: null
    };

    const result = await updateAttendance(updateInput);

    // Verify notes were cleared
    expect(result.notes).toBeNull();
    expect(result.status).toEqual('PRESENT'); // Should remain unchanged
  });
});
