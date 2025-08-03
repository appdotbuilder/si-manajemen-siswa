
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable, assessmentTypesTable, assessmentRubricsTable } from '../db/schema';
import { type CreateTeacherInput, type CreateAssessmentTypeInput, type CreateAssessmentRubricInput } from '../schema';
import { getAssessmentRubricsByType } from '../handlers/get_assessment_rubrics';

// Test data
const testTeacher: CreateTeacherInput = {
  username: 'testteacher',
  password: 'password123',
  full_name: 'Test Teacher',
  email: 'teacher@test.com',
  role: 'TEACHER'
};

const testAssessmentType: CreateAssessmentTypeInput = {
  name: 'Mid-term Exam',
  description: 'Mid-semester assessment',
  class_name: '10A',
  batch_year: 2024,
  weight_percentage: 35.5,
  created_by: 1 // Will be set after teacher creation
};

const testRubric1: CreateAssessmentRubricInput = {
  assessment_type_id: 1, // Will be set after assessment type creation
  criteria_name: 'Mathematical Problem Solving',
  description: 'Ability to solve complex mathematical problems',
  max_score: 100.0,
  min_score: 0.0
};

const testRubric2: CreateAssessmentRubricInput = {
  assessment_type_id: 1, // Will be set after assessment type creation
  criteria_name: 'Analytical Thinking',
  description: 'Critical thinking and analysis skills',
  max_score: 50.0,
  min_score: 10.0
};

describe('getAssessmentRubricsByType', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch assessment rubrics for a specific assessment type', async () => {
    // Create teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: testTeacher.password,
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .returning()
      .execute();

    // Create assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: testAssessmentType.name,
        description: testAssessmentType.description,
        class_name: testAssessmentType.class_name,
        batch_year: testAssessmentType.batch_year,
        weight_percentage: testAssessmentType.weight_percentage.toString(),
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    // Create assessment rubrics
    await db.insert(assessmentRubricsTable)
      .values([
        {
          assessment_type_id: assessmentTypeResult[0].id,
          criteria_name: testRubric1.criteria_name,
          description: testRubric1.description,
          max_score: testRubric1.max_score.toString(),
          min_score: testRubric1.min_score.toString()
        },
        {
          assessment_type_id: assessmentTypeResult[0].id,
          criteria_name: testRubric2.criteria_name,
          description: testRubric2.description,
          max_score: testRubric2.max_score.toString(),
          min_score: testRubric2.min_score.toString()
        }
      ])
      .execute();

    const results = await getAssessmentRubricsByType(assessmentTypeResult[0].id);

    expect(results).toHaveLength(2);
    
    // Check first rubric
    const rubric1 = results.find(r => r.criteria_name === 'Mathematical Problem Solving');
    expect(rubric1).toBeDefined();
    expect(rubric1!.assessment_type_id).toEqual(assessmentTypeResult[0].id);
    expect(rubric1!.description).toEqual('Ability to solve complex mathematical problems');
    expect(rubric1!.max_score).toEqual(100.0);
    expect(rubric1!.min_score).toEqual(0.0);
    expect(typeof rubric1!.max_score).toBe('number');
    expect(typeof rubric1!.min_score).toBe('number');
    expect(rubric1!.created_at).toBeInstanceOf(Date);

    // Check second rubric
    const rubric2 = results.find(r => r.criteria_name === 'Analytical Thinking');
    expect(rubric2).toBeDefined();
    expect(rubric2!.assessment_type_id).toEqual(assessmentTypeResult[0].id);
    expect(rubric2!.description).toEqual('Critical thinking and analysis skills');
    expect(rubric2!.max_score).toEqual(50.0);
    expect(rubric2!.min_score).toEqual(10.0);
    expect(typeof rubric2!.max_score).toBe('number');
    expect(typeof rubric2!.min_score).toBe('number');
  });

  it('should return empty array when assessment type has no rubrics', async () => {
    // Create teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: testTeacher.password,
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .returning()
      .execute();

    // Create assessment type without rubrics
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: testAssessmentType.name,
        description: testAssessmentType.description,
        class_name: testAssessmentType.class_name,
        batch_year: testAssessmentType.batch_year,
        weight_percentage: testAssessmentType.weight_percentage.toString(),
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    const results = await getAssessmentRubricsByType(assessmentTypeResult[0].id);

    expect(results).toHaveLength(0);
    expect(Array.isArray(results)).toBe(true);
  });

  it('should return empty array for non-existent assessment type', async () => {
    const results = await getAssessmentRubricsByType(999);

    expect(results).toHaveLength(0);
    expect(Array.isArray(results)).toBe(true);
  });

  it('should only return rubrics for the specified assessment type', async () => {
    // Create teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: testTeacher.password,
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .returning()
      .execute();

    // Create two different assessment types
    const assessmentType1Result = await db.insert(assessmentTypesTable)
      .values({
        name: 'Mid-term Exam',
        description: 'Mid-semester assessment',
        class_name: '10A',
        batch_year: 2024,
        weight_percentage: '35.5',
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    const assessmentType2Result = await db.insert(assessmentTypesTable)
      .values({
        name: 'Final Exam',
        description: 'Final semester assessment',
        class_name: '10A',
        batch_year: 2024,
        weight_percentage: '45.0',
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    // Create rubrics for both assessment types
    await db.insert(assessmentRubricsTable)
      .values([
        {
          assessment_type_id: assessmentType1Result[0].id,
          criteria_name: 'Mid-term Problem Solving',
          description: 'Mid-term assessment criteria',
          max_score: '100.0',
          min_score: '0.0'
        },
        {
          assessment_type_id: assessmentType2Result[0].id,
          criteria_name: 'Final Problem Solving',
          description: 'Final assessment criteria',
          max_score: '100.0',
          min_score: '0.0'
        }
      ])
      .execute();

    // Fetch rubrics for first assessment type only
    const results = await getAssessmentRubricsByType(assessmentType1Result[0].id);

    expect(results).toHaveLength(1);
    expect(results[0].criteria_name).toEqual('Mid-term Problem Solving');
    expect(results[0].assessment_type_id).toEqual(assessmentType1Result[0].id);
    
    // Ensure we don't get rubrics from the other assessment type
    const finalRubric = results.find(r => r.criteria_name === 'Final Problem Solving');
    expect(finalRubric).toBeUndefined();
  });

  it('should handle numeric conversions correctly', async () => {
    // Create teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: testTeacher.username,
        password_hash: testTeacher.password,
        full_name: testTeacher.full_name,
        email: testTeacher.email,
        role: testTeacher.role
      })
      .returning()
      .execute();

    // Create assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: testAssessmentType.name,
        description: testAssessmentType.description,
        class_name: testAssessmentType.class_name,
        batch_year: testAssessmentType.batch_year,
        weight_percentage: testAssessmentType.weight_percentage.toString(),
        created_by: teacherResult[0].id
      })
      .returning()
      .execute();

    // Create rubric with decimal scores
    await db.insert(assessmentRubricsTable)
      .values({
        assessment_type_id: assessmentTypeResult[0].id,
        criteria_name: 'Decimal Score Test',
        description: 'Testing decimal score conversion',
        max_score: '87.75',
        min_score: '12.25'
      })
      .execute();

    const results = await getAssessmentRubricsByType(assessmentTypeResult[0].id);

    expect(results).toHaveLength(1);
    expect(results[0].max_score).toEqual(87.75);
    expect(results[0].min_score).toEqual(12.25);
    expect(typeof results[0].max_score).toBe('number');
    expect(typeof results[0].min_score).toBe('number');
  });
});
