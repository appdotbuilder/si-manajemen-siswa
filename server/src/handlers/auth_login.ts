
import { db } from '../db';
import { teachersTable } from '../db/schema';
import { type TeacherLoginInput, type Teacher } from '../schema';
import { eq } from 'drizzle-orm';

export const loginTeacher = async (input: TeacherLoginInput): Promise<{ teacher: Teacher; token: string }> => {
  try {
    // Find teacher by username
    const teachers = await db.select()
      .from(teachersTable)
      .where(eq(teachersTable.username, input.username))
      .execute();

    if (teachers.length === 0) {
      throw new Error('Invalid username or password');
    }

    const teacher = teachers[0];

    // Check if teacher is active
    if (!teacher.is_active) {
      throw new Error('Teacher account is inactive');
    }

    // Verify password (using simple comparison for now - in production use bcrypt)
    const passwordValid = await verifyPassword(input.password, teacher.password_hash);
    if (!passwordValid) {
      throw new Error('Invalid username or password');
    }

    // Generate simple token (in production use JWT)
    const token = generateToken(teacher.id, teacher.username);

    return {
      teacher: {
        id: teacher.id,
        username: teacher.username,
        password_hash: teacher.password_hash,
        full_name: teacher.full_name,
        email: teacher.email,
        role: teacher.role,
        is_active: teacher.is_active,
        created_at: teacher.created_at,
        updated_at: teacher.updated_at
      },
      token
    };
  } catch (error) {
    console.error('Teacher login failed:', error);
    throw error;
  }
};

// Simple password verification (in production use bcrypt.compare)
const verifyPassword = async (plainPassword: string, hashedPassword: string): Promise<boolean> => {
  // For testing purposes, we'll use a simple hash comparison
  // In production, use: return await bcrypt.compare(plainPassword, hashedPassword);
  const simpleHash = Buffer.from(plainPassword).toString('base64');
  return simpleHash === hashedPassword;
};

// Simple token generation (in production use JWT)
const generateToken = (userId: number, username: string): string => {
  const payload = {
    userId,
    username,
    timestamp: Date.now()
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
};
