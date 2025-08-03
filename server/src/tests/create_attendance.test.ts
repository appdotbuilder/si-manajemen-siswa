
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { attendanceTable, studentsTable } from '../db/schema';
import { type CreateAttendanceInput } from '../schema';
import { createAttendance, createBulkAttendance } from '../handlers/create_attendance';
import { eq } from 'drizzle-orm';

describe('createAttendance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testStudentId: number;

  beforeEach(async () => {
    // Create test student
    const student = await db.insert(studentsTable)
      .values({
        full_name: 'Test Student',
        class_name: 'Class A',
        batch_year: 2024,
        gender: 'MALE'
      })
      .returning()
      .execute();
    
    testStudentId = student[0].id;
  });

  const testInput: CreateAttendanceInput = {
    student_id: 0, // Will be set to testStudentId in tests
    attendance_date: new Date('2024-01-15'),
    status: 'PRESENT',
    notes: 'On time and prepared'
  };

  it('should create attendance record', async () => {
    const input = { ...testInput, student_id: testStudentId };
    const result = await createAttendance(input);

    expect(result.student_id).toEqual(testStudentId);
    expect(result.attendance_date).toEqual(new Date('2024-01-15'));
    expect(result.status).toEqual('PRESENT');
    expect(result.notes).toEqual('On time and prepared');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save attendance to database', async () => {
    const input = { ...testInput, student_id: testStudentId };
    const result = await createAttendance(input);

    const attendance = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, result.id))
      .execute();

    expect(attendance).toHaveLength(1);
    expect(attendance[0].student_id).toEqual(testStudentId);
    expect(attendance[0].attendance_date).toEqual('2024-01-15');
    expect(attendance[0].status).toEqual('PRESENT');
    expect(attendance[0].notes).toEqual('On time and prepared');
  });

  it('should handle null notes', async () => {
    const input = { 
      ...testInput, 
      student_id: testStudentId,
      notes: null 
    };
    const result = await createAttendance(input);

    expect(result.notes).toBeNull();
  });

  it('should throw error for non-existent student', async () => {
    const input = { ...testInput, student_id: 99999 };
    
    await expect(createAttendance(input)).rejects.toThrow(/Student with id 99999 not found/);
  });

  it('should handle different attendance statuses', async () => {
    const statuses = ['PRESENT', 'ABSENT', 'SICK', 'EXCUSED'] as const;
    
    for (const status of statuses) {
      const input = { 
        ...testInput, 
        student_id: testStudentId,
        status,
        attendance_date: new Date(`2024-01-${15 + statuses.indexOf(status)}`)
      };
      const result = await createAttendance(input);
      expect(result.status).toEqual(status);
    }
  });

  it('should handle date conversion correctly', async () => {
    const testDate = new Date('2024-03-20');
    const input = { 
      ...testInput, 
      student_id: testStudentId,
      attendance_date: testDate
    };
    
    const result = await createAttendance(input);
    
    // Result should have Date object
    expect(result.attendance_date).toBeInstanceOf(Date);
    expect(result.attendance_date.toISOString().split('T')[0]).toEqual('2024-03-20');
    
    // Database should store as string
    const dbRecord = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, result.id))
      .execute();
    
    expect(typeof dbRecord[0].attendance_date).toBe('string');
    expect(dbRecord[0].attendance_date).toEqual('2024-03-20');
  });
});

