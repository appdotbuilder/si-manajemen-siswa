
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { dailyJournalsTable, teachersTable } from '../db/schema';
import { type CreateDailyJournalInput } from '../schema';
import { createDailyJournal } from '../handlers/create_daily_journal';
import { eq } from 'drizzle-orm';

describe('createDailyJournal', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a daily journal', async () => {
    // Create prerequisite teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher1',
        password_hash: 'hashed_password',
        full_name: 'Test Teacher',
        email: 'teacher@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();

    const teacher = teacherResult[0];

    const testInput: CreateDailyJournalInput = {
      class_name: '10A',
      batch_year: 2024,
      journal_date: new Date('2024-01-15'),
      material_topic: 'Introduction to Mathematics',
      content: 'Today we covered basic algebra and linear equations. Students showed good understanding.',
      teacher_id: teacher.id
    };

    const result = await createDailyJournal(testInput);

    // Basic field validation
    expect(result.class_name).toEqual('10A');
    expect(result.batch_year).toEqual(2024);
    expect(result.journal_date).toBeInstanceOf(Date);
    expect(result.journal_date.toISOString().split('T')[0]).toEqual('2024-01-15');
    expect(result.material_topic).toEqual('Introduction to Mathematics');
    expect(result.content).toEqual(testInput.content);
    expect(result.teacher_id).toEqual(teacher.id);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save daily journal to database', async () => {
    // Create prerequisite teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher2',
        password_hash: 'hashed_password',
        full_name: 'Another Teacher',
        email: 'teacher2@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();

    const teacher = teacherResult[0];

    const testInput: CreateDailyJournalInput = {
      class_name: '11B',
      batch_year: 2023,
      journal_date: new Date('2024-02-20'),
      material_topic: 'Physics - Motion',
      content: 'Discussed Newton\'s laws of motion with practical examples.',
      teacher_id: teacher.id
    };

    const result = await createDailyJournal(testInput);

    // Query using proper drizzle syntax
    const journals = await db.select()
      .from(dailyJournalsTable)
      .where(eq(dailyJournalsTable.id, result.id))
      .execute();

    expect(journals).toHaveLength(1);
    expect(journals[0].class_name).toEqual('11B');
    expect(journals[0].batch_year).toEqual(2023);
    expect(journals[0].material_topic).toEqual('Physics - Motion');
    expect(journals[0].content).toEqual(testInput.content);
    expect(journals[0].teacher_id).toEqual(teacher.id);
    expect(journals[0].created_at).toBeInstanceOf(Date);
    expect(journals[0].updated_at).toBeInstanceOf(Date);
    // Verify date is stored correctly
    expect(new Date(journals[0].journal_date).toISOString().split('T')[0]).toEqual('2024-02-20');
  });

  it('should throw error when teacher does not exist', async () => {
    const testInput: CreateDailyJournalInput = {
      class_name: '12C',
      batch_year: 2024,
      journal_date: new Date('2024-03-10'),
      material_topic: 'Chemistry - Organic Compounds',
      content: 'Introduction to hydrocarbons and their properties.',
      teacher_id: 999 // Non-existent teacher
    };

    await expect(createDailyJournal(testInput)).rejects.toThrow(/foreign key constraint/i);
  });

  it('should handle different date formats correctly', async () => {
    // Create prerequisite teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher3',
        password_hash: 'hashed_password',
        full_name: 'Date Test Teacher',
        email: 'teacher3@test.com',
        role: 'HEAD_TEACHER'
      })
      .returning()
      .execute();

    const teacher = teacherResult[0];

    const testInput: CreateDailyJournalInput = {
      class_name: '9A',
      batch_year: 2025,
      journal_date: new Date('2024-12-25'),
      material_topic: 'Biology - Cell Structure',
      content: 'Explored plant and animal cell differences under microscope.',
      teacher_id: teacher.id
    };

    const result = await createDailyJournal(testInput);

    expect(result.journal_date).toBeInstanceOf(Date);
    expect(result.journal_date.getFullYear()).toEqual(2024);
    expect(result.journal_date.getMonth()).toEqual(11); // December is month 11
    expect(result.journal_date.getDate()).toEqual(25);
  });
});
