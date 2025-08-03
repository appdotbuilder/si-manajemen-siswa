
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { getAllStudents, getStudentsByClass, getStudentById } from '../handlers/get_students';
import { eq } from 'drizzle-orm';

// Test student data - using string dates for database insertion
const testStudent1 = {
  student_id: 'S001',
  full_name: 'John Doe',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE' as const,
  address: '123 Main St',
  phone_number: '555-0001',
  birth_date: '2008-01-15' // String format for database
};

const testStudent2 = {
  student_id: 'S002',
  full_name: 'Jane Smith',
  class_name: '10B',
  batch_year: 2024,
  gender: 'FEMALE' as const,
  address: '456 Oak Ave',
  phone_number: '555-0002',
  birth_date: '2008-03-22' // String format for database
};

const testStudent3 = {
  student_id: 'S003',
  full_name: 'Bob Wilson',
  class_name: '10A',
  batch_year: 2023,
  gender: 'MALE' as const,
  address: null,
  phone_number: null,
  birth_date: null
};

describe('getAllStudents', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all active students', async () => {
    // Create test students
    await db.insert(studentsTable).values([
      testStudent1,
      testStudent2,
      testStudent3
    ]).execute();

    const results = await getAllStudents();

    expect(results).toHaveLength(3);
    expect(results[0].full_name).toEqual('John Doe');
    expect(results[1].full_name).toEqual('Jane Smith');
    expect(results[2].full_name).toEqual('Bob Wilson');
    expect(results.every(student => student.is_active)).toBe(true);
    
    // Verify date conversion
    expect(results[0].birth_date).toBeInstanceOf(Date);
    expect(results[0].birth_date?.getFullYear()).toEqual(2008);
  });

  it('should not return inactive students', async () => {
    // Create active student
    const activeStudent = await db.insert(studentsTable)
      .values(testStudent1)
      .returning()
      .execute();

    // Create inactive student
    await db.insert(studentsTable)
      .values({ ...testStudent2, is_active: false })
      .execute();

    const results = await getAllStudents();

    expect(results).toHaveLength(1);
    expect(results[0].id).toEqual(activeStudent[0].id);
    expect(results[0].is_active).toBe(true);
  });

  it('should return empty array when no students exist', async () => {
    const results = await getAllStudents();
    expect(results).toHaveLength(0);
  });
});

describe('getStudentsByClass', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return students filtered by class and batch year', async () => {
    // Create test students
    await db.insert(studentsTable).values([
      testStudent1, // 10A, 2024
      testStudent2, // 10B, 2024
      testStudent3  // 10A, 2023
    ]).execute();

    const results = await getStudentsByClass({
      class_name: '10A',
      batch_year: 2024
    });

    expect(results).toHaveLength(1);
    expect(results[0].full_name).toEqual('John Doe');
    expect(results[0].class_name).toEqual('10A');
    expect(results[0].batch_year).toEqual(2024);
    expect(results[0].birth_date).toBeInstanceOf(Date);
  });

  it('should not return inactive students in class filter', async () => {
    // Create active student in 10A 2024
    await db.insert(studentsTable)
      .values(testStudent1)
      .execute();

    // Create inactive student in same class
    await db.insert(studentsTable)
      .values({ ...testStudent1, full_name: 'Inactive Student', is_active: false })
      .execute();

    const results = await getStudentsByClass({
      class_name: '10A',
      batch_year: 2024
    });

    expect(results).toHaveLength(1);
    expect(results[0].full_name).toEqual('John Doe');
    expect(results[0].is_active).toBe(true);
  });

  it('should return empty array when no students match criteria', async () => {
    await db.insert(studentsTable).values(testStudent1).execute();

    const results = await getStudentsByClass({
      class_name: '11A',
      batch_year: 2024
    });

    expect(results).toHaveLength(0);
  });

  it('should handle students with nullable fields', async () => {
    await db.insert(studentsTable).values(testStudent3).execute();

    const results = await getStudentsByClass({
      class_name: '10A',
      batch_year: 2023
    });

    expect(results).toHaveLength(1);
    expect(results[0].full_name).toEqual('Bob Wilson');
    expect(results[0].address).toBeNull();
    expect(results[0].phone_number).toBeNull();
    expect(results[0].birth_date).toBeNull();
  });
});

describe('getStudentById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return student by ID', async () => {
    const created = await db.insert(studentsTable)
      .values(testStudent1)
      .returning()
      .execute();

    const result = await getStudentById(created[0].id);

    expect(result).toBeTruthy();
    expect(result!.id).toEqual(created[0].id);
    expect(result!.full_name).toEqual('John Doe');
    expect(result!.class_name).toEqual('10A');
    expect(result!.batch_year).toEqual(2024);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
    expect(result!.birth_date).toBeInstanceOf(Date);
    expect(result!.birth_date?.getFullYear()).toEqual(2008);
  });

  it('should return inactive students by ID', async () => {
    const created = await db.insert(studentsTable)
      .values({ ...testStudent1, is_active: false })
      .returning()
      .execute();

    const result = await getStudentById(created[0].id);

    expect(result).toBeTruthy();
    expect(result!.id).toEqual(created[0].id);
    expect(result!.is_active).toBe(false);
  });

  it('should return null when student does not exist', async () => {
    const result = await getStudentById(999);
    expect(result).toBeNull();
  });

  it('should save student to database correctly', async () => {
    const created = await db.insert(studentsTable)
      .values(testStudent1)
      .returning()
      .execute();

    // Verify student is actually in database
    const students = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, created[0].id))
      .execute();

    expect(students).toHaveLength(1);
    expect(students[0].full_name).toEqual('John Doe');
    expect(students[0].student_id).toEqual('S001');
    expect(students[0].is_active).toBe(true);
    expect(students[0].created_at).toBeInstanceOf(Date);
    expect(students[0].birth_date).toEqual('2008-01-15'); // Database stores as string
  });
});
