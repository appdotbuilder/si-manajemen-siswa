
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { trpc } from '@/utils/trpc';
import { TeacherRegistrationForm } from './TeacherRegistrationForm';
import type { Teacher, TeacherLoginInput } from '../../../server/src/schema';

interface LoginFormProps {
  onLogin: (teacher: Teacher, token: string) => void;
}

export function LoginForm({ onLogin }: LoginFormProps) {
  const [formData, setFormData] = useState<TeacherLoginInput>({
    username: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRegisterDialogOpen, setIsRegisterDialogOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await trpc.loginTeacher.mutate(formData);
      onLogin(response.teacher, response.token);
    } catch (error) {
      console.error('Login failed:', error);
      setError('Username atau password salah. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="shadow-xl border-2 border-blue-200">
      <CardHeader className="text-center bg-blue-600 text-white rounded-t-lg">
        <CardTitle className="text-xl">🔐 Login Guru</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-red-700">{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Username</label>
            <Input
              placeholder="Masukkan username"
              value={formData.username}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev: TeacherLoginInput) => ({ ...prev, username: e.target.value }))
              }
              required
              className="border-blue-200 focus:border-blue-500"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Password</label>
            <Input
              type="password"
              placeholder="Masukkan password"
              value={formData.password}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev: TeacherLoginInput) => ({ ...prev, password: e.target.value }))
              }
              required
              className="border-blue-200 focus:border-blue-500"
            />
          </div>
          
          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2"
          >
            {isLoading ? 'Sedang masuk...' : 'Masuk'}
          </Button>
        </form>
        
        <div className="mt-4 text-center text-sm text-gray-600">
          <p>Demo login:</p>
          <p>Username: <span className="font-mono bg-gray-100 px-1 rounded">teacher1</span></p>
          <p>Password: <span className="font-mono bg-gray-100 px-1 rounded">password</span></p>
        </div>

        {/* Teacher Registration Dialog */}
        <div className="mt-6 text-center">
          <Dialog open={isRegisterDialogOpen} onOpenChange={setIsRegisterDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="link" className="text-blue-600 hover:text-blue-800">
                Belum punya akun? Daftar Guru Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Registrasi Guru Baru</DialogTitle>
              </DialogHeader>
              <TeacherRegistrationForm onSuccess={() => setIsRegisterDialogOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}
