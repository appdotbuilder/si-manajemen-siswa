
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoginForm } from '@/components/LoginForm';
import { StudentManagement } from '@/components/StudentManagement';
import { AttendanceManagement } from '@/components/AttendanceManagement';
import { MaterialsManagement } from '@/components/MaterialsManagement';
import { AssessmentManagement } from '@/components/AssessmentManagement';
import type { Teacher } from '../../server/src/schema';

function App() {
  const [currentUser, setCurrentUser] = useState<Teacher | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for stored auth token on app load
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    if (token && userData) {
      try {
        setCurrentUser(JSON.parse(userData));
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
      }
    }
    setIsLoading(false);
  }, []);

  const handleLogin = useCallback((teacher: Teacher, token: string) => {
    setCurrentUser(teacher);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user_data', JSON.stringify(teacher));
  }, []);

  const handleLogout = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-blue-900 mb-2">📚 SisfoSekolah</h1>
            <p className="text-blue-700">Sistem Informasi Manajemen Sekolah</p>
          </div>
          <LoginForm onLogin={handleLogin} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-lg border-b-4 border-blue-600">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-blue-900">📚 SisfoSekolah</h1>
              <div className="hidden md:block text-sm text-blue-700">
                Sistem Informasi Manajemen Sekolah
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="font-medium text-blue-900">{currentUser.full_name}</div>
                <div className="text-sm text-blue-600 capitalize">{currentUser.role.toLowerCase()}</div>
              </div>
              <Button 
                onClick={handleLogout}
                variant="outline"
                className="border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                Keluar
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="students" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 mb-6 bg-white shadow-md border-2 border-blue-200">
            <TabsTrigger 
              value="students" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium"
            >
              👥 Siswa
            </TabsTrigger>
            <TabsTrigger 
              value="attendance" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium"
            >
              📋 Absensi
            </TabsTrigger>
            <TabsTrigger 
              value="materials" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium"
            >
              📖 Materi
            </TabsTrigger>
            <TabsTrigger 
              value="assessments" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium"
            >
              📊 Penilaian
            </TabsTrigger>
          </TabsList>

          <TabsContent value="students" className="mt-0">
            <StudentManagement />
          </TabsContent>

          <TabsContent value="attendance" className="mt-0">
            <AttendanceManagement currentUser={currentUser} />
          </TabsContent>

          <TabsContent value="materials" className="mt-0">
            <MaterialsManagement currentUser={currentUser} />
          </TabsContent>

          <TabsContent value="assessments" className="mt-0">
            <AssessmentManagement currentUser={currentUser} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;
