
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { type UpdateStudentInput } from '../schema';
import { updateStudent } from '../handlers/update_student';
import { eq } from 'drizzle-orm';

// Test data with proper date format for database insertion
const testStudentInput = {
  student_id: 'STU001',
  full_name: 'John Doe',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE' as const,
  address: '123 Main St',
  phone_number: '08123456789',
  birth_date: '2008-05-15' // String format for date column
};

describe('updateStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update student information', async () => {
    // Create a student first
    const [createdStudent] = await db.insert(studentsTable)
      .values(testStudentInput)
      .returning()
      .execute();

    const updateInput: UpdateStudentInput = {
      id: createdStudent.id,
      full_name: 'Jane Smith',
      class_name: '10B',
      phone_number: '08987654321'
    };

    const result = await updateStudent(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(createdStudent.id);
    expect(result.full_name).toEqual('Jane Smith');
    expect(result.class_name).toEqual('10B');
    expect(result.phone_number).toEqual('08987654321');
    
    // Verify unchanged fields
    expect(result.student_id).toEqual('STU001');
    expect(result.batch_year).toEqual(2024);
    expect(result.gender).toEqual('MALE');
    expect(result.address).toEqual('123 Main St');
    expect(result.birth_date).toEqual(new Date('2008-05-15'));
    expect(result.is_active).toEqual(true);
    
    // Verify timestamps
    expect(result.created_at).toEqual(createdStudent.created_at);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > createdStudent.updated_at).toBe(true);
  });

  it('should update student in database', async () => {
    // Create a student first
    const [createdStudent] = await db.insert(studentsTable)
      .values(testStudentInput)
      .returning()
      .execute();

    const updateInput: UpdateStudentInput = {
      id: createdStudent.id,
      full_name: 'Updated Name',
      is_active: false
    };

    await updateStudent(updateInput);

    // Query the database to verify changes
    const [updatedStudent] = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, createdStudent.id))
      .execute();

    expect(updatedStudent.full_name).toEqual('Updated Name');
    expect(updatedStudent.is_active).toEqual(false);
    expect(updatedStudent.class_name).toEqual('10A'); // unchanged
  });

  it('should update nullable fields to null', async () => {
    // Create a student first
    const [createdStudent] = await db.insert(studentsTable)
      .values(testStudentInput)
      .returning()
      .execute();

    const updateInput: UpdateStudentInput = {
      id: createdStudent.id,
      student_id: null,
      address: null,
      phone_number: null,
      birth_date: null
    };

    const result = await updateStudent(updateInput);

    expect(result.student_id).toBeNull();
    expect(result.address).toBeNull();
    expect(result.phone_number).toBeNull();
    expect(result.birth_date).toBeNull();
    
    // Verify non-nullable fields remain unchanged
    expect(result.full_name).toEqual('John Doe');
    expect(result.class_name).toEqual('10A');
  });

  it('should update only provided fields', async () => {
    // Create a student first
    const [createdStudent] = await db.insert(studentsTable)
      .values(testStudentInput)
      .returning()
      .execute();

    const updateInput: UpdateStudentInput = {
      id: createdStudent.id,
      batch_year: 2025
    };

    const result = await updateStudent(updateInput);

    // Only batch_year should be updated
    expect(result.batch_year).toEqual(2025);
    
    // All other fields should remain the same
    expect(result.student_id).toEqual('STU001');
    expect(result.full_name).toEqual('John Doe');
    expect(result.class_name).toEqual('10A');
    expect(result.gender).toEqual('MALE');
    expect(result.address).toEqual('123 Main St');
    expect(result.phone_number).toEqual('08123456789');
    expect(result.birth_date).toEqual(new Date('2008-05-15'));
    expect(result.is_active).toEqual(true);
  });

  it('should throw error when student does not exist', async () => {
    const updateInput: UpdateStudentInput = {
      id: 99999,
      full_name: 'Non-existent Student'
    };

    await expect(updateStudent(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should handle date updates correctly', async () => {
    // Create a student first
    const [createdStudent] = await db.insert(studentsTable)
      .values(testStudentInput)
      .returning()
      .execute();

    const newBirthDate = new Date('2009-03-20');
    const updateInput: UpdateStudentInput = {
      id: createdStudent.id,
      birth_date: newBirthDate
    };

    const result = await updateStudent(updateInput);

    expect(result.birth_date).toEqual(newBirthDate);
    expect(result.birth_date).toBeInstanceOf(Date);
    
    // Verify it was stored correctly in database
    const [dbStudent] = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, createdStudent.id))
      .execute();
    
    expect(dbStudent.birth_date).toEqual('2009-03-20'); // String format in DB
  });

  it('should handle gender enum updates', async () => {
    // Create a student first
    const [createdStudent] = await db.insert(studentsTable)
      .values(testStudentInput)
      .returning()
      .execute();

    const updateInput: UpdateStudentInput = {
      id: createdStudent.id,
      gender: 'FEMALE'
    };

    const result = await updateStudent(updateInput);

    expect(result.gender).toEqual('FEMALE');
    expect(result.full_name).toEqual('John Doe'); // unchanged
  });
});
