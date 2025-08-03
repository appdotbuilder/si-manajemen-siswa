
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { Student, CreateStudentInput, UpdateStudentInput } from '../../../server/src/schema';

export function StudentManagement() {
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('all');
  const [filterBatch, setFilterBatch] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const [formData, setFormData] = useState<CreateStudentInput>({
    student_id: null,
    full_name: '',
    class_name: '',
    batch_year: new Date().getFullYear(),
    gender: 'MALE',
    address: null,
    phone_number: null,
    birth_date: null
  });

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getAllStudents.query();
      setStudents(result);
      setFilteredStudents(result);
    } catch (error) {
      console.error('Failed to load students:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    let filtered = students;

    if (searchTerm) {
      filtered = filtered.filter((student: Student) =>
        student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (student.student_id && student.student_id.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (filterClass !== 'all') {
      filtered = filtered.filter((student: Student) => student.class_name === filterClass);
    }

    if (filterBatch !== 'all') {
      filtered = filtered.filter((student: Student) => student.batch_year.toString() === filterBatch);
    }

    setFilteredStudents(filtered);
  }, [students, searchTerm, filterClass, filterBatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (editingStudent) {
        const updateData: UpdateStudentInput = {
          id: editingStudent.id,
          ...formData
        };
        const updatedStudent = await trpc.updateStudent.mutate(updateData);
        setStudents((prev: Student[]) =>
          prev.map((s: Student) => s.id === editingStudent.id ? updatedStudent : s)
        );
      } else {
        const newStudent = await trpc.createStudent.mutate(formData);
        setStudents((prev: Student[]) => [...prev, newStudent]);
      }
      
      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Failed to save student:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      student_id: student.student_id,
      full_name: student.full_name,
      class_name: student.class_name,
      batch_year: student.batch_year,
      gender: student.gender,
      address: student.address,
      phone_number: student.phone_number,
      birth_date: student.birth_date
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (studentId: number) => {
    try {
      await trpc.deleteStudent.mutate(studentId);
      setStudents((prev: Student[]) => prev.filter((s: Student) => s.id !== studentId));
    } catch (error) {
      console.error('Failed to delete student:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      student_id: null,
      full_name: '',
      class_name: '',
      batch_year: new Date().getFullYear(),
      gender: 'MALE',
      address: null,
      phone_number: null,
      birth_date: null
    });
    setEditingStudent(null);
  };

  const uniqueClasses = [...new Set(students.map((s: Student) => s.class_name))];
  const uniqueBatches = [...new Set(students.map((s: Student) => s.batch_year.toString()))];

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-2 border-blue-200">
        <CardHeader className="bg-blue-600 text-white">
          <CardTitle className="flex items-center justify-between">
            <span>👥 Manajemen Data Siswa</span>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  onClick={resetForm}
                  className="bg-white text-blue-600 hover:bg-blue-50 border-2 border-white"
                >
                  ➕ Tambah Siswa
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingStudent ? '✏️ Edit Data Siswa' : '➕ Tambah Siswa Baru'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">ID Siswa (Opsional)</label>
                      <Input
                        placeholder="Contoh: SIS001"
                        value={formData.student_id || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, student_id: e.target.value || null }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nama Lengkap *</label>
                      <Input
                        placeholder="Masukkan nama lengkap"
                        value={formData.full_name}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, full_name: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Kelas *</label>
                      <Input
                        placeholder="Contoh: X IPA 1"
                        value={formData.class_name}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, class_name: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Angkatan *</label>
                      <Input
                        type="number"
                        placeholder="Contoh: 2024"
                        value={formData.batch_year}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, batch_year: parseInt(e.target.value) || new Date().getFullYear() }))
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Jenis Kelamin *</label>
                      <Select
                        value={formData.gender}
                        onValueChange={(value: 'MALE' | 'FEMALE') =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, gender: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MALE">👨 Laki-laki</SelectItem>
                          <SelectItem value="FEMALE">👩 Perempuan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Tanggal Lahir</label>
                      <Input
                        type="date"
                        value={formData.birth_date ? formData.birth_date.toISOString().split('T')[0] : ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, birth_date: e.target.value ? new Date(e.target.value) : null }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nomor Telepon</label>
                      <Input
                        placeholder="Contoh: 08123456789"
                        value={formData.phone_number || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, phone_number: e.target.value || null }))
                        }
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-sm font-medium">Alamat</label>
                      <Input
                        placeholder="Masukkan alamat lengkap"
                        value={formData.address || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateStudentInput) => ({ ...prev, address: e.target.value || null }))
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                      {isLoading ? 'Menyimpan...' : editingStudent ? 'Update' : 'Simpan'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Input
                placeholder="🔍 Cari nama siswa atau ID..."
                value={searchTerm}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                className="border-blue-200 focus:border-blue-500"
              />
            </div>
            <Select value={filterClass || 'all'} onValueChange={setFilterClass}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter Kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kelas</SelectItem>
                {uniqueClasses.map((className: string) => (
                  <SelectItem key={className} value={className}>{className}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterBatch || 'all'} onValueChange={setFilterBatch}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter Angkatan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Angkatan</SelectItem>
                {uniqueBatches.map((batch: string) => (
                  <SelectItem key={batch} value={batch}>Angkatan {batch}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Students List */}
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Memuat data siswa...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="text-lg">📝 Belum ada data siswa</p>
              <p>Klik "Tambah Siswa" untuk menambah data baru</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredStudents.map((student: Student) => (
                <Card key={student.id} className="border border-gray-200 hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg text-blue-900">{student.full_name}</h3>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                            {student.gender === 'MALE' ? '👨' : '👩'} {student.gender === 'MALE' ? 'L' : 'P'}
                          </Badge>
                          <Badge variant="outline" className="border-green-300 text-green-700">
                            {student.class_name}
                          </Badge>
                          <Badge variant="outline" className="border-purple-300 text-purple-700">
                            Angkatan {student.batch_year}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600">
                          {student.student_id && (
                            <div>📋 ID: {student.student_id}</div>
                          )}
                          {student.phone_number && (
                            <div>📞 {student.phone_number}</div>
                          )}
                          {student.birth_date && (
                            <div>🎂 {student.birth_date.toLocaleDateString('id-ID')}</div>
                          )}
                          {student.address && (
                            <div className="md:col-span-3">📍 {student.address}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => handleEdit(student)}
                          variant="outline"
                          size="sm"
                          className="border-blue-300 text-blue-700 hover:bg-blue-50"
                        >
                          ✏️ Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-50">
                              🗑️ Hapus
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Konfirmasi Hapus</AlertDialogTitle>
                              <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus data siswa "{student.full_name}"? 
                                Tindakan ini tidak dapat dibatalkan.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Batal</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(student.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Hapus
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
