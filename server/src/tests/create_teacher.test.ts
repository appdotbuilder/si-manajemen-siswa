import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable } from '../db/schema';
import { type CreateTeacherInput } from '../schema';
import { createTeacher } from '../handlers/create_teacher';
import { eq } from 'drizzle-orm';

const testInput: CreateTeacherInput = {
  username: 'testteacher',
  password: 'testpassword',
  full_name: 'Test Teacher',
  email: 'test@example.com',
  role: 'TEACHER'
};

describe('createTeacher', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a teacher', async () => {
    const result = await createTeacher(testInput);

    expect(result.username).toEqual('testteacher');
    expect(result.full_name).toEqual('Test Teacher');
    expect(result.email).toEqual('test@example.com');
    expect(result.role).toEqual('TEACHER');
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.password_hash).toBeDefined();
    expect(result.password_hash).not.toEqual('testpassword'); // Should be hashed
  });

  it('should save teacher to database', async () => {
    const result = await createTeacher(testInput);

    const teachers = await db.select()
      .from(teachersTable)
      .where(eq(teachersTable.id, result.id))
      .execute();

    expect(teachers).toHaveLength(1);
    expect(teachers[0].username).toEqual('testteacher');
    expect(teachers[0].full_name).toEqual('Test Teacher');
    expect(teachers[0].email).toEqual('test@example.com');
    expect(teachers[0].role).toEqual('TEACHER');
    expect(teachers[0].is_active).toBe(true);
    expect(teachers[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle null email', async () => {
    const inputWithNullEmail: CreateTeacherInput = {
      ...testInput,
      email: null
    };

    const result = await createTeacher(inputWithNullEmail);

    expect(result.email).toBeNull();
    
    const teachers = await db.select()
      .from(teachersTable)
      .where(eq(teachersTable.id, result.id))
      .execute();

    expect(teachers[0].email).toBeNull();
  });

  it('should create teachers with different roles', async () => {
    const adminInput: CreateTeacherInput = {
      ...testInput,
      username: 'admin1',
      role: 'ADMIN'
    };

    const headTeacherInput: CreateTeacherInput = {
      ...testInput,
      username: 'headteacher1',
      role: 'HEAD_TEACHER'
    };

    const adminResult = await createTeacher(adminInput);
    const headTeacherResult = await createTeacher(headTeacherInput);

    expect(adminResult.role).toEqual('ADMIN');
    expect(headTeacherResult.role).toEqual('HEAD_TEACHER');
  });
});