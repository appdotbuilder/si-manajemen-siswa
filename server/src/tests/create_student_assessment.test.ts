
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { studentAssessmentsTable, studentsTable, teachersTable, assessmentTypesTable, assessmentRubricsTable } from '../db/schema';
import { type CreateStudentAssessmentInput } from '../schema';
import { createStudentAssessment } from '../handlers/create_student_assessment';
import { eq } from 'drizzle-orm';

describe('createStudentAssessment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a student assessment', async () => {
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
    const teacherId = teacherResult[0].id;

    // Create prerequisite student
    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S001',
        full_name: 'Test Student',
        class_name: '10A',
        batch_year: 2024,
        gender: 'MALE',
        address: 'Test Address',
        phone_number: '123456789',
        birth_date: '2010-01-01' // Use string format for date column
      })
      .returning()
      .execute();
    const studentId = studentResult[0].id;

    // Create prerequisite assessment type
    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Quiz',
        description: 'Weekly quiz',
        class_name: '10A',
        batch_year: 2024,
        weight_percentage: '20.00',
        created_by: teacherId
      })
      .returning()
      .execute();
    const assessmentTypeId = assessmentTypeResult[0].id;

    // Create prerequisite assessment rubric
    const rubricResult = await db.insert(assessmentRubricsTable)
      .values({
        assessment_type_id: assessmentTypeId,
        criteria_name: 'Understanding',
        description: 'Student understanding of concepts',
        max_score: '100.00',
        min_score: '0.00'
      })
      .returning()
      .execute();
    const rubricId = rubricResult[0].id;

    const testInput: CreateStudentAssessmentInput = {
      student_id: studentId,
      assessment_rubric_id: rubricId,
      score: 85.5,
      notes: 'Good performance',
      assessed_by: teacherId,
      assessment_date: new Date('2024-01-15')
    };

    const result = await createStudentAssessment(testInput);

    // Basic field validation
    expect(result.student_id).toEqual(studentId);
    expect(result.assessment_rubric_id).toEqual(rubricId);
    expect(result.score).toEqual(85.5);
    expect(typeof result.score).toBe('number');
    expect(result.notes).toEqual('Good performance');
    expect(result.assessed_by).toEqual(teacherId);
    expect(result.assessment_date).toEqual(new Date('2024-01-15'));
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save assessment to database', async () => {
    // Create prerequisite data
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher2',
        password_hash: 'hash456',
        full_name: 'Another Teacher',
        email: 'teacher2@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();
    const teacherId = teacherResult[0].id;

    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S002',
        full_name: 'Another Student',
        class_name: '10B',
        batch_year: 2024,
        gender: 'FEMALE'
      })
      .returning()
      .execute();
    const studentId = studentResult[0].id;

    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Test',
        class_name: '10B',
        batch_year: 2024,
        weight_percentage: '30.00',
        created_by: teacherId
      })
      .returning()
      .execute();
    const assessmentTypeId = assessmentTypeResult[0].id;

    const rubricResult = await db.insert(assessmentRubricsTable)
      .values({
        assessment_type_id: assessmentTypeId,
        criteria_name: 'Problem Solving',
        max_score: '50.00',
        min_score: '0.00'
      })
      .returning()
      .execute();
    const rubricId = rubricResult[0].id;

    const testInput: CreateStudentAssessmentInput = {
      student_id: studentId,
      assessment_rubric_id: rubricId,
      score: 42.75,
      notes: null,
      assessed_by: teacherId,
      assessment_date: new Date('2024-02-10')
    };

    const result = await createStudentAssessment(testInput);

    // Verify data in database
    const assessments = await db.select()
      .from(studentAssessmentsTable)
      .where(eq(studentAssessmentsTable.id, result.id))
      .execute();

    expect(assessments).toHaveLength(1);
    expect(assessments[0].student_id).toEqual(studentId);
    expect(assessments[0].assessment_rubric_id).toEqual(rubricId);
    expect(parseFloat(assessments[0].score)).toEqual(42.75);
    expect(assessments[0].notes).toBeNull();
    expect(assessments[0].assessed_by).toEqual(teacherId);
    expect(assessments[0].assessment_date).toEqual('2024-02-10');
    expect(assessments[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when student does not exist', async () => {
    // Create prerequisite teacher and rubric only
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher3',
        password_hash: 'hash789',
        full_name: 'Test Teacher 3',
        role: 'TEACHER'
      })
      .returning()
      .execute();
    const teacherId = teacherResult[0].id;

    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Assignment',
        class_name: '11A',
        batch_year: 2024,
        weight_percentage: '25.00',
        created_by: teacherId
      })
      .returning()
      .execute();
    const assessmentTypeId = assessmentTypeResult[0].id;

    const rubricResult = await db.insert(assessmentRubricsTable)
      .values({
        assessment_type_id: assessmentTypeId,
        criteria_name: 'Creativity',
        max_score: '20.00',
        min_score: '0.00'
      })
      .returning()
      .execute();
    const rubricId = rubricResult[0].id;

    const testInput: CreateStudentAssessmentInput = {
      student_id: 999, // Non-existent student
      assessment_rubric_id: rubricId,
      score: 15.0,
      notes: null,
      assessed_by: teacherId,
      assessment_date: new Date('2024-03-01')
    };

    await expect(createStudentAssessment(testInput)).rejects.toThrow(/student.*not found/i);
  });

  it('should throw error when assessment rubric does not exist', async () => {
    // Create prerequisite teacher and student only
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher4',
        password_hash: 'hash012',
        full_name: 'Test Teacher 4',
        role: 'TEACHER'
      })
      .returning()
      .execute();
    const teacherId = teacherResult[0].id;

    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S003',
        full_name: 'Test Student 3',
        class_name: '12A',
        batch_year: 2024,
        gender: 'MALE'
      })
      .returning()
      .execute();
    const studentId = studentResult[0].id;

    const testInput: CreateStudentAssessmentInput = {
      student_id: studentId,
      assessment_rubric_id: 999, // Non-existent rubric
      score: 78.5,
      notes: 'Test notes',
      assessed_by: teacherId,
      assessment_date: new Date('2024-03-15')
    };

    await expect(createStudentAssessment(testInput)).rejects.toThrow(/assessment rubric.*not found/i);
  });

  it('should throw error when teacher does not exist', async () => {
    // Create prerequisite student and rubric only
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'temp_teacher',
        password_hash: 'temp_hash',
        full_name: 'Temp Teacher',
        role: 'TEACHER'
      })
      .returning()
      .execute();
    const tempTeacherId = teacherResult[0].id;

    const studentResult = await db.insert(studentsTable)
      .values({
        student_id: 'S004',
        full_name: 'Test Student 4',
        class_name: '9A',
        batch_year: 2024,
        gender: 'FEMALE'
      })
      .returning()
      .execute();
    const studentId = studentResult[0].id;

    const assessmentTypeResult = await db.insert(assessmentTypesTable)
      .values({
        name: 'Exam',
        class_name: '9A',
        batch_year: 2024,
        weight_percentage: '40.00',
        created_by: tempTeacherId
      })
      .returning()
      .execute();
    const assessmentTypeId = assessmentTypeResult[0].id;

    const rubricResult = await db.insert(assessmentRubricsTable)
      .values({
        assessment_type_id: assessmentTypeId,
        criteria_name: 'Knowledge',
        max_score: '100.00',
        min_score: '0.00'
      })
      .returning()
      .execute();
    const rubricId = rubricResult[0].id;

    const testInput: CreateStudentAssessmentInput = {
      student_id: studentId,
      assessment_rubric_id: rubricId,
      score: 92.0,
      notes: 'Excellent work',
      assessed_by: 999, // Non-existent teacher
      assessment_date: new Date('2024-04-01')
    };

    await expect(createStudentAssessment(testInput)).rejects.toThrow(/teacher.*not found/i);
  });
});
