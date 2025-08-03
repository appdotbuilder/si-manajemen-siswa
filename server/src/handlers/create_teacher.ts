import { db } from '../db';
import { teachersTable } from '../db/schema';
import { type CreateTeacherInput, type Teacher } from '../schema';

// Simple password hashing for testing (in production use bcrypt.hash)
const hashPassword = async (password: string): Promise<string> => {
  return Buffer.from(password).toString('base64');
};

export const createTeacher = async (input: CreateTeacherInput): Promise<Teacher> => {
  try {
    const hashedPassword = await hashPassword(input.password);
    
    const result = await db.insert(teachersTable)
      .values({
        username: input.username,
        password_hash: hashedPassword,
        full_name: input.full_name,
        email: input.email,
        role: input.role,
        is_active: true // New teachers are active by default
      })
      .returning()
      .execute();

    const teacher = result[0];
    return {
      id: teacher.id,
      username: teacher.username,
      password_hash: teacher.password_hash,
      full_name: teacher.full_name,
      email: teacher.email,
      role: teacher.role,
      is_active: teacher.is_active,
      created_at: teacher.created_at,
      updated_at: teacher.updated_at
    };
  } catch (error) {
    console.error('Teacher creation failed:', error);
    throw error;
  }
};