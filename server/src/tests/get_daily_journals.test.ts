
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable, dailyJournalsTable } from '../db/schema';
import { getDailyJournalsByClass, getDailyJournalById } from '../handlers/get_daily_journals';

describe('getDailyJournals', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getDailyJournalsByClass', () => {
    it('should return daily journals for specific class and batch', async () => {
      // Create test teacher first
      const teacherResult = await db.insert(teachersTable)
        .values({
          username: 'testteacher',
          password_hash: 'hashed_password',
          full_name: 'Test Teacher',
          email: 'teacher@test.com',
          role: 'TEACHER'
        })
        .returning()
        .execute();

      const teacherId = teacherResult[0].id;

      // Create test daily journals - use string dates for date columns
      await db.insert(dailyJournalsTable)
        .values([
          {
            class_name: '10A',
            batch_year: 2024,
            journal_date: '2024-01-15',
            material_topic: 'Mathematics - Algebra',
            content: 'Introduction to quadratic equations',
            teacher_id: teacherId
          },
          {
            class_name: '10A',
            batch_year: 2024,
            journal_date: '2024-01-16',
            material_topic: 'Mathematics - Algebra',
            content: 'Solving quadratic equations',
            teacher_id: teacherId
          },
          {
            class_name: '10B',
            batch_year: 2024,
            journal_date: '2024-01-15',
            material_topic: 'Physics - Motion',
            content: 'Newton\'s laws of motion',
            teacher_id: teacherId
          }
        ])
        .execute();

      const results = await getDailyJournalsByClass('10A', 2024);

      expect(results).toHaveLength(2);
      results.forEach(journal => {
        expect(journal.class_name).toEqual('10A');
        expect(journal.batch_year).toEqual(2024);
        expect(journal.teacher_id).toEqual(teacherId);
        expect(journal.id).toBeDefined();
        expect(journal.created_at).toBeInstanceOf(Date);
        expect(journal.updated_at).toBeInstanceOf(Date);
        expect(journal.journal_date).toBeInstanceOf(Date);
      });

      // Verify specific content
      const algebraJournals = results.filter(j => j.material_topic === 'Mathematics - Algebra');
      expect(algebraJournals).toHaveLength(2);
    });

    it('should return empty array when no journals found for class', async () => {
      const results = await getDailyJournalsByClass('NonExistent', 2024);
      expect(results).toHaveLength(0);
    });

    it('should filter correctly by both class and batch year', async () => {
      // Create test teacher
      const teacherResult = await db.insert(teachersTable)
        .values({
          username: 'testteacher',
          password_hash: 'hashed_password',
          full_name: 'Test Teacher',
          email: null,
          role: 'TEACHER'
        })
        .returning()
        .execute();

      const teacherId = teacherResult[0].id;

      // Create journals for different batches
      await db.insert(dailyJournalsTable)
        .values([
          {
            class_name: '10A',
            batch_year: 2023,
            journal_date: '2023-01-15',
            material_topic: 'Old topic',
            content: 'Old content',
            teacher_id: teacherId
          },
          {
            class_name: '10A',
            batch_year: 2024,
            journal_date: '2024-01-15',
            material_topic: 'New topic',
            content: 'New content',
            teacher_id: teacherId
          }
        ])
        .execute();

      const results2023 = await getDailyJournalsByClass('10A', 2023);
      const results2024 = await getDailyJournalsByClass('10A', 2024);

      expect(results2023).toHaveLength(1);
      expect(results2024).toHaveLength(1);
      expect(results2023[0].batch_year).toEqual(2023);
      expect(results2024[0].batch_year).toEqual(2024);
    });
  });

  describe('getDailyJournalById', () => {
    it('should return daily journal by ID', async () => {
      // Create test teacher
      const teacherResult = await db.insert(teachersTable)
        .values({
          username: 'testteacher',
          password_hash: 'hashed_password',
          full_name: 'Test Teacher',
          email: 'teacher@test.com',
          role: 'TEACHER'
        })
        .returning()
        .execute();

      const teacherId = teacherResult[0].id;

      // Create test daily journal - use string date
      const journalResult = await db.insert(dailyJournalsTable)
        .values({
          class_name: '10A',
          batch_year: 2024,
          journal_date: '2024-01-15',
          material_topic: 'Mathematics - Algebra',
          content: 'Introduction to quadratic equations',
          teacher_id: teacherId
        })
        .returning()
        .execute();

      const journalId = journalResult[0].id;

      const result = await getDailyJournalById(journalId);

      expect(result).toBeDefined();
      expect(result!.id).toEqual(journalId);
      expect(result!.class_name).toEqual('10A');
      expect(result!.batch_year).toEqual(2024);
      expect(result!.material_topic).toEqual('Mathematics - Algebra');
      expect(result!.content).toEqual('Introduction to quadratic equations');
      expect(result!.teacher_id).toEqual(teacherId);
      expect(result!.journal_date).toBeInstanceOf(Date);
      expect(result!.created_at).toBeInstanceOf(Date);
      expect(result!.updated_at).toBeInstanceOf(Date);
    });

    it('should return null when journal not found', async () => {
      const result = await getDailyJournalById(999);
      expect(result).toBeNull();
    });

    it('should return correct journal when multiple exist', async () => {
      // Create test teacher
      const teacherResult = await db.insert(teachersTable)
        .values({
          username: 'testteacher',
          password_hash: 'hashed_password',
          full_name: 'Test Teacher',
          email: null,
          role: 'TEACHER'
        })
        .returning()
        .execute();

      const teacherId = teacherResult[0].id;

      // Create multiple journals
      const journalResults = await db.insert(dailyJournalsTable)
        .values([
          {
            class_name: '10A',
            batch_year: 2024,
            journal_date: '2024-01-15',
            material_topic: 'First Topic',
            content: 'First content',
            teacher_id: teacherId
          },
          {
            class_name: '10B',
            batch_year: 2024,
            journal_date: '2024-01-16',
            material_topic: 'Second Topic',
            content: 'Second content',
            teacher_id: teacherId
          }
        ])
        .returning()
        .execute();

      const firstJournalId = journalResults[0].id;
      const secondJournalId = journalResults[1].id;

      const firstResult = await getDailyJournalById(firstJournalId);
      const secondResult = await getDailyJournalById(secondJournalId);

      expect(firstResult!.id).toEqual(firstJournalId);
      expect(firstResult!.material_topic).toEqual('First Topic');
      expect(firstResult!.class_name).toEqual('10A');

      expect(secondResult!.id).toEqual(secondJournalId);
      expect(secondResult!.material_topic).toEqual('Second Topic');
      expect(secondResult!.class_name).toEqual('10B');
    });
  });
});
