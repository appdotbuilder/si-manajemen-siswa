
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { studentsTable, attendanceTable, teachersTable } from '../db/schema';
import { exportAttendanceToExcel, importAttendanceFromExcel } from '../handlers/export_attendance';

// Test data
const testStudent1 = {
  student_id: 'STU001',
  full_name: 'John Doe',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE' as const,
  address: '123 Main St',
  phone_number: '081234567890',
  birth_date: '2008-01-15' // String format for date column
};

const testStudent2 = {
  student_id: 'STU002',
  full_name: 'Jane Smith',
  class_name: '10B',
  batch_year: 2024,
  gender: 'FEMALE' as const,
  address: '456 Oak Ave',
  phone_number: '081234567891',
  birth_date: '2008-02-20' // String format for date column
};

describe('exportAttendanceToExcel', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should export all attendance records when no filters provided', async () => {
    // Create test data
    const student1Result = await db.insert(studentsTable).values(testStudent1).returning().execute();
    const student2Result = await db.insert(studentsTable).values(testStudent2).returning().execute();

    const attendanceDateStr = '2024-01-15';
    await db.insert(attendanceTable).values([
      {
        student_id: student1Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'PRESENT',
        notes: 'On time'
      },
      {
        student_id: student2Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'ABSENT',
        notes: 'Sick leave'
      }
    ]).execute();

    // Export attendance
    const result = await exportAttendanceToExcel();

    // Validate results
    expect(result.fileUrl).toMatch(/\/exports\/attendance_.*\.xlsx/);
    expect(result.data).toHaveLength(2);
    
    // Check first record
    const record1 = result.data.find(r => r.full_name === 'John Doe');
    expect(record1).toBeDefined();
    expect(record1!.student_id).toBe('STU001');
    expect(record1!.class_name).toBe('10A');
    expect(record1!.batch_year).toBe(2024);
    expect(record1!.status).toBe('PRESENT');
    expect(record1!.notes).toBe('On time');
    expect(record1!.attendance_date).toEqual(new Date('2024-01-15'));

    // Check second record
    const record2 = result.data.find(r => r.full_name === 'Jane Smith');
    expect(record2).toBeDefined();
    expect(record2!.student_id).toBe('STU002');
    expect(record2!.class_name).toBe('10B');
    expect(record2!.status).toBe('ABSENT');
    expect(record2!.notes).toBe('Sick leave');
  });

  it('should filter by class name', async () => {
    // Create test data
    const student1Result = await db.insert(studentsTable).values(testStudent1).returning().execute();
    const student2Result = await db.insert(studentsTable).values(testStudent2).returning().execute();

    const attendanceDateStr = '2024-01-15';
    await db.insert(attendanceTable).values([
      {
        student_id: student1Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'PRESENT',
        notes: null
      },
      {
        student_id: student2Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'ABSENT',
        notes: null
      }
    ]).execute();

    // Export with class filter
    const result = await exportAttendanceToExcel('10A');

    // Should only return records for class 10A
    expect(result.data).toHaveLength(1);
    expect(result.data[0].full_name).toBe('John Doe');
    expect(result.data[0].class_name).toBe('10A');
  });

  it('should filter by batch year', async () => {
    // Create students with different batch years
    const student2025 = {
      ...testStudent1,
      student_id: 'STU003',
      full_name: 'Bob Wilson',
      batch_year: 2025
    };

    const student1Result = await db.insert(studentsTable).values(testStudent1).returning().execute();
    const student2025Result = await db.insert(studentsTable).values(student2025).returning().execute();

    const attendanceDateStr = '2024-01-15';
    await db.insert(attendanceTable).values([
      {
        student_id: student1Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'PRESENT',
        notes: null
      },
      {
        student_id: student2025Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'PRESENT',
        notes: null
      }
    ]).execute();

    // Export with batch year filter
    const result = await exportAttendanceToExcel(undefined, 2024);

    // Should only return records for batch 2024
    expect(result.data).toHaveLength(1);
    expect(result.data[0].batch_year).toBe(2024);
    expect(result.data[0].full_name).toBe('John Doe');
  });

  it('should filter by date range', async () => {
    const studentResult = await db.insert(studentsTable).values(testStudent1).returning().execute();

    // Create attendance records for different dates
    const date1Str = '2024-01-15';
    const date2Str = '2024-01-20';
    const date3Str = '2024-01-25';

    await db.insert(attendanceTable).values([
      {
        student_id: studentResult[0].id,
        attendance_date: date1Str,
        status: 'PRESENT',
        notes: 'Early'
      },
      {
        student_id: studentResult[0].id,
        attendance_date: date2Str,
        status: 'PRESENT',
        notes: 'On time'
      },
      {
        student_id: studentResult[0].id,
        attendance_date: date3Str,
        status: 'ABSENT',
        notes: 'Late period'
      }
    ]).execute();

    // Export with date range filter
    const startDate = new Date('2024-01-18');
    const endDate = new Date('2024-01-22');
    const result = await exportAttendanceToExcel(undefined, undefined, startDate, endDate);

    // Should only return records within date range
    expect(result.data).toHaveLength(1);
    expect(result.data[0].attendance_date).toEqual(new Date('2024-01-20'));
    expect(result.data[0].notes).toBe('On time');
  });

  it('should combine multiple filters', async () => {
    // Create students with different classes and batch years
    const student1Result = await db.insert(studentsTable).values(testStudent1).returning().execute();
    const student2Result = await db.insert(studentsTable).values(testStudent2).returning().execute();

    const attendanceDateStr = '2024-01-15';
    await db.insert(attendanceTable).values([
      {
        student_id: student1Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'PRESENT',
        notes: 'Target record'
      },
      {
        student_id: student2Result[0].id,
        attendance_date: attendanceDateStr,
        status: 'ABSENT',
        notes: 'Different class'
      }
    ]).execute();

    // Export with combined filters
    const result = await exportAttendanceToExcel('10A', 2024, new Date('2024-01-01'), new Date('2024-01-31'));

    // Should only return records matching all filters
    expect(result.data).toHaveLength(1);
    expect(result.data[0].class_name).toBe('10A');
    expect(result.data[0].batch_year).toBe(2024);
    expect(result.data[0].notes).toBe('Target record');
  });

  it('should return empty data when no records match filters', async () => {
    const studentResult = await db.insert(studentsTable).values(testStudent1).returning().execute();

    await db.insert(attendanceTable).values({
      student_id: studentResult[0].id,
      attendance_date: '2024-01-15',
      status: 'PRESENT',
      notes: null
    }).execute();

    // Export with non-matching filters
    const result = await exportAttendanceToExcel('NonExistentClass');

    expect(result.data).toHaveLength(0);
    expect(result.fileUrl).toMatch(/\/exports\/attendance_.*\.xlsx/);
  });
});

describe('importAttendanceFromExcel', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return mock success response', async () => {
    const result = await importAttendanceFromExcel('/uploads/test_attendance.xlsx');

    expect(result.success).toBe(true);
    expect(result.imported).toBe(0);
    expect(result.errors).toEqual([]);
  });

  it('should handle invalid file URLs gracefully', async () => {
    const result = await importAttendanceFromExcel('');

    expect(result.success).toBe(true);
    expect(result.imported).toBe(0);
    expect(result.errors).toEqual([]);
  });
});
