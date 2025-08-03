
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { trpc } from '@/utils/trpc';
import type { Teacher, LearningMaterial, CreateLearningMaterialInput, AssessmentType, CreateAssessmentTypeInput, AssessmentRubric, CreateAssessmentRubricInput } from '../../../server/src/schema';

interface MaterialsManagementProps {
  currentUser: Teacher;
}

export function MaterialsManagement({ currentUser }: MaterialsManagementProps) {
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<number>(new Date().getFullYear());
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [selectedAssessmentType, setSelectedAssessmentType] = useState<AssessmentType | null>(null);
  const [rubrics, setRubrics] = useState<AssessmentRubric[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Dialog states
  const [isMaterialDialogOpen, setIsMaterialDialogOpen] = useState(false);
  const [isAssessmentTypeDialogOpen, setIsAssessmentTypeDialogOpen] = useState(false);
  const [isRubricDialogOpen, setIsRubricDialogOpen] = useState(false);

  // Form states
  const [materialForm, setMaterialForm] = useState<CreateLearningMaterialInput>({
    title: '',
    description: null,
    class_name: '',
    batch_year: new Date().getFullYear(),
    content: '',
    file_url: null,
    created_by: currentUser.id
  });

  const [assessmentTypeForm, setAssessmentTypeForm] = useState<CreateAssessmentTypeInput>({
    name: '',
    description: null,
    class_name: '',
    batch_year: new Date().getFullYear(),
    weight_percentage: 0,
    created_by: currentUser.id
  });

  const [rubricForm, setRubricForm] = useState<CreateAssessmentRubricInput>({
    assessment_type_id: 0,
    criteria_name: '',
    description: null,
    max_score: 100,
    min_score: 0
  });

  const loadMaterials = useCallback(async () => {
    if (!selectedClass) return;
    
    setIsLoading(true);
    try {
      const result = await trpc.getLearningMaterialsByClass.query({
        className: selectedClass,
        batchYear: selectedBatch
      });
      setMaterials(result);
    } catch (error) {
      console.error('Failed to load materials:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedClass, selectedBatch]);

  const loadAssessmentTypes = useCallback(async () => {
    if (!selectedClass) return;
    
    try {
      const result = await trpc.getAssessmentTypesByClass.query({
        className: selectedClass,
        batchYear: selectedBatch
      });
      setAssessmentTypes(result);
    } catch (error) {
      console.error('Failed to load assessment types:', error);
    }
  }, [selectedClass, selectedBatch]);

  const loadRubrics = useCallback(async () => {
    if (!selectedAssessmentType) return;
    
    try {
      const result = await trpc.getAssessmentRubricsByType.query(selectedAssessmentType.id);
      setRubrics(result);
    } catch (error) {
      console.error('Failed to load rubrics:', error);
    }
  }, [selectedAssessmentType]);

  useEffect(() => {
    loadMaterials();
    loadAssessmentTypes();
  }, [loadMaterials, loadAssessmentTypes]);

  useEffect(() => {
    loadRubrics();
  }, [loadRubrics]);

  const handleMaterialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const newMaterial = await trpc.createLearningMaterial.mutate({
        ...materialForm,
        class_name: selectedClass,
        batch_year: selectedBatch
      });
      setMaterials((prev: LearningMaterial[]) => [...prev, newMaterial]);
      
      setMaterialForm({
        title: '',
        description: null,
        class_name: '',
        batch_year: new Date().getFullYear(),
        content: '',
        file_url: null,
        created_by: currentUser.id
      });
      setIsMaterialDialogOpen(false);
    } catch (error) {
      console.error('Failed to save material:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssessmentTypeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const newAssessmentType = await trpc.createAssessmentType.mutate({
        ...assessmentTypeForm,
        class_name: selectedClass,
        batch_year: selectedBatch
      });
      setAssessmentTypes((prev: AssessmentType[]) => [...prev, newAssessmentType]);
      
      setAssessmentTypeForm({
        name: '',
        description: null,
        class_name: '',
        batch_year: new Date().getFullYear(),
        weight_percentage: 0,
        created_by: currentUser.id
      });
      setIsAssessmentTypeDialogOpen(false);
    } catch (error) {
      console.error('Failed to save assessment type:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRubricSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessmentType) return;
    
    setIsLoading(true);
    try {
      const newRubric = await trpc.createAssessmentRubric.mutate({
        ...rubricForm,
        assessment_type_id: selectedAssessmentType.id
      });
      setRubrics((prev: AssessmentRubric[]) => [...prev, newRubric]);
      
      setRubricForm({
        assessment_type_id: 0,
        criteria_name: '',
        description: null,
        max_score: 100,
        min_score: 0
      });
      setIsRubricDialogOpen(false);
    } catch (error) {
      console.error('Failed to save rubric:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-2 border-blue-200">
        <CardHeader className="bg-blue-600 text-white">
          <CardTitle>📖 Manajemen Materi Pembelajaran</CardTitle>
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
            <Tabs defaultValue="materials" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="materials">📚 Bahan Ajar</TabsTrigger>
                <TabsTrigger value="assessments">📊 Jenis Penilaian</TabsTrigger>
              </TabsList>

              <TabsContent value="materials" className="mt-0">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">📚 Daftar Bahan Ajar</h3>
                    <Dialog open={isMaterialDialogOpen} onOpenChange={setIsMaterialDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-blue-600 hover:bg-blue-700">
                          ➕ Tambah Bahan Ajar
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>➕ Tambah Bahan Ajar Baru</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleMaterialSubmit} className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Judul Materi *</label>
                            <Input
                              placeholder="Contoh: Pengenalan Aljabar"
                              value={materialForm.title}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setMaterialForm((prev: CreateLearningMaterialInput) => ({ ...prev, title: e.target.value }))
                              }
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Deskripsi</label>
                            <Input
                              placeholder="Deskripsi singkat materi"
                              value={materialForm.description || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setMaterialForm((prev: CreateLearningMaterialInput) => ({ ...prev, description: e.target.value || null }))
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Konten Materi *</label>
                            <Textarea
                              placeholder="Tulis konten pembelajaran di sini..."
                              value={materialForm.content}
                              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                setMaterialForm((prev: CreateLearningMaterialInput) => ({ ...prev, content: e.target.value }))
                              }
                              rows={6}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">URL File (Opsional)</label>
                            <Input
                              placeholder="https://example.com/file.pdf"
                              value={materialForm.file_url || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setMaterialForm((prev: CreateLearningMaterialInput) => ({ ...prev, file_url: e.target.value || null }))
                              }
                            />
                          </div>
                          <div className="flex justify-end space-x-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setIsMaterialDialogOpen(false)}
                            >
                              Batal
                            </Button>
                            <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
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
                      <p className="mt-2 text-gray-600">Memuat bahan ajar...</p>
                    </div>
                  ) : materials.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p className="text-lg">📚 Belum ada bahan ajar</p>
                      <p>Klik "Tambah Bahan Ajar" untuk menambah materi baru</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {materials.map((material: LearningMaterial) => (
                        <Card key={material.id} className="border border-gray-200 hover:shadow-md transition-shadow">
                          <CardContent className="p-6">
                            <div className="space-y-3">
                              <div className="flex justify-between items-start">
                                <h4 className="text-lg font-semibold text-blue-900">{material.title}</h4>
                                <Badge variant="outline" className="border-blue-300 text-blue-700">
                                  {material.created_at.toLocaleDateString('id-ID')}
                                </Badge>
                              </div>
                              {material.description && (
                                <p className="text-gray-600">{material.description}</p>
                              )}
                              <div className="bg-gray-50 p-4 rounded-lg">
                                <p className="text-sm whitespace-pre-line">{material.content}</p>
                              </div>
                              {material.file_url && (
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium">📎 File:</span>
                                  <a
                                    href={material.file_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline text-sm"
                                  >
                                    {material.file_url}
                                  </a>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="assessments" className="mt-0">
                <div className="space-y-6">
                  {/* Assessment Types */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-medium">📊 Daftar Jenis Penilaian</h3>
                      <Dialog open={isAssessmentTypeDialogOpen} onOpenChange={setIsAssessmentTypeDialogOpen}>
                        <DialogTrigger asChild>
                          <Button className="bg-green-600 hover:bg-green-700">
                            ➕ Tambah Jenis Penilaian
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-lg">
                          <DialogHeader>
                            <DialogTitle>➕ Tambah Jenis Penilaian</DialogTitle>
                          </DialogHeader>
                          <form onSubmit={handleAssessmentTypeSubmit} className="space-y-4">
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Nama Jenis Penilaian *</label>
                              <Input
                                placeholder="Contoh: Ujian Tengah Semester"
                                value={assessmentTypeForm.name}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                  setAssessmentTypeForm((prev: CreateAssessmentTypeInput)=> ({ ...prev, name: e.target.value }))
                                }
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Deskripsi</label>
                              <Textarea
                                placeholder="Deskripsi jenis penilaian"
                                value={assessmentTypeForm.description || ''}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                  setAssessmentTypeForm((prev: CreateAssessmentTypeInput) => ({ ...prev, description: e.target.value || null }))
                                }
                                rows={3}
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Bobot Penilaian (%) *</label>
                              <Input
                                type="number"
                                placeholder="Contoh: 30"
                                value={assessmentTypeForm.weight_percentage}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                  setAssessmentTypeForm((prev: CreateAssessmentTypeInput) => ({ ...prev, weight_percentage: parseFloat(e.target.value) || 0 }))
                                }
                                min="0"
                                max="100"
                                step="0.1"
                                required
                              />
                            </div>
                            <div className="flex justify-end space-x-2">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsAssessmentTypeDialogOpen(false)}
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

                    {assessmentTypes.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <p className="text-lg">📊 Belum ada jenis penilaian</p>
                        <p>Klik "Tambah Jenis Penilaian" untuk menambah jenis penilaian baru</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {assessmentTypes.map((assessmentType: AssessmentType) => (
                          <Card 
                            key={assessmentType.id} 
                            className={`border cursor-pointer transition-all ${
                              selectedAssessmentType?.id === assessmentType.id 
                                ? 'border-blue-500 bg-blue-50' 
                                : 'border-gray-200 hover:shadow-md'
                            }`}
                            onClick={() => setSelectedAssessmentType(assessmentType)}
                          >
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h4 className="font-semibold text-blue-900">{assessmentType.name}</h4>
                                  {assessmentType.description && (
                                    <p className="text-gray-600 text-sm mt-1">{assessmentType.description}</p>
                                  )}
                                </div>
                                <Badge className="bg-green-100 text-green-800 border-green-300">
                                  {assessmentType.weight_percentage}%
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Rubrics */}
                  {selectedAssessmentType && (
                    <div className="space-y-4 border-t pt-6">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-medium">
                          📋 Rubrik Penilaian: {selectedAssessmentType.name}
                        </h3>
                        <Dialog open={isRubricDialogOpen} onOpenChange={setIsRubricDialogOpen}>
                          <DialogTrigger asChild>
                            <Button className="bg-purple-600 hover:bg-purple-700">
                              ➕ Tambah Rubrik
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-lg">
                            <DialogHeader>
                              <DialogTitle>➕ Tambah Rubrik Penilaian</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleRubricSubmit} className="space-y-4">
                              <div className="space-y-2">
                                <label className="text-sm font-medium">Nama Kriteria *</label>
                                <Input
                                  placeholder="Contoh: Pemahaman Konsep"
                                  value={rubricForm.criteria_name}
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                    setRubricForm((prev: CreateAssessmentRubricInput) => ({ ...prev, criteria_name: e.target.value }))
                                  }
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-medium">Deskripsi</label>
                                <Textarea
                                  placeholder="Deskripsi kriteria penilaian"
                                  value={rubricForm.description || ''}
                                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                    setRubricForm((prev: CreateAssessmentRubricInput) => ({ ...prev, description: e.target.value || null }))
                                  }
                                  rows={3}
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">Nilai Minimum *</label>
                                  <Input
                                    type="number"
                                    placeholder="0"
                                    value={rubricForm.min_score}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                      setRubricForm((prev: CreateAssessmentRubricInput) => ({ ...prev, min_score: parseFloat(e.target.value) || 0 }))
                                    }
                                    min="0"
                                    step="0.1"
                                    required
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">Nilai Maksimum *</label>
                                  <Input
                                    type="number"
                                    placeholder="100"
                                    value={rubricForm.max_score}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                      setRubricForm((prev: CreateAssessmentRubricInput) => ({ ...prev, max_score: parseFloat(e.target.value) || 100 }))
                                    }
                                    min="0"
                                    step="0.1"
                                    required
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end space-x-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => setIsRubricDialogOpen(false)}
                                >
                                  Batal
                                </Button>
                                <Button type="submit" disabled={isLoading} className="bg-purple-600 hover:bg-purple-700">
                                  {isLoading ? 'Menyimpan...' : 'Simpan'}
                                </Button>
                              </div>
                            </form>
                          </DialogContent>
                        </Dialog>
                      </div>

                      {rubrics.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <p className="text-lg">📋 Belum ada rubrik penilaian</p>
                          <p>Klik "Tambah Rubrik" untuk menambah kriteria penilaian</p>
                        </div>
                      ) : (
                        <div className="grid gap-3">
                          {rubrics.map((rubric: AssessmentRubric) => (
                            <Card key={rubric.id} className="border border-gray-200">
                              <CardContent className="p-4">
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <h5 className="font-medium text-purple-900">{rubric.criteria_name}</h5>
                                    {rubric.description && (
                                      <p className="text-gray-600 text-sm mt-1">{rubric.description}</p>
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
                </div>
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
