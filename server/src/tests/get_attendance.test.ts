
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { attendanceTable, studentsTable, teachersTable } from '../db/schema';
import { type CreateStudentInput, type CreateTeacherInput, type CreateAttendanceInput } from '../schema';
import { getAttendanceByDateRange, getAttendanceByStudent } from '../handlers/get_attendance';

// Helper functions to create test data directly
async function createTestTeacher(input: CreateTeacherInput) {
  const results = await db.insert(teachersTable)
    .values({
      username: input.username,
      password_hash: 'hashed_' + input.password,
      full_name: input.full_name,
      email: input.email,
      role: input.role
    })
    .returning()
    .execute();
  
  return results[0];
}

async function createTestStudent(input: CreateStudentInput) {
  const results = await db.insert(studentsTable)
    .values({
      student_id: input.student_id,
      full_name: input.full_name,
      class_name: input.class_name,
      batch_year: input.batch_year,
      gender: input.gender,
      address: input.address,
      phone_number: input.phone_number,
      birth_date: input.birth_date?.toISOString().split('T')[0] || null
    })
    .returning()
    .execute();
  
  return results[0];
}

async function createTestAttendance(input: CreateAttendanceInput) {
  const results = await db.insert(attendanceTable)
    .values({
      student_id: input.student_id,
      attendance_date: input.attendance_date.toISOString().split('T')[0],
      status: input.status,
      notes: input.notes
    })
    .returning()
    .execute();
  
  return results[0];
}

const testTeacher: CreateTeacherInput = {
  username: 'testteacher',
  password: 'password123',
  full_name: 'Test Teacher',
  email: 'teacher@test.com',
  role: 'TEACHER'
};

const testStudent1: CreateStudentInput = {
  student_id: 'STU001',
  full_name: 'John Doe',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE',
  address: '123 Main St',
  phone_number: '1234567890',
  birth_date: new Date('2008-01-15')
};

const testStudent2: CreateStudentInput = {
  student_id: 'STU002',
  full_name: 'Jane Smith',
  class_name: '10B',
  batch_year: 2024,
  gender: 'FEMALE',
  address: '456 Oak Ave',
  phone_number: '0987654321',
  birth_date: new Date('2008-03-20')
};

describe('getAttendanceByDateRange', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch attendance records within date range', async () => {
    // Create prerequisite data
    const teacher = await createTestTeacher(testTeacher);
    const student = await createTestStudent(testStudent1);

    // Create test attendance records
    const attendance1: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-15'),
      status: 'PRESENT',
      notes: 'On time'
    };

    const attendance2: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-16'),
      status: 'ABSENT',
      notes: 'Sick'
    };

    const attendance3: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-20'),
      status: 'PRESENT',
      notes: null
    };

    await createTestAttendance(attendance1);
    await createTestAttendance(attendance2);
    await createTestAttendance(attendance3);

    // Query date range that includes first two records
    const results = await getAttendanceByDateRange({
      start_date: new Date('2024-01-15'),
      end_date: new Date('2024-01-17')
    });

    expect(results).toHaveLength(2);
    expect(results[0].student_id).toBe(student.id);
    expect(results[0].status).toBe('PRESENT');
    expect(results[1].status).toBe('ABSENT');
    expect(results[0].attendance_date).toBeInstanceOf(Date);
    expect(results[1].attendance_date).toBeInstanceOf(Date);
  });

  it('should filter by class and batch year when provided', async () => {
    // Create prerequisite data
    const teacher = await createTestTeacher(testTeacher);
    const student1 = await createTestStudent(testStudent1); // Class 10A
    const student2 = await createTestStudent(testStudent2); // Class 10B

    // Create attendance for both students
    const attendance1: CreateAttendanceInput = {
      student_id: student1.id,
      attendance_date: new Date('2024-01-15'),
      status: 'PRESENT',
      notes: '10A student'
    };

    const attendance2: CreateAttendanceInput = {
      student_id: student2.id,
      attendance_date: new Date('2024-01-15'),
      status: 'ABSENT',
      notes: '10B student'
    };

    await createTestAttendance(attendance1);
    await createTestAttendance(attendance2);

    // Query with class filter
    const results = await getAttendanceByDateRange({
      start_date: new Date('2024-01-15'),
      end_date: new Date('2024-01-15'),
      class_name: '10A',
      batch_year: 2024
    });

    expect(results).toHaveLength(1);
    expect(results[0].student_id).toBe(student1.id);
    expect(results[0].status).toBe('PRESENT');
    expect(results[0].notes).toBe('10A student');
  });

  it('should return empty array when no records in date range', async () => {
    const results = await getAttendanceByDateRange({
      start_date: new Date('2024-12-01'),
      end_date: new Date('2024-12-31')
    });

    expect(results).toHaveLength(0);
  });

  it('should handle date boundaries correctly', async () => {
    const teacher = await createTestTeacher(testTeacher);
    const student = await createTestStudent(testStudent1);

    // Create attendance on boundary dates
    const attendance1: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-15'),
      status: 'PRESENT',
      notes: 'Start date'
    };

    const attendance2: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-17'),
      status: 'ABSENT',
      notes: 'End date'
    };

    await createTestAttendance(attendance1);
    await createTestAttendance(attendance2);

    // Query with exact boundary dates
    const results = await getAttendanceByDateRange({
      start_date: new Date('2024-01-15'),
      end_date: new Date('2024-01-17')
    });

    expect(results).toHaveLength(2);
    expect(results.some(r => r.notes === 'Start date')).toBe(true);
    expect(results.some(r => r.notes === 'End date')).toBe(true);
  });
});

