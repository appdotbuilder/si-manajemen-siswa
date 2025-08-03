
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { type CreateStudentInput } from '../schema';
import { createStudent } from '../handlers/create_student';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateStudentInput = {
  student_id: 'STU001',
  full_name: 'John Doe',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE',
  address: '123 Main St',
  phone_number: '081234567890',
  birth_date: new Date('2006-01-15')
};

describe('createStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a student with all fields', async () => {
    const result = await createStudent(testInput);

    // Basic field validation
    expect(result.student_id).toEqual('STU001');
    expect(result.full_name).toEqual('John Doe');
    expect(result.class_name).toEqual('10A');
    expect(result.batch_year).toEqual(2024);
    expect(result.gender).toEqual('MALE');
    expect(result.address).toEqual('123 Main St');
    expect(result.phone_number).toEqual('081234567890');
    expect(result.birth_date).toEqual(new Date('2006-01-15'));
    expect(result.is_active).toBe(true); // Default value
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save student to database', async () => {
    const result = await createStudent(testInput);

    // Query the database to verify the record was saved
    const students = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, result.id))
      .execute();

    expect(students).toHaveLength(1);
    expect(students[0].student_id).toEqual('STU001');
    expect(students[0].full_name).toEqual('John Doe');
    expect(students[0].class_name).toEqual('10A');
    expect(students[0].batch_year).toEqual(2024);
    expect(students[0].gender).toEqual('MALE');
    expect(students[0].address).toEqual('123 Main St');
    expect(students[0].phone_number).toEqual('081234567890');
    expect(students[0].birth_date).toEqual('2006-01-15'); // Database stores as string
    expect(students[0].is_active).toBe(true);
    expect(students[0].created_at).toBeInstanceOf(Date);
    expect(students[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create student with nullable fields as null', async () => {
    const inputWithNulls: CreateStudentInput = {
      student_id: null,
      full_name: 'Jane Smith',
      class_name: '9B',
      batch_year: 2025,
      gender: 'FEMALE',
      address: null,
      phone_number: null,
      birth_date: null
    };

    const result = await createStudent(inputWithNulls);

    expect(result.student_id).toBeNull();
    expect(result.full_name).toEqual('Jane Smith');
    expect(result.class_name).toEqual('9B');
    expect(result.batch_year).toEqual(2025);
    expect(result.gender).toEqual('FEMALE');
    expect(result.address).toBeNull();
    expect(result.phone_number).toBeNull();
    expect(result.birth_date).toBeNull();
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
  });

  it('should handle different gender values', async () => {
    const femaleInput: CreateStudentInput = {
      ...testInput,
      full_name: 'Jane Doe',
      gender: 'FEMALE'
    };

    const result = await createStudent(femaleInput);

    expect(result.gender).toEqual('FEMALE');
    expect(result.full_name).toEqual('Jane Doe');
  });

  it('should handle date conversion correctly', async () => {
    const birthDate = new Date('1995-12-25');
    const inputWithDate: CreateStudentInput = {
      ...testInput,
      birth_date: birthDate
    };

    const result = await createStudent(inputWithDate);

    // Verify the date is returned as a Date object
    expect(result.birth_date).toBeInstanceOf(Date);
    expect(result.birth_date).toEqual(birthDate);

    // Verify it was stored correctly in the database
    const students = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, result.id))
      .execute();

    expect(students[0].birth_date).toEqual('1995-12-25');
  });
});
