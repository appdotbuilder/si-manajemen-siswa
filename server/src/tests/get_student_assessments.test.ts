
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  teachersTable, 
  studentsTable, 
  assessmentTypesTable, 
  assessmentRubricsTable, 
  studentAssessmentsTable 
} from '../db/schema';
import { getStudentAssessmentsByStudent, getStudentAssessmentsByRubric } from '../handlers/get_student_assessments';

describe('getStudentAssessments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let teacherId: number;
  let studentId1: number; 
  let studentId2: number;
  let assessmentTypeId: number;
  let rubricId1: number;
  let rubricId2: number;

  beforeEach(async () => {
    // Create teacher
    const teacher = await db.insert(teachersTable)
      .values({
        username: 'teacher1',
        password_hash: 'hash123',
        full_name: 'Teacher One',
        email: 'teacher1@school.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();
    teacherId = teacher[0].id;

    // Create students
    const students = await db.insert(studentsTable)
      .values([
        {
          full_name: 'Student One',
          class_name: '10A',
          batch_year: 2024,
          gender: 'MALE'
        },
        {
          full_name: 'Student Two', 
          class_name: '10A',
          batch_year: 2024,
          gender: 'FEMALE'
        }
      ])
      .returning()
      .execute();
    studentId1 = students[0].id;
    studentId2 = students[1].id;

    // Create assessment type
    const assessmentType = await db.insert(assessmentTypesTable)
      .values({
        name: 'Math Quiz',
        class_name: '10A',
        batch_year: 2024,
        weight_percentage: '25.00',
        created_by: teacherId
      })
      .returning()
      .execute();
    assessmentTypeId = assessmentType[0].id;

    // Create rubrics
    const rubrics = await db.insert(assessmentRubricsTable)
      .values([
        {
          assessment_type_id: assessmentTypeId,
          criteria_name: 'Problem Solving',
          max_score: '100.00',
          min_score: '0.00'
        },
        {
          assessment_type_id: assessmentTypeId,
          criteria_name: 'Mathematical Reasoning',
          max_score: '100.00',
          min_score: '0.00'
        }
      ])
      .returning()
      .execute();
    rubricId1 = rubrics[0].id;
    rubricId2 = rubrics[1].id;
  });

  describe('getStudentAssessmentsByStudent', () => {
    it('should return empty array when student has no assessments', async () => {
      const result = await getStudentAssessmentsByStudent(studentId1);
      expect(result).toEqual([]);
    });

    it('should return all assessments for a specific student', async () => {
      // Create assessments for student 1 (dates as strings)
      await db.insert(studentAssessmentsTable)
        .values([
          {
            student_id: studentId1,
            assessment_rubric_id: rubricId1,
            score: '85.50',
            notes: 'Good work',
            assessed_by: teacherId,
            assessment_date: '2024-01-15'
          },
          {
            student_id: studentId1,
            assessment_rubric_id: rubricId2,
            score: '92.75',
            notes: 'Excellent reasoning',
            assessed_by: teacherId,
            assessment_date: '2024-01-16'
          }
        ])
        .execute();

      // Create assessment for student 2 (should not be returned)
      await db.insert(studentAssessmentsTable)
        .values({
          student_id: studentId2,
          assessment_rubric_id: rubricId1,
          score: '78.00',
          assessed_by: teacherId,
          assessment_date: '2024-01-15'
        })
        .execute();

      const result = await getStudentAssessmentsByStudent(studentId1);

      expect(result).toHaveLength(2);
      expect(result[0].student_id).toBe(studentId1);
      expect(result[0].score).toBe(85.5);
      expect(typeof result[0].score).toBe('number');
      expect(result[0].notes).toBe('Good work');
      expect(result[0].assessment_date).toBeInstanceOf(Date);
      
      expect(result[1].student_id).toBe(studentId1);
      expect(result[1].score).toBe(92.75);
      expect(typeof result[1].score).toBe('number');
      expect(result[1].notes).toBe('Excellent reasoning');
      expect(result[1].assessment_date).toBeInstanceOf(Date);
    });

    it('should handle numeric score conversion correctly', async () => {
      await db.insert(studentAssessmentsTable)
        .values({
          student_id: studentId1,
          assessment_rubric_id: rubricId1,
          score: '95.25',
          assessed_by: teacherId,
          assessment_date: '2024-01-15'
        })
        .execute();

      const result = await getStudentAssessmentsByStudent(studentId1);

      expect(result).toHaveLength(1);
      expect(result[0].score).toBe(95.25);
      expect(typeof result[0].score).toBe('number');
      expect(result[0].assessment_date).toBeInstanceOf(Date);
    });
  });

  describe('getStudentAssessmentsByRubric', () => {
    it('should return empty array when rubric has no assessments', async () => {
      const result = await getStudentAssessmentsByRubric(rubricId1);
      expect(result).toEqual([]);
    });

    it('should return all assessments for a specific rubric', async () => {
      // Create assessments for rubric 1 (dates as strings)
      await db.insert(studentAssessmentsTable)
        .values([
          {
            student_id: studentId1,
            assessment_rubric_id: rubricId1,
            score: '85.50',
            notes: 'Student 1 performance',
            assessed_by: teacherId,
            assessment_date: '2024-01-15'
          },
          {
            student_id: studentId2,
            assessment_rubric_id: rubricId1,
            score: '78.25',
            notes: 'Student 2 performance',
            assessed_by: teacherId,
            assessment_date: '2024-01-15'
          }
        ])
        .execute();

      // Create assessment for rubric 2 (should not be returned)
      await db.insert(studentAssessmentsTable)
        .values({
          student_id: studentId1,
          assessment_rubric_id: rubricId2,
          score: '92.00',
          assessed_by: teacherId,
          assessment_date: '2024-01-16'
        })
        .execute();

      const result = await getStudentAssessmentsByRubric(rubricId1);

      expect(result).toHaveLength(2);
      expect(result[0].assessment_rubric_id).toBe(rubricId1);
      expect(result[0].student_id).toBe(studentId1);
      expect(result[0].score).toBe(85.5);
      expect(typeof result[0].score).toBe('number');
      expect(result[0].assessment_date).toBeInstanceOf(Date);
      
      expect(result[1].assessment_rubric_id).toBe(rubricId1);
      expect(result[1].student_id).toBe(studentId2);
      expect(result[1].score).toBe(78.25);
      expect(typeof result[1].score).toBe('number');
      expect(result[1].assessment_date).toBeInstanceOf(Date);
    });

    it('should handle multiple rubrics correctly', async () => {
      await db.insert(studentAssessmentsTable)
        .values([
          {
            student_id: studentId1,
            assessment_rubric_id: rubricId1,
            score: '85.00',
            assessed_by: teacherId,
            assessment_date: '2024-01-15'
          },
          {
            student_id: studentId1,
            assessment_rubric_id: rubricId2,
            score: '90.00',
            assessed_by: teacherId,
            assessment_date: '2024-01-15'
          }
        ])
        .execute();

      const rubric1Results = await getStudentAssessmentsByRubric(rubricId1);
      const rubric2Results = await getStudentAssessmentsByRubric(rubricId2);

      expect(rubric1Results).toHaveLength(1);
      expect(rubric1Results[0].assessment_rubric_id).toBe(rubricId1);
      expect(rubric1Results[0].score).toBe(85);
      expect(rubric1Results[0].assessment_date).toBeInstanceOf(Date);

      expect(rubric2Results).toHaveLength(1);
      expect(rubric2Results[0].assessment_rubric_id).toBe(rubricId2);
      expect(rubric2Results[0].score).toBe(90);
      expect(rubric2Results[0].assessment_date).toBeInstanceOf(Date);
    });
  });
});
