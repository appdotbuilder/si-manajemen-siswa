import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import type { CreateTeacherInput } from '../../../server/src/schema';

interface TeacherRegistrationFormProps {
  onSuccess: () => void;
}

export function TeacherRegistrationForm({ onSuccess }: TeacherRegistrationFormProps) {
  const [formData, setFormData] = useState<CreateTeacherInput>({
    username: '',
    password: '',
    full_name: '',
    email: null,
    role: 'TEACHER', // Default role
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await trpc.createTeacher.mutate(formData);
      setSuccess('Guru berhasil didaftarkan!');
      setFormData({ // Clear form after successful submission
        username: '',
        password: '',
        full_name: '',
        email: null,
        role: 'TEACHER',
      });
      setTimeout(() => {
        onSuccess();
      }, 1500); // Show success message briefly before closing
    } catch (err) {
      console.error('Teacher registration failed:', err);
      setError((err as Error).message || 'Pendaftaran guru gagal. Coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-4">
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertDescription className="text-red-700">{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="border-green-200 bg-green-50">
          <AlertDescription className="text-green-700">{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="reg-username">Username *</Label>
          <Input
            id="reg-username"
            placeholder="Masukkan username"
            value={formData.username}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateTeacherInput) => ({ ...prev, username: e.target.value }))
            }
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reg-password">Password *</Label>
          <Input
            id="reg-password"
            type="password"
            placeholder="Masukkan password"
            value={formData.password}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateTeacherInput) => ({ ...prev, password: e.target.value }))
            }
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reg-fullname">Nama Lengkap *</Label>
        <Input
          id="reg-fullname"
          placeholder="Masukkan nama lengkap guru"
          value={formData.full_name}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateTeacherInput) => ({ ...prev, full_name: e.target.value }))
          }
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="reg-email">Email (Opsional)</Label>
          <Input
            id="reg-email"
            type="email"
            placeholder="Masukkan email guru"
            value={formData.email || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateTeacherInput) => ({ ...prev, email: e.target.value || null }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reg-role">Peran *</Label>
          <Select
            value={formData.role}
            onValueChange={(value: "ADMIN" | "TEACHER" | "HEAD_TEACHER") =>
              setFormData((prev: CreateTeacherInput) => ({ ...prev, role: value }))
            }
          >
            <SelectTrigger id="reg-role">
              <SelectValue placeholder="Pilih peran" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TEACHER">Guru</SelectItem>
              <SelectItem value="HEAD_TEACHER">Kepala Sekolah</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onSuccess}>Batal</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Mendaftarkan...' : 'Daftar Guru'}
        </Button>
      </DialogFooter>
    </form>
  );
}