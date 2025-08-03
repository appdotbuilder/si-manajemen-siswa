
import { db } from '../db';
import { dailyJournalsTable } from '../db/schema';
import { type DailyJournal } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getDailyJournalsByClass(className: string, batchYear: number): Promise<DailyJournal[]> {
  try {
    const results = await db.select()
      .from(dailyJournalsTable)
      .where(and(
        eq(dailyJournalsTable.class_name, className),
        eq(dailyJournalsTable.batch_year, batchYear)
      ))
      .execute();

    // Convert date strings to Date objects for the schema
    return results.map(result => ({
      ...result,
      journal_date: new Date(result.journal_date)
    }));
  } catch (error) {
    console.error('Failed to fetch daily journals by class:', error);
    throw error;
  }
}

export async function getDailyJournalById(id: number): Promise<DailyJournal | null> {
  try {
    const results = await db.select()
      .from(dailyJournalsTable)
      .where(eq(dailyJournalsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    // Convert date string to Date object for the schema
    const result = results[0];
    return {
      ...result,
      journal_date: new Date(result.journal_date)
    };
  } catch (error) {
    console.error('Failed to fetch daily journal by ID:', error);
    throw error;
  }
}
