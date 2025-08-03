
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assessmentTypesTable, teachersTable } from '../db/schema';
import { type CreateTeacherInput, type CreateAssessmentTypeInput } from '../schema';
import { getAssessmentTypesByClass } from '../handlers/get_assessment_types';
import { eq, and } from 'drizzle-orm';

// Test data
const testTeacher: CreateTeacherInput = {
  username: 'testteacher',
  password: 'password123',
  full_name: 'Test Teacher',
  email: 'test@example.com',
  role: 'TEACHER'
};

const testAssessmentType1: CreateAssessmentTypeInput = {
  name: 'Quiz 1',
  description: 'First quiz of the semester',
  class_name: '5A',
  batch_year: 2024,
  weight_percentage: 15.5,
  created_by: 1
};

const testAssessmentType2: CreateAssessmentTypeInput = {
  name: 'Midterm Exam',
  description: 'Midterm examination',
  class_name: '5A',
  batch_year: 2024,
  weight_percentage: 30.0,
  created_by: 1
};

const testAssessmentType3: CreateAssessmentTypeInput = {
  name: 'Final Project',
  description: 'Final project submission',
  class_name: '5B',
  batch_year: 2024,
  weight_percentage: 40.0,
  created_by: 1
};

describe('getAssessmentTypesByClass', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return assessment types for specific class and batch', async () => {
    // Create prerequisite teacher
    await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: 'hashed_password',
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .execute();

    // Create test assessment types
    await db.insert(assessmentTypesTable)
      .values([
        {
          ...testAssessmentType1,
          weight_percentage: testAssessmentType1.weight_percentage.toString()
        },
        {
          ...testAssessmentType2,
          weight_percentage: testAssessmentType2.weight_percentage.toString()
        },
        {
          ...testAssessmentType3,
          weight_percentage: testAssessmentType3.weight_percentage.toString()
        }
      ])
      .execute();

    const results = await getAssessmentTypesByClass('5A', 2024);

    expect(results).toHaveLength(2);
    
    // Verify first assessment type
    const quiz = results.find(a => a.name === 'Quiz 1');
    expect(quiz).toBeDefined();
    expect(quiz!.description).toEqual('First quiz of the semester');
    expect(quiz!.class_name).toEqual('5A');
    expect(quiz!.batch_year).toEqual(2024);
    expect(quiz!.weight_percentage).toEqual(15.5);
    expect(typeof quiz!.weight_percentage).toEqual('number');
    expect(quiz!.created_by).toEqual(1);
    expect(quiz!.id).toBeDefined();
    expect(quiz!.created_at).toBeInstanceOf(Date);
    expect(quiz!.updated_at).toBeInstanceOf(Date);

    // Verify second assessment type
    const midterm = results.find(a => a.name === 'Midterm Exam');
    expect(midterm).toBeDefined();
    expect(midterm!.description).toEqual('Midterm examination');
    expect(midterm!.weight_percentage).toEqual(30.0);
    expect(typeof midterm!.weight_percentage).toEqual('number');
  });

  it('should return empty array when no assessment types exist for class', async () => {
    // Create prerequisite teacher
    await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: 'hashed_password',
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .execute();

    const results = await getAssessmentTypesByClass('NonExistentClass', 2024);

    expect(results).toHaveLength(0);
  });

  it('should filter by both class name and batch year correctly', async () => {
    // Create prerequisite teacher
    await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: 'hashed_password',
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .execute();

    // Create assessment types for different classes and years
    await db.insert(assessmentTypesTable)
      .values([
        {
          ...testAssessmentType1,
          weight_percentage: testAssessmentType1.weight_percentage.toString()
        },
        {
          ...testAssessmentType3,
          weight_percentage: testAssessmentType3.weight_percentage.toString()
        },
        {
          ...testAssessmentType1,
          name: 'Different Year Quiz',
          batch_year: 2023,
          weight_percentage: testAssessmentType1.weight_percentage.toString()
        }
      ])
      .execute();

    // Should only return assessment types for 5A, 2024
    const results = await getAssessmentTypesByClass('5A', 2024);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Quiz 1');
    expect(results[0].class_name).toEqual('5A');
    expect(results[0].batch_year).toEqual(2024);
  });

  it('should verify data is correctly saved in database', async () => {
    // Create prerequisite teacher
    await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: 'hashed_password',
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .execute();

    // Create test assessment type
    const insertResult = await db.insert(assessmentTypesTable)
      .values({
        ...testAssessmentType1,
        weight_percentage: testAssessmentType1.weight_percentage.toString()
      })
      .returning()
      .execute();

    const assessmentTypeId = insertResult[0].id;

    // Query database directly to verify
    const dbResults = await db.select()
      .from(assessmentTypesTable)
      .where(eq(assessmentTypesTable.id, assessmentTypeId))
      .execute();

    expect(dbResults).toHaveLength(1);
    expect(dbResults[0].name).toEqual('Quiz 1');
    expect(dbResults[0].class_name).toEqual('5A');
    expect(dbResults[0].batch_year).toEqual(2024);
    expect(parseFloat(dbResults[0].weight_percentage)).toEqual(15.5);
    expect(dbResults[0].created_at).toBeInstanceOf(Date);
  });
});
