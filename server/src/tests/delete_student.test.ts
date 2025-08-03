
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { studentsTable } from '../db/schema';
import { type CreateStudentInput } from '../schema';
import { deleteStudent } from '../handlers/delete_student';
import { eq } from 'drizzle-orm';

// Test student input
const testStudentInput: CreateStudentInput = {
  student_id: 'STU001',
  full_name: 'John Doe',
  class_name: '10A',
  batch_year: 2024,
  gender: 'MALE',
  address: '123 Main St',
  phone_number: '555-0123',
  birth_date: new Date('2008-01-15')
};

describe('deleteStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should soft delete a student by setting is_active to false', async () => {
    // Create a student first - convert Date to string for database insertion
    const [createdStudent] = await db.insert(studentsTable)
      .values({
        student_id: testStudentInput.student_id,
        full_name: testStudentInput.full_name,
        class_name: testStudentInput.class_name,
        batch_year: testStudentInput.batch_year,
        gender: testStudentInput.gender,
        address: testStudentInput.address,
        phone_number: testStudentInput.phone_number,
        birth_date: testStudentInput.birth_date?.toISOString().split('T')[0] || null,
        is_active: true
      })
      .returning()
      .execute();

    // Verify student is active
    expect(createdStudent.is_active).toBe(true);

    // Delete the student
    const result = await deleteStudent(createdStudent.id);

    // Verify deletion was successful
    expect(result.success).toBe(true);

    // Verify student is now inactive
    const [updatedStudent] = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, createdStudent.id))
      .execute();

    expect(updatedStudent.is_active).toBe(false);
    expect(updatedStudent.updated_at).toBeInstanceOf(Date);
    expect(updatedStudent.updated_at.getTime()).toBeGreaterThan(createdStudent.updated_at.getTime());
  });

  it('should return false when trying to delete non-existent student', async () => {
    const nonExistentId = 999;

    const result = await deleteStudent(nonExistentId);

    expect(result.success).toBe(false);
  });

  it('should preserve all other student data when soft deleting', async () => {
    // Create a student first - convert Date to string for database insertion
    const [createdStudent] = await db.insert(studentsTable)
      .values({
        student_id: testStudentInput.student_id,
        full_name: testStudentInput.full_name,
        class_name: testStudentInput.class_name,
        batch_year: testStudentInput.batch_year,
        gender: testStudentInput.gender,
        address: testStudentInput.address,
        phone_number: testStudentInput.phone_number,
        birth_date: testStudentInput.birth_date?.toISOString().split('T')[0] || null
      })
      .returning()
      .execute();

    // Delete the student
    const result = await deleteStudent(createdStudent.id);
    expect(result.success).toBe(true);

    // Verify all other data is preserved
    const [updatedStudent] = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, createdStudent.id))
      .execute();

    expect(updatedStudent.student_id).toEqual(testStudentInput.student_id);
    expect(updatedStudent.full_name).toEqual(testStudentInput.full_name);
    expect(updatedStudent.class_name).toEqual(testStudentInput.class_name);
    expect(updatedStudent.batch_year).toEqual(testStudentInput.batch_year);
    expect(updatedStudent.gender).toEqual(testStudentInput.gender);
    expect(updatedStudent.address).toEqual(testStudentInput.address);
    expect(updatedStudent.phone_number).toEqual(testStudentInput.phone_number);
    expect(updatedStudent.birth_date).toEqual(testStudentInput.birth_date?.toISOString().split('T')[0] || null);
    expect(updatedStudent.is_active).toBe(false); // Only this should change
  });

  it('should work with already inactive student', async () => {
    // Create an inactive student - convert Date to string for database insertion
    const [createdStudent] = await db.insert(studentsTable)
      .values({
        student_id: testStudentInput.student_id,
        full_name: testStudentInput.full_name,
        class_name: testStudentInput.class_name,
        batch_year: testStudentInput.batch_year,
        gender: testStudentInput.gender,
        address: testStudentInput.address,
        phone_number: testStudentInput.phone_number,
        birth_date: testStudentInput.birth_date?.toISOString().split('T')[0] || null,
        is_active: false
      })
      .returning()
      .execute();

    // Try to delete already inactive student
    const result = await deleteStudent(createdStudent.id);

    // Should still return success as the operation completed
    expect(result.success).toBe(true);

    // Verify student remains inactive
    const [updatedStudent] = await db.select()
      .from(studentsTable)
      .where(eq(studentsTable.id, createdStudent.id))
      .execute();

    expect(updatedStudent.is_active).toBe(false);
  });
});
