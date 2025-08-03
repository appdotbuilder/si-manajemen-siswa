
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assessmentTypesTable, teachersTable } from '../db/schema';
import { type CreateAssessmentTypeInput } from '../schema';
import { createAssessmentType } from '../handlers/create_assessment_type';
import { eq } from 'drizzle-orm';

describe('createAssessmentType', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let teacherId: number;

  beforeEach(async () => {
    // Create prerequisite teacher
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher1',
        password_hash: 'hash123',
        full_name: 'Test Teacher',
        email: 'teacher@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();

    teacherId = teacherResult[0].id;
  });

  it('should create an assessment type', async () => {
    const testInput: CreateAssessmentTypeInput = {
      name: 'Quiz',
      description: 'Weekly quizzes',
      class_name: '10A',
      batch_year: 2024,
      weight_percentage: 25.5,
      created_by: teacherId
    };

    const result = await createAssessmentType(testInput);

    // Basic field validation
    expect(result.name).toEqual('Quiz');
    expect(result.description).toEqual('Weekly quizzes');
    expect(result.class_name).toEqual('10A');
    expect(result.batch_year).toEqual(2024);
    expect(result.weight_percentage).toEqual(25.5);
    expect(typeof result.weight_percentage).toBe('number');
    expect(result.created_by).toEqual(teacherId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save assessment type to database', async () => {
    const testInput: CreateAssessmentTypeInput = {
      name: 'Final Exam',
      description: null,
      class_name: '11B',
      batch_year: 2024,
      weight_percentage: 40.0,
      created_by: teacherId
    };

    const result = await createAssessmentType(testInput);

    // Query using proper drizzle syntax
    const assessmentTypes = await db.select()
      .from(assessmentTypesTable)
      .where(eq(assessmentTypesTable.id, result.id))
      .execute();

    expect(assessmentTypes).toHaveLength(1);
    expect(assessmentTypes[0].name).toEqual('Final Exam');
    expect(assessmentTypes[0].description).toBeNull();
    expect(assessmentTypes[0].class_name).toEqual('11B');
    expect(assessmentTypes[0].batch_year).toEqual(2024);
    expect(parseFloat(assessmentTypes[0].weight_percentage)).toEqual(40.0);
    expect(assessmentTypes[0].created_by).toEqual(teacherId);
    expect(assessmentTypes[0].created_at).toBeInstanceOf(Date);
    expect(assessmentTypes[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle decimal weight percentages correctly', async () => {
    const testInput: CreateAssessmentTypeInput = {
      name: 'Assignment',
      description: 'Homework assignments',
      class_name: '9C',
      batch_year: 2024,
      weight_percentage: 12.75,
      created_by: teacherId
    };

    const result = await createAssessmentType(testInput);

    expect(result.weight_percentage).toEqual(12.75);
    expect(typeof result.weight_percentage).toBe('number');

    // Verify in database
    const saved = await db.select()
      .from(assessmentTypesTable)
      .where(eq(assessmentTypesTable.id, result.id))
      .execute();

    expect(parseFloat(saved[0].weight_percentage)).toEqual(12.75);
  });

  it('should throw error when teacher does not exist', async () => {
    const testInput: CreateAssessmentTypeInput = {
      name: 'Invalid Assessment',
      description: 'Should fail',
      class_name: '10A',
      batch_year: 2024,
      weight_percentage: 30.0,
      created_by: 99999 // Non-existent teacher ID
    };

    await expect(createAssessmentType(testInput)).rejects.toThrow(/foreign key constraint/i);
  });
});
