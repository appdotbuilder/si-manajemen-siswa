
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assessmentRubricsTable, assessmentTypesTable, teachersTable } from '../db/schema';
import { type CreateAssessmentRubricInput } from '../schema';
import { createAssessmentRubric } from '../handlers/create_assessment_rubric';
import { eq } from 'drizzle-orm';

describe('createAssessmentRubric', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an assessment rubric', async () => {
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

    // Create prerequisite assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Midterm Exam',
        description: 'Mid-semester examination',
        class_name: '10A',
        batch_year: 2024,
        weight_percentage: '50.00',
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    const testInput: CreateAssessmentRubricInput = {
      assessment_type_id: assessmentTypeResult[0].id,
      criteria_name: 'Mathematical Problem Solving',
      description: 'Ability to solve complex mathematical problems',
      max_score: 100.0,
      min_score: 0.0
    };

    const result = await createAssessmentRubric(testInput);

    // Basic field validation
    expect(result.assessment_type_id).toEqual(assessmentTypeResult[0].id);
    expect(result.criteria_name).toEqual('Mathematical Problem Solving');
    expect(result.description).toEqual('Ability to solve complex mathematical problems');
    expect(result.max_score).toEqual(100.0);
    expect(result.min_score).toEqual(0.0);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify numeric types
    expect(typeof result.max_score).toBe('number');
    expect(typeof result.min_score).toBe('number');
  });

  it('should save assessment rubric to database', async () => {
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

    // Create prerequisite assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Final Exam',
        description: 'End-semester examination',
        class_name: '11B',
        batch_year: 2024,
        weight_percentage: '60.00',
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    const testInput: CreateAssessmentRubricInput = {
      assessment_type_id: assessmentTypeResult[0].id,
      criteria_name: 'Essay Writing',
      description: 'Quality of written expression and argumentation',
      max_score: 25.5,
      min_score: 0.0
    };

    const result = await createAssessmentRubric(testInput);

    // Query database to verify record was saved
    const rubrics = await db.select()
      .from(assessmentRubricsTable)
      .where(eq(assessmentRubricsTable.id, result.id))
      .execute();

    expect(rubrics).toHaveLength(1);
    expect(rubrics[0].assessment_type_id).toEqual(assessmentTypeResult[0].id);
    expect(rubrics[0].criteria_name).toEqual('Essay Writing');
    expect(rubrics[0].description).toEqual('Quality of written expression and argumentation');
    expect(parseFloat(rubrics[0].max_score)).toEqual(25.5);
    expect(parseFloat(rubrics[0].min_score)).toEqual(0.0);
    expect(rubrics[0].created_at).toBeInstanceOf(Date);
    expect(rubrics[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle null description', async () => {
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

    // Create prerequisite assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Quiz',
        description: null,
        class_name: '9A',
        batch_year: 2024,
        weight_percentage: '15.00',
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    const testInput: CreateAssessmentRubricInput = {
      assessment_type_id: assessmentTypeResult[0].id,
      criteria_name: 'Quick Response',
      description: null,
      max_score: 10.0,
      min_score: 0.0
    };

    const result = await createAssessmentRubric(testInput);

    expect(result.description).toBeNull();
    expect(result.criteria_name).toEqual('Quick Response');
    expect(result.max_score).toEqual(10.0);
    expect(result.min_score).toEqual(0.0);
  });

  it('should throw error when assessment type does not exist', async () => {
    const testInput: CreateAssessmentRubricInput = {
      assessment_type_id: 999, // Non-existent assessment type
      criteria_name: 'Test Criteria',
      description: 'Test description',
      max_score: 100.0,
      min_score: 0.0
    };

    await expect(createAssessmentRubric(testInput)).rejects.toThrow(/assessment type.*not found/i);
  });

  it('should handle decimal scores correctly', async () => {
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

    // Create prerequisite assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Practical Assessment',
        description: 'Hands-on evaluation',
        class_name: '12A',
        batch_year: 2024,
        weight_percentage: '30.25',
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    const testInput: CreateAssessmentRubricInput = {
      assessment_type_id: assessmentTypeResult[0].id,
      criteria_name: 'Practical Skills',
      description: 'Demonstration of practical abilities',
      max_score: 87.75,
      min_score: 12.25
    };

    const result = await createAssessmentRubric(testInput);

    expect(result.max_score).toEqual(87.75);
    expect(result.min_score).toEqual(12.25);
    expect(typeof result.max_score).toBe('number');
    expect(typeof result.min_score).toBe('number');

    // Verify precision is maintained in database
    const rubrics = await db.select()
      .from(assessmentRubricsTable)
      .where(eq(assessmentRubricsTable.id, result.id))
      .execute();

    expect(parseFloat(rubrics[0].max_score)).toEqual(87.75);
    expect(parseFloat(rubrics[0].min_score)).toEqual(12.25);
  });
});
