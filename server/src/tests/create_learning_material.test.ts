
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { learningMaterialsTable, teachersTable } from '../db/schema';
import { type CreateLearningMaterialInput } from '../schema';
import { createLearningMaterial } from '../handlers/create_learning_material';
import { eq } from 'drizzle-orm';

describe('createLearningMaterial', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testTeacherId: number;

  beforeEach(async () => {
    // Create prerequisite teacher record
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'teacher1',
        password_hash: 'hashedpassword',
        full_name: 'Test Teacher',
        email: 'teacher@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();
    
    testTeacherId = teacherResult[0].id;
  });

  const testInput: CreateLearningMaterialInput = {
    title: 'Math Basics',
    description: 'Introduction to basic mathematics',
    class_name: '10A',
    batch_year: 2024,
    content: 'This material covers basic arithmetic operations...',
    file_url: 'https://example.com/math-basics.pdf',
    created_by: 1 // Will be overridden in tests
  };

  it('should create a learning material', async () => {
    const input = { ...testInput, created_by: testTeacherId };
    const result = await createLearningMaterial(input);

    // Basic field validation
    expect(result.title).toEqual('Math Basics');
    expect(result.description).toEqual('Introduction to basic mathematics');
    expect(result.class_name).toEqual('10A');
    expect(result.batch_year).toEqual(2024);
    expect(result.content).toEqual('This material covers basic arithmetic operations...');
    expect(result.file_url).toEqual('https://example.com/math-basics.pdf');
    expect(result.created_by).toEqual(testTeacherId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save learning material to database', async () => {
    const input = { ...testInput, created_by: testTeacherId };
    const result = await createLearningMaterial(input);

    // Query using proper drizzle syntax
    const materials = await db.select()
      .from(learningMaterialsTable)
      .where(eq(learningMaterialsTable.id, result.id))
      .execute();

    expect(materials).toHaveLength(1);
    expect(materials[0].title).toEqual('Math Basics');
    expect(materials[0].description).toEqual('Introduction to basic mathematics');
    expect(materials[0].class_name).toEqual('10A');
    expect(materials[0].batch_year).toEqual(2024);
    expect(materials[0].content).toEqual('This material covers basic arithmetic operations...');
    expect(materials[0].file_url).toEqual('https://example.com/math-basics.pdf');
    expect(materials[0].created_by).toEqual(testTeacherId);
    expect(materials[0].created_at).toBeInstanceOf(Date);
    expect(materials[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create learning material with null optional fields', async () => {
    const inputWithNulls = {
      title: 'Science Basics',
      description: null,
      class_name: '9B',
      batch_year: 2024,
      content: 'Science fundamentals',
      file_url: null,
      created_by: testTeacherId
    };

    const result = await createLearningMaterial(inputWithNulls);

    expect(result.title).toEqual('Science Basics');
    expect(result.description).toBeNull();
    expect(result.class_name).toEqual('9B');
    expect(result.batch_year).toEqual(2024);
    expect(result.content).toEqual('Science fundamentals');
    expect(result.file_url).toBeNull();
    expect(result.created_by).toEqual(testTeacherId);
    expect(result.id).toBeDefined();
  });

  it('should throw error for non-existent teacher', async () => {
    const input = { ...testInput, created_by: 99999 };

    await expect(createLearningMaterial(input)).rejects.toThrow(/violates foreign key constraint/i);
  });
});
