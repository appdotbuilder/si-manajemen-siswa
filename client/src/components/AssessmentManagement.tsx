
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { Teacher, Student, AssessmentType, AssessmentRubric, StudentAssessment, CreateStudentAssessmentInput } from '../../../server/src/schema';

interface AssessmentManagementProps {
  currentUser: Teacher;
}

export function AssessmentManagement({ currentUser }: AssessmentManagementProps) {
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<number>(new Date().getFullYear());
  const [students, setStudents] = useState<Student[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [selectedAssessmentType, setSelectedAssessmentType] = useState<AssessmentType | null>(null);
  const [rubrics, setRubrics] = useState<AssessmentRubric[]>([]);
  const [selectedRubric, setSelectedRubric] = useState<AssessmentRubric | null>(null);
  const [assessments, setAssessments] = useState<StudentAssessment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAssessmentDialogOpen, setIsAssessmentDialogOpen] = useState(false);

  const [assessmentForm, setAssessmentForm] = useState<CreateStudentAssessmentInput>({
    student_id: 0,
    assessment_rubric_id: 0,
    score: 0,
    notes: null,
    assessed_by: currentUser.id,
    assessment_date: new Date()
  });

  const loadData = useCallback(async () => {
    if (!selectedClass) return;
    
    setIsLoading(true);
    try {
      // Load students
      const studentsResult = await trpc.getStudentsByClass.query({
        class_name: selectedClass,
        batch_year: selectedBatch
      });
      setStudents(studentsResult);

      // Load assessment types
      const typesResult = await trpc.getAssessmentTypesByClass.query({
        className: selectedClass,
        batchYear: selectedBatch
      });
      setAssessmentTypes(typesResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedClass, selectedBatch]);

  const loadRubrics = useCallback(async () => {
    if (!selectedAssessmentType) return;
    
    try {
      const result = await trpc.getAssessmentRubricsByType.query(selectedAssessmentType.id);
      setRubrics(result);
      setSelectedRubric(null);
    } catch (error) {
      console.error('Failed to load rubrics:', error);
    }
  }, [selectedAssessmentType]);

  const loadAssessments = useCallback(async () => {
    if (!selectedRubric) return;
    
    try {
      const result = await trpc.getStudentAssessmentsByRubric.query(selectedRubric.id);
      setAssessments(result);
    } catch (error) {
      console.error('Failed to load assessments:', error);
    }
  }, [selectedRubric]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadRubrics();
  }, [loadRubrics]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const handleAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRubric) return;
    
    setIsLoading(true);
    try {
      const newAssessment = await trpc.createStudentAssessment.mutate({
        ...assessmentForm,
        assessment_rubric_id: selectedRubric.id
      });
      setAssessments((prev: StudentAssessment[]) => [...prev, newAssessment]);
      
      setAssessmentForm({
        student_id: 0,
        assessment_rubric_id: 0,
        score: 0,
        notes: null,
        assessed_by: currentUser.id,
        assessment_date: new Date()
      });
      setIsAssessmentDialogOpen(false);
    } catch (error) {
      console.error('Failed to save assessment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStudentAssessment = (studentId: number) => {
    return assessments.find((a: StudentAssessment) => a.student_id === studentId);
  };

  const getScoreBadge = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 85) {
      return <Badge className="bg-green-100 text-green-800 border-green-300">🏆 {score}</Badge>;
    } else if (percentage >= 70) {
      return <Badge className="bg-blue-100 text-blue-800 border-blue-300">👍 {score}</Badge>;
    } else if (percentage >= 60) {
      return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">⚠️ {score}</Badge>;
    } else {
      return <Badge className="bg-red-100 text-red-800 border-red-300">📉 {score}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-2 border-blue-200">
        <CardHeader className="bg-blue-600 text-white">
          <CardTitle>📊 Manajemen Penilaian Siswa</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* Class Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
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

          {selectedClass && (
            <div className="space-y-6">
              {/* Assessment Type Selection */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">1️⃣ Pilih Jenis Penilaian</h3>
                {assessmentTypes.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    <p>📊 Belum ada jenis penilaian untuk kelas ini</p>
                    <p className="text-sm">Tambahkan jenis penilaian di menu Materi terlebih dahulu</p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {assessmentTypes.map((type: AssessmentType) => (
                      <Card 
                        key={type.id}
                        className={`border cursor-pointer transition-all ${
                          selectedAssessmentType?.id === type.id 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:shadow-md'
                        }`}
                        onClick={() => setSelectedAssessmentType(type)}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <h4 className="font-medium text-blue-900">{type.name}</h4>
                              {type.description && (
                                <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                              )}
                            </div>
                            <Badge className="bg-green-100 text-green-800 border-green-300">
                              {type.weight_percentage}%
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Rubric Selection */}
              {selectedAssessmentType && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">2️⃣ Pilih Kriteria Penilaian</h3>
                  {rubrics.length === 0 ? (
                    <div className="text-center py-4 text-gray-500">
                      <p>📋 Belum ada rubrik untuk jenis penilaian ini</p>
                      <p className="text-sm">Tambahkan rubrik di menu Materi terlebih dahulu</p>
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {rubrics.map((rubric: AssessmentRubric) => (
                        <Card 
                          key={rubric.id}
                          className={`border cursor-pointer transition-all ${
                            selectedRubric?.id === rubric.id 
                              ? 'border-purple-500 bg-purple-50' 
                              : 'border-gray-200 hover:shadow-md'
                          }`}
                          onClick={() => setSelectedRubric(rubric)}
                        >
                          <CardContent className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <h4 className="font-medium text-purple-900">{rubric.criteria_name}</h4>
                                {rubric.description && (
                                  <p className="text-sm text-gray-600 mt-1">{rubric.description}</p>
                                )}
                              </div>
                              <Badge variant="outline" className="border-purple-300 text-purple-700">
                                {rubric.min_score} - {rubric.max_score}
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Student Assessment */}
              {selectedRubric && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">
                      3️⃣ Penilaian Siswa - {selectedRubric.criteria_name}
                    </h3>
                    <Dialog open={isAssessmentDialogOpen} onOpenChange={setIsAssessmentDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-green-600 hover:bg-green-700">
                          ➕ Tambah Nilai
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-lg">
                        <DialogHeader>
                          <DialogTitle>➕ Tambah Nilai Siswa</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleAssessmentSubmit} className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Pilih Siswa *</label>
                            <Select
                              value={assessmentForm.student_id.toString()}
                              onValueChange={(value: string) =>
                                setAssessmentForm((prev: CreateStudentAssessmentInput) => ({ ...prev, student_id: parseInt(value) }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih siswa..." />
                              </SelectTrigger>
                              <SelectContent>
                                {students.map((student: Student) => (
                                  <SelectItem key={student.id} value={student.id.toString()}>
                                    {student.full_name}
                                    {student.student_id && ` (${student.student_id})`}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">
                              Nilai * ({selectedRubric.min_score} - {selectedRubric.max_score})
                            </label>
                            <Input
                              type="number"
                              placeholder={`Masukkan nilai (${selectedRubric.min_score} - ${selectedRubric.max_score})`}
                              value={assessmentForm.score}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setAssessmentForm((prev: CreateStudentAssessmentInput) => ({ ...prev, score: parseFloat(e.target.value) || 0 }))
                              }
                              min={selectedRubric.min_score}
                              max={selectedRubric.max_score}
                              step="0.1"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Catatan</label>
                            <Textarea
                              placeholder="Catatan tambahan untuk siswa..."
                              value={assessmentForm.notes || ''}
                              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                setAssessmentForm((prev: CreateStudentAssessmentInput) => ({ ...prev, notes: e.target.value || null }))
                              }
                              rows={3}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Tanggal Penilaian *</label>
                            <Input
                              type="date"
                              value={assessmentForm.assessment_date.toISOString().split('T')[0]}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setAssessmentForm((prev: CreateStudentAssessmentInput) => ({ ...prev, assessment_date: new Date(e.target.value) }))
                              }
                              required
                            />
                          </div>
                          <div className="flex justify-end space-x-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setIsAssessmentDialogOpen(false)}
                            >
                              Batal
                            </Button>
                            <Button type="submit" disabled={isLoading} className="bg-green-600 hover:bg-green-700">
                              {isLoading ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {isLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                      <p className="mt-2 text-gray-600">Memuat data penilaian...</p>
                    </div>
                  ) : students.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p className="text-lg">👥 Tidak ada siswa ditemukan</p>
                      <p>Pastikan nama kelas dan angkatan sudah benar</p>
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {students.map((student: Student) => {
                        const assessment = getStudentAssessment(student.id);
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
                                    {assessment ? (
                                      getScoreBadge(assessment.score, selectedRubric.max_score)
                                    ) : (
                                      <Badge variant="outline" className="text-gray-500">
                                        ⚪ Belum dinilai
                                      </Badge>
                                    )}
                                  </div>
                                  {assessment?.notes && (
                                    <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                      💬 {assessment.notes}
                                    </p>
                                  )}
                                  {assessment && (
                                    <p className="text-xs text-gray-500 mt-1">
                                      Dinilai: {assessment.assessment_date.toLocaleDateString('id-ID')}
                                    </p>
                                  )}
                                </div>
                                {!assessment && (
                                  <Button
                                    onClick={() => {
                                      setAssessmentForm((prev: CreateStudentAssessmentInput) => ({
                                        ...prev,
                                        student_id: student.id
                                      }));
                                      setIsAssessmentDialogOpen(true);
                                    }}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    ✏️ Beri Nilai
                                  </Button>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
