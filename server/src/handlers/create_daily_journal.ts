
import { db } from '../db';
import { dailyJournalsTable } from '../db/schema';
import { type CreateDailyJournalInput, type DailyJournal } from '../schema';

export const createDailyJournal = async (input: CreateDailyJournalInput): Promise<DailyJournal> => {
  try {
    // Insert daily journal record
    const result = await db.insert(dailyJournalsTable)
      .values({
        class_name: input.class_name,
        batch_year: input.batch_year,
        journal_date: input.journal_date.toISOString().split('T')[0], // Convert Date to YYYY-MM-DD string
        material_topic: input.material_topic,
        content: input.content,
        teacher_id: input.teacher_id
      })
      .returning()
      .execute();

    const journal = result[0];
    return {
      ...journal,
      // Convert date string back to Date object
      journal_date: new Date(journal.journal_date),
      created_at: journal.created_at,
      updated_at: journal.updated_at
    };
  } catch (error) {
    console.error('Daily journal creation failed:', error);
    throw error;
  }
};