describe('getAttendanceByStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch attendance records for specific student', async () => {
    // Create prerequisite data
    const teacher = await createTestTeacher(testTeacher);
    const student1 = await createTestStudent(testStudent1);
    const student2 = await createTestStudent(testStudent2);

    // Create attendance for both students
    const attendance1: CreateAttendanceInput = {
      student_id: student1.id,
      attendance_date: new Date('2024-01-15'),
      status: 'PRESENT',
      notes: 'Student 1'
    };

    const attendance2: CreateAttendanceInput = {
      student_id: student2.id,
      attendance_date: new Date('2024-01-15'),
      status: 'ABSENT',
      notes: 'Student 2'
    };

    const attendance3: CreateAttendanceInput = {
      student_id: student1.id,
      attendance_date: new Date('2024-01-16'),
      status: 'SICK',
      notes: 'Student 1 again'
    };

    await createTestAttendance(attendance1);
    await createTestAttendance(attendance2);
    await createTestAttendance(attendance3);

    // Query for student1 only
    const results = await getAttendanceByStudent(
      student1.id,
      new Date('2024-01-15'),
      new Date('2024-01-16')
    );

    expect(results).toHaveLength(2);
    expect(results.every(r => r.student_id === student1.id)).toBe(true);
    expect(results[0].status).toBe('PRESENT');
    expect(results[1].status).toBe('SICK');
  });

  it('should return empty array for non-existent student', async () => {
    const results = await getAttendanceByStudent(
      999,
      new Date('2024-01-15'),
      new Date('2024-01-16')
    );

    expect(results).toHaveLength(0);
  });

  it('should respect date range for student query', async () => {
    const teacher = await createTestTeacher(testTeacher);
    const student = await createTestStudent(testStudent1);

    // Create attendance outside date range
    const attendanceOld: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-10'),
      status: 'PRESENT',
      notes: 'Too old'
    };

    const attendanceInRange: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-15'),
      status: 'ABSENT',
      notes: 'In range'
    };

    const attendanceNew: CreateAttendanceInput = {
      student_id: student.id,
      attendance_date: new Date('2024-01-20'),
      status: 'PRESENT',
      notes: 'Too new'
    };

    await createTestAttendance(attendanceOld);
    await createTestAttendance(attendanceInRange);
    await createTestAttendance(attendanceNew);

    // Query limited date range
    const results = await getAttendanceByStudent(
      student.id,
      new Date('2024-01-14'),
      new Date('2024-01-16')
    );

    expect(results).toHaveLength(1);
    expect(results[0].notes).toBe('In range');
    expect(results[0].status).toBe('ABSENT');
  });
});
