
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { trpc } from '@/utils/trpc';
import type { Teacher, Student, Attendance, CreateDailyJournalInput } from '../../../server/src/schema';

interface AttendanceManagementProps {
  currentUser: Teacher;
}

export function AttendanceManagement({ currentUser }: AttendanceManagementProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<number>(new Date().getFullYear());
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isJournalDialogOpen, setIsJournalDialogOpen] = useState(false);
  const [journalData, setJournalData] = useState<CreateDailyJournalInput>({
    class_name: '',
    batch_year: new Date().getFullYear(),
    journal_date: new Date(),
    material_topic: '',
    content: '',
    teacher_id: currentUser.id
  });

  const loadStudents = useCallback(async () => {
    if (!selectedClass) return;
    
    setIsLoading(true);
    try {
      const result = await trpc.getStudentsByClass.query({
        class_name: selectedClass,
        batch_year: selectedBatch
      });
      setStudents(result);
    } catch (error) {
      console.error('Failed to load students:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedClass, selectedBatch]);

  const loadAttendance = useCallback(async () => {
    if (!selectedDate || !selectedClass) return;

    try {
      const result = await trpc.getAttendanceByDateRange.query({
        start_date: selectedDate,
        end_date: selectedDate,
        class_name: selectedClass,
        batch_year: selectedBatch
      });
      setAttendance(result);
    } catch (error) {
      console.error('Failed to load attendance:', error);
    }
  }, [selectedDate, selectedClass, selectedBatch]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleAttendanceChange = async (studentId: number, status: 'PRESENT' | 'ABSENT' | 'SICK' | 'EXCUSED') => {
    try {
      const existingAttendance = attendance.find((a: Attendance) => 
        a.student_id === studentId && 
        a.attendance_date.toDateString() === selectedDate.toDateString()
      );

      if (existingAttendance) {
        await trpc.updateAttendance.mutate({
          id: existingAttendance.id,
          status
        });
        setAttendance((prev: Attendance[]) =>
          prev.map((a: Attendance) => a.id === existingAttendance.id ? { ...a, status } : a)
        );
      } else {
        const newAttendance = await trpc.createAttendance.mutate({
          student_id: studentId,
          attendance_date: selectedDate,
          status,
          notes: null
        });
        setAttendance((prev: Attendance[]) => [...prev, newAttendance]);
      }
    } catch (error) {
      console.error('Failed to save attendance:', error);
    }
  };

  const handleBulkAttendance = async (status: 'PRESENT' | 'ABSENT' | 'SICK' | 'EXCUSED') => {
    try {
      const bulkData = students.map((student: Student) => ({
        student_id: student.id,
        attendance_date: selectedDate,
        status,
        notes: null
      }));

      await trpc.createBulkAttendance.mutate(bulkData);
      await loadAttendance();
    } catch (error) {
      console.error('Failed to save bulk attendance:', error);
    }
  };

  const handleJournalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      await trpc.createDailyJournal.mutate({
        ...journalData,
        class_name: selectedClass,
        batch_year: selectedBatch,
        journal_date: selectedDate
      });
      
      setJournalData({
        class_name: '',
        batch_year: new Date().getFullYear(),
        journal_date: new Date(),
        material_topic: '',
        content: '',
        teacher_id: currentUser.id
      });
      setIsJournalDialogOpen(false);
    } catch (error) {
      console.error('Failed to save journal:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getAttendanceStatus = (studentId: number) => {
    const record = attendance.find((a: Attendance) => 
      a.student_id === studentId && 
      a.attendance_date.toDateString() === selectedDate.toDateString()
    );
    return record?.status || null;
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'PRESENT':
        return <Badge className="bg-green-100 text-green-800 border-green-300">✅ Hadir</Badge>;
      case 'ABSENT':
        return <Badge className="bg-red-100 text-red-800 border-red-300">❌ Alpha</Badge>;
      case 'SICK':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">🤒 Sakit</Badge>;
      case 'EXCUSED':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300">📝 Izin</Badge>;
      default:
        return <Badge variant="outline" className="text-gray-500">⚪ Belum diisi</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-2 border-blue-200">
        <CardHeader className="bg-blue-600 text-white">
          <CardTitle className="flex items-center justify-between">
            <span>📋 Manajemen Absensi</span>
            <div className="flex gap-2">
              <Dialog open={isJournalDialogOpen} onOpenChange={setIsJournalDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-white text-blue-600 hover:bg-blue-50 border-2 border-white">
                    📖 Jurnal Harian
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>📖 Tambah Jurnal Harian</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleJournalSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Topik Materi</label>
                        <Input
                          placeholder="Contoh: Matematika - Aljabar"
                          value={journalData.material_topic}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setJournalData((prev: CreateDailyJournalInput) => ({ ...prev, material_topic: e.target.value }))
                          }
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Isi Jurnal</label>
                      <Textarea
                        placeholder="Tulis catatan pembelajaran, kemajuan siswa, atau hal penting lainnya..."
                        value={journalData.content}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setJournalData((prev: CreateDailyJournalInput) => ({ ...prev, content: e.target.value }))
                        }
                        rows={5}
                        required
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsJournalDialogOpen(false)}
                      >
                        Batal
                      </Button>
                      <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                        {isLoading ? 'Menyimpan...' : 'Simpan Jurnal'}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* Date and Class Selection */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="lg:col-span-1">
              <h3 className="font-medium mb-3">📅 Pilih Tanggal</h3>
              <div className="border rounded-lg p-2">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date: Date | undefined) => date && setSelectedDate(date)}
                  className="rounded-md"
                />
              </div>
            </div>
            
            <div className="lg:col-span-2 space-y-4">
              <div className="space-y-4">
                <h3 className="font-medium">🏫 Pilih Kelas</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Nama Kelas</label>
                    <Input
                      placeholder="Contoh: X IPA 1"
                      value={selectedClass}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelectedClass(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Angkatan</label>
                    <Input
                      type="number"
                      placeholder="Contoh: 2024"
                      value={selectedBatch}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                        setSelectedBatch(parseInt(e.target.value) || new Date().getFullYear())
                      }
                    />
                  </div>
                </div>
              </div>

              {selectedClass && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">⚡ Absen Massal</h3>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        onClick={() => handleBulkAttendance('PRESENT')}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        ✅ Semua Hadir
                      </Button>
                      <Button
                        onClick={() => handleBulkAttendance('ABSENT')}
                        size="sm"
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        ❌ Semua Alpha
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Student Attendance List */}
          {selectedClass && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-lg">
                  👥 Absensi {selectedClass} - Angkatan {selectedBatch}
                  <span className="text-sm font-normal text-gray-600 ml-2">
                    ({selectedDate.toLocaleDateString('id-ID', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })})
                  </span>
                </h3>
              </div>

              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Memuat data siswa...</p>
                </div>
              ) : students.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p className="text-lg">📝 Tidak ada siswa ditemukan</p>
                  <p>Pastikan nama kelas dan angkatan sudah benar</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {students.map((student: Student) => {
                    const status = getAttendanceStatus(student.id);
                    return (
                      <Card key={student.id} className="border border-gray-200">
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="font-medium text-blue-900">{student.full_name}</h4>
                                {student.student_id && (
                                  <Badge variant="outline" className="text-xs">
                                    {student.student_id}
                                  </Badge>
                                )}
                                {getStatusBadge(status)}
                              </div>
                            </div>
                            <div className="flex gap-2 flex-wrap">
                              <Button
                                onClick={() => handleAttendanceChange(student.id, 'PRESENT')}
                                size="sm"
                                variant={status === 'PRESENT' ? 'default' : 'outline'}
                                className={status === 'PRESENT' ? 'bg-green-600 hover:bg-green-700' : 'border-green-300 text-green-700 hover:bg-green-50'}
                              >
                                ✅ Hadir
                              </Button>
                              <Button
                                onClick={() => handleAttendanceChange(student.id, 'ABSENT')}
                                size="sm"
                                variant={status === 'ABSENT' ? 'default' : 'outline'}
                                className={status === 'ABSENT' ? 'bg-red-600 hover:bg-red-700' : 'border-red-300 text-red-700 hover:bg-red-50'}
                              >
                                ❌ Alpha
                              </Button>
                              <Button
                                onClick={() => handleAttendanceChange(student.id, 'SICK')}
                                size="sm"
                                variant={status === 'SICK' ? 'default' : 'outline'}
                                className={status === 'SICK' ? 'bg-yellow-600 hover:bg-yellow-700' : 'border-yellow-300 text-yellow-700 hover:bg-yellow-50'}
                              >
                                🤒 Sakit
                              </Button>
                              <Button
                                onClick={() => handleAttendanceChange(student.id, 'EXCUSED')}
                                size="sm"
                                variant={status === 'EXCUSED' ? 'default' : 'outline'}
                                className={status === 'EXCUSED' ? 'bg-blue-600 hover:bg-blue-700' : 'border-blue-300 text-blue-700 hover:bg-blue-50'}
                              >
                                📝 Izin
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