describe('createBulkAttendance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testStudentIds: number[];

  beforeEach(async () => {
    // Create multiple test students
    const students = await db.insert(studentsTable)
      .values([
        {
          full_name: 'Student One',
          class_name: 'Class A',
          batch_year: 2024,
          gender: 'MALE'
        },
        {
          full_name: 'Student Two',
          class_name: 'Class A',
          batch_year: 2024,
          gender: 'FEMALE'
        },
        {
          full_name: 'Student Three',
          class_name: 'Class A',
          batch_year: 2024,
          gender: 'MALE'
        }
      ])
      .returning()
      .execute();
    
    testStudentIds = students.map(s => s.id);
  });

  it('should create multiple attendance records', async () => {
    const inputs: CreateAttendanceInput[] = [
      {
        student_id: testStudentIds[0],
        attendance_date: new Date('2024-01-15'),
        status: 'PRESENT',
        notes: 'On time'
      },
      {
        student_id: testStudentIds[1],
        attendance_date: new Date('2024-01-15'),
        status: 'ABSENT',
        notes: null
      },
      {
        student_id: testStudentIds[2],
        attendance_date: new Date('2024-01-15'),
        status: 'SICK',
        notes: 'Called in sick'
      }
    ];

    const results = await createBulkAttendance(inputs);

    expect(results).toHaveLength(3);
    expect(results[0].student_id).toEqual(testStudentIds[0]);
    expect(results[0].status).toEqual('PRESENT');
    expect(results[0].attendance_date).toEqual(new Date('2024-01-15'));
    expect(results[1].student_id).toEqual(testStudentIds[1]);
    expect(results[1].status).toEqual('ABSENT');
    expect(results[2].student_id).toEqual(testStudentIds[2]);
    expect(results[2].status).toEqual('SICK');
  });

  it('should save all attendance records to database', async () => {
    const inputs: CreateAttendanceInput[] = [
      {
        student_id: testStudentIds[0],
        attendance_date: new Date('2024-01-15'),
        status: 'PRESENT',
        notes: null
      },
      {
        student_id: testStudentIds[1],
        attendance_date: new Date('2024-01-15'),
        status: 'ABSENT',
        notes: null
      }
    ];

    await createBulkAttendance(inputs);

    const attendance = await db.select()
      .from(attendanceTable)
      .execute();

    expect(attendance).toHaveLength(2);
    expect(attendance.map(a => a.student_id).sort()).toEqual([testStudentIds[0], testStudentIds[1]].sort());
    expect(attendance[0].attendance_date).toEqual('2024-01-15');
    expect(attendance[1].attendance_date).toEqual('2024-01-15');
  });

  it('should handle empty input array', async () => {
    const results = await createBulkAttendance([]);
    expect(results).toHaveLength(0);
  });

  it('should throw error if any student does not exist', async () => {
    const inputs: CreateAttendanceInput[] = [
      {
        student_id: testStudentIds[0],
        attendance_date: new Date('2024-01-15'),
        status: 'PRESENT',
        notes: null
      },
      {
        student_id: 99999, // Non-existent student
        attendance_date: new Date('2024-01-15'),
        status: 'ABSENT',
        notes: null
      }
    ];

    await expect(createBulkAttendance(inputs)).rejects.toThrow(/Students with ids.*not found/);
  });

  it('should handle duplicate student IDs in same batch', async () => {
    const inputs: CreateAttendanceInput[] = [
      {
        student_id: testStudentIds[0],
        attendance_date: new Date('2024-01-15'),
        status: 'PRESENT',
        notes: 'Morning'
      },
      {
        student_id: testStudentIds[0], // Same student, different record
        attendance_date: new Date('2024-01-16'),
        status: 'ABSENT',
        notes: 'Next day'
      }
    ];

    const results = await createBulkAttendance(inputs);

    expect(results).toHaveLength(2);
    expect(results[0].student_id).toEqual(testStudentIds[0]);
    expect(results[1].student_id).toEqual(testStudentIds[0]);
    expect(results[0].attendance_date).toEqual(new Date('2024-01-15'));
    expect(results[1].attendance_date).toEqual(new Date('2024-01-16'));
  });

  it('should handle date conversion in bulk operations', async () => {
    const inputs: CreateAttendanceInput[] = [
      {
        student_id: testStudentIds[0],
        attendance_date: new Date('2024-02-10'),
        status: 'PRESENT',
        notes: null
      },
      {
        student_id: testStudentIds[1],
        attendance_date: new Date('2024-02-11'),
        status: 'ABSENT',
        notes: null
      }
    ];

    const results = await createBulkAttendance(inputs);

    // Results should have Date objects
    expect(results[0].attendance_date).toBeInstanceOf(Date);
    expect(results[1].attendance_date).toBeInstanceOf(Date);
    expect(results[0].attendance_date.toISOString().split('T')[0]).toEqual('2024-02-10');
    expect(results[1].attendance_date.toISOString().split('T')[0]).toEqual('2024-02-11');
    
    // Database should store as strings
    const dbRecords = await db.select()
      .from(attendanceTable)
      .execute();
    
    expect(typeof dbRecords[0].attendance_date).toBe('string');
    expect(typeof dbRecords[1].attendance_date).toBe('string');
  });
});
