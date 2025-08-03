
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable, learningMaterialsTable } from '../db/schema';
import { getLearningMaterialsByClass, getAllLearningMaterials } from '../handlers/get_learning_materials';

describe('getLearningMaterials', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch learning materials by class and batch year', async () => {
    // Create a teacher first (foreign key requirement)
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'testteacher',
        password_hash: 'hashedpassword',
        full_name: 'Test Teacher',
        email: 'teacher@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();

    const teacherId = teacherResult[0].id;

    // Create test learning materials
    await db.insert(learningMaterialsTable)
      .values([
        {
          title: 'Math Basics',
          description: 'Introduction to mathematics',
          class_name: '10A',
          batch_year: 2024,
          content: 'Math content here',
          file_url: 'http://example.com/math.pdf',
          created_by: teacherId
        },
        {
          title: 'Physics Laws',
          description: 'Basic physics principles',
          class_name: '10A',
          batch_year: 2024,
          content: 'Physics content here',
          file_url: null,
          created_by: teacherId
        },
        {
          title: 'Chemistry Intro',
          description: 'Basic chemistry',
          class_name: '10B',
          batch_year: 2024,
          content: 'Chemistry content here',
          file_url: null,
          created_by: teacherId
        }
      ])
      .execute();

    const results = await getLearningMaterialsByClass('10A', 2024);

    expect(results).toHaveLength(2);
    expect(results[0].title).toEqual('Math Basics');
    expect(results[0].class_name).toEqual('10A');
    expect(results[0].batch_year).toEqual(2024);
    expect(results[0].content).toEqual('Math content here');
    expect(results[0].file_url).toEqual('http://example.com/math.pdf');
    expect(results[0].created_by).toEqual(teacherId);
    expect(results[0].id).toBeDefined();
    expect(results[0].created_at).toBeInstanceOf(Date);
    expect(results[0].updated_at).toBeInstanceOf(Date);

    expect(results[1].title).toEqual('Physics Laws');
    expect(results[1].class_name).toEqual('10A');
    expect(results[1].batch_year).toEqual(2024);
    expect(results[1].file_url).toBeNull();
  });

  it('should return empty array when no materials found for class', async () => {
    const results = await getLearningMaterialsByClass('NonExistent', 2024);
    expect(results).toHaveLength(0);
  });

  it('should fetch all learning materials', async () => {
    // Create a teacher first (foreign key requirement)
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'testteacher',
        password_hash: 'hashedpassword',
        full_name: 'Test Teacher',
        email: 'teacher@test.com',
        role: 'TEACHER'
      })
      .returning()
      .execute();

    const teacherId = teacherResult[0].id;

    // Create test learning materials across different classes
    await db.insert(learningMaterialsTable)
      .values([
        {
          title: 'Math Material',
          description: 'Math description',
          class_name: '10A',
          batch_year: 2024,
          content: 'Math content',
          file_url: null,
          created_by: teacherId
        },
        {
          title: 'Science Material',
          description: 'Science description',
          class_name: '10B',
          batch_year: 2024,
          content: 'Science content',
          file_url: 'http://example.com/science.pdf',
          created_by: teacherId
        },
        {
          title: 'History Material',
          description: null,
          class_name: '11A',
          batch_year: 2023,
          content: 'History content',
          file_url: null,
          created_by: teacherId
        }
      ])
      .execute();

    const results = await getAllLearningMaterials();

    expect(results).toHaveLength(3);
    
    // Check that all materials are returned regardless of class/batch
    const titles = results.map(material => material.title);
    expect(titles).toContain('Math Material');
    expect(titles).toContain('Science Material');
    expect(titles).toContain('History Material');

    // Verify structure of first result
    const firstMaterial = results[0];
    expect(firstMaterial.id).toBeDefined();
    expect(firstMaterial.title).toBeDefined();
    expect(firstMaterial.class_name).toBeDefined();
    expect(firstMaterial.batch_year).toBeDefined();
    expect(firstMaterial.content).toBeDefined();
    expect(firstMaterial.created_by).toEqual(teacherId);
    expect(firstMaterial.created_at).toBeInstanceOf(Date);
    expect(firstMaterial.updated_at).toBeInstanceOf(Date);
  });

  it('should return empty array when no materials exist', async () => {
    const results = await getAllLearningMaterials();
    expect(results).toHaveLength(0);
  });

  it('should handle materials with null optional fields', async () => {
    // Create a teacher first
    const teacherResult = await db.insert(teachersTable)
      .values({
        username: 'testteacher',
        password_hash: 'hashedpassword',
        full_name: 'Test Teacher',
        email: null,
        role: 'TEACHER'
      })
      .returning()
      .execute();

    const teacherId = teacherResult[0].id;

    // Create material with null optional fields
    await db.insert(learningMaterialsTable)
      .values({
        title: 'Minimal Material',
        description: null,
        class_name: '10A',
        batch_year: 2024,
        content: 'Basic content',
        file_url: null,
        created_by: teacherId
      })
      .execute();

    const results = await getLearningMaterialsByClass('10A', 2024);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Minimal Material');
    expect(results[0].description).toBeNull();
    expect(results[0].file_url).toBeNull();
    expect(results[0].content).toEqual('Basic content');
  });
});
