
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable } from '../db/schema';
import { type TeacherLoginInput } from '../schema';
import { loginTeacher } from '../handlers/auth_login';

// Helper to create test teacher
const createTestTeacher = async () => {
  // Simple password hashing for testing (in production use bcrypt.hash)
  const passwordHash = Buffer.from('testpassword').toString('base64');
  
  const result = await db.insert(teachersTable)
    .values({
      username: 'testteacher',
      password_hash: passwordHash,
      full_name: 'Test Teacher',
      email: 'test@example.com',
      role: 'TEACHER',
      is_active: true
    })
    .returning()
    .execute();

  return result[0];
};

const testLoginInput: TeacherLoginInput = {
  username: 'testteacher',
  password: 'testpassword'
};

describe('loginTeacher', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should authenticate valid teacher credentials', async () => {
    const teacher = await createTestTeacher();
    
    const result = await loginTeacher(testLoginInput);

    expect(result.teacher.id).toBe(teacher.id);
    expect(result.teacher.username).toBe('testteacher');
    expect(result.teacher.full_name).toBe('Test Teacher');
    expect(result.teacher.email).toBe('test@example.com');
    expect(result.teacher.role).toBe('TEACHER');
    expect(result.teacher.is_active).toBe(true);
    expect(result.token).toBeDefined();
    expect(typeof result.token).toBe('string');
    expect(result.token.length).toBeGreaterThan(0);
  });

  it('should return valid token format', async () => {
    await createTestTeacher();
    
    const result = await loginTeacher(testLoginInput);

    // Token should be base64 encoded JSON
    expect(result.token).toBeDefined();
    const decoded = JSON.parse(Buffer.from(result.token, 'base64').toString());
    expect(decoded.userId).toBe(result.teacher.id);
    expect(decoded.username).toBe('testteacher');
    expect(decoded.timestamp).toBeDefined();
    expect(typeof decoded.timestamp).toBe('number');
  });

  it('should reject invalid username', async () => {
    await createTestTeacher();
    
    const invalidInput: TeacherLoginInput = {
      username: 'nonexistent',
      password: 'testpassword'
    };

    await expect(loginTeacher(invalidInput)).rejects.toThrow(/invalid username or password/i);
  });

  it('should reject invalid password', async () => {
    await createTestTeacher();
    
    const invalidInput: TeacherLoginInput = {
      username: 'testteacher',
      password: 'wrongpassword'
    };

    await expect(loginTeacher(invalidInput)).rejects.toThrow(/invalid username or password/i);
  });

  it('should reject inactive teacher account', async () => {
    // Create inactive teacher
    const passwordHash = Buffer.from('testpassword').toString('base64');
    
    await db.insert(teachersTable)
      .values({
        username: 'inactiveteacher',
        password_hash: passwordHash,
        full_name: 'Inactive Teacher',
        email: 'inactive@example.com',
        role: 'TEACHER',
        is_active: false
      })
      .execute();

    const inactiveInput: TeacherLoginInput = {
      username: 'inactiveteacher',
      password: 'testpassword'
    };

    await expect(loginTeacher(inactiveInput)).rejects.toThrow(/teacher account is inactive/i);
  });

  it('should authenticate admin teacher', async () => {
    // Create admin teacher
    const passwordHash = Buffer.from('adminpassword').toString('base64');
    
    const adminTeacher = await db.insert(teachersTable)
      .values({
        username: 'adminteacher',
        password_hash: passwordHash,
        full_name: 'Admin Teacher',
        email: 'admin@example.com',
        role: 'ADMIN',
        is_active: true
      })
      .returning()
      .execute();

    const adminInput: TeacherLoginInput = {
      username: 'adminteacher',
      password: 'adminpassword'
    };

    const result = await loginTeacher(adminInput);

    expect(result.teacher.id).toBe(adminTeacher[0].id);
    expect(result.teacher.role).toBe('ADMIN');
    expect(result.teacher.full_name).toBe('Admin Teacher');
    expect(result.token).toBeDefined();
  });

  it('should handle teacher with null email', async () => {
    // Create teacher with null email
    const passwordHash = Buffer.from('testpassword').toString('base64');
    
    const teacher = await db.insert(teachersTable)
      .values({
        username: 'noemailteacher',
        password_hash: passwordHash,
        full_name: 'No Email Teacher',
        email: null,
        role: 'TEACHER',
        is_active: true
      })
      .returning()
      .execute();

    const loginInput: TeacherLoginInput = {
      username: 'noemailteacher',
      password: 'testpassword'
    };

    const result = await loginTeacher(loginInput);

    expect(result.teacher.id).toBe(teacher[0].id);
    expect(result.teacher.email).toBeNull();
    expect(result.teacher.full_name).toBe('No Email Teacher');
    expect(result.token).toBeDefined();
  });
});
