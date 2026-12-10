import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { Animal, Farm, Species, Gender, AnimalStatus } from '../types';
import { Modal } from '../components/Modal';
import { SkeletonTable } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import { formatDate } from '../utils/formatters';
import {
  Beef,
  Search,
  Plus,
  Eye,
  Edit3,
  Trash2,
  ArrowUpDown,
} from 'lucide-react';

export const Animals: React.FC = () => {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);

  // Filters & Search
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('search') || '');

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null) {
      setSearch(paramSearch);
    }
  }, [searchParams]);
  const [selectedSpecies, setSelectedSpecies] = useState('');
  const [selectedBreed, setSelectedBreed] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedFarm, setSelectedFarm] = useState('');
  const [sortBy, setSortBy] = useState<'age' | 'weight' | 'tagNumber'>('tagNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form State
  const [formData, setFormData] = useState({
    farmId: 1,
    tagNumber: '',
    name: '',
    species: 'COW' as Species,
    breed: 'Holstein Friesian',
    gender: 'FEMALE' as Gender,
    dateOfBirth: '2022-01-15',
    weight: 450,
    color: 'Black and White',
    purchaseDate: '2023-01-10',
    purchasePrice: 65000,
    status: 'ACTIVE' as AnimalStatus,
  });

  const navigate = useNavigate();

  const fetchFarms = async () => {
    try {
      const res = await farmService.getFarms();
      if (res.success) {
        setFarms(res.data);
        if (res.data.length > 0) setFormData((prev) => ({ ...prev, farmId: res.data[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnimals = async () => {
    setLoading(true);
    try {
      const params: any = {
        search,
        species: selectedSpecies || undefined,
        breed: selectedBreed || undefined,
        gender: selectedGender || undefined,
        status: selectedStatus || undefined,
        farmId: selectedFarm || undefined,
        sortBy,
        sortOrder,
      };
      const res = await animalService.getAnimals(params);
      if (res.success) setAnimals(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarms();
  }, []);

  useEffect(() => {
    fetchAnimals();
  }, [search, selectedSpecies, selectedBreed, selectedGender, selectedStatus, selectedFarm, sortBy, sortOrder]);

  const handleOpenAdd = () => {
    setEditingAnimal(null);
    setFormData({
      farmId: farms[0]?.id || 1,
      tagNumber: `TAG-${Math.floor(1000 + Math.random() * 9000)}`,
      name: 'Dairy Cow',
      species: 'COW',
      breed: 'Holstein Friesian',
      gender: 'FEMALE',
      dateOfBirth: '2022-01-15',
      weight: 480,
      color: 'Black and White',
      purchaseDate: '2023-01-10',
      purchasePrice: 70000,
      status: 'ACTIVE',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (animal: Animal) => {
    setEditingAnimal(animal);
    setFormData({
      farmId: animal.farmId,
      tagNumber: animal.tagNumber,
      name: animal.name,
      species: animal.species,
      breed: animal.breed,
      gender: animal.gender,
      dateOfBirth: animal.dateOfBirth.split('T')[0],
      weight: animal.weight,
      color: animal.color,
      purchaseDate: animal.purchaseDate.split('T')[0],
      purchasePrice: animal.purchasePrice,
      status: animal.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAnimal) {
        await animalService.updateAnimal(editingAnimal.id, formData);
      } else {
        await animalService.createAnimal(formData);
      }
      setIsModalOpen(false);
      fetchAnimals();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving animal');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this animal? All records associated with it will be removed.')) {
      try {
        await animalService.deleteAnimal(id);
        fetchAnimals();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting animal');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Livestock Inventory</h2>
          <p className="text-xs text-[#647067]">Manage cows, buffaloes, breeds, health status & 360° profiles</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Animal</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by tag number or animal name..."
              className="w-full pl-10 pr-4 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs text-[#17201A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]"
            />
          </div>

          {/* Quick Sort dropdown */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <ArrowUpDown className="w-4 h-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs font-semibold text-[#17201A]"
            >
              <option value="tagNumber">Sort by Tag Number</option>
              <option value="age">Sort by Age</option>
              <option value="weight">Sort by Weight</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] hover:bg-slate-100 text-[#17201A] font-bold text-xs rounded-xl"
            >
              {sortOrder.toUpperCase()}
            </button>
          </div>
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2 border-t border-[#DDE5DE]">
          <select
            value={selectedSpecies}
            onChange={(e) => setSelectedSpecies(e.target.value)}
            className="px-2.5 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] rounded-lg text-xs font-medium text-[#17201A]"
          >
            <option value="">All Species</option>
            <option value="COW">Cows</option>
            <option value="BUFFALO">Buffaloes</option>
          </select>

          <select
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            className="px-2.5 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] rounded-lg text-xs font-medium text-[#17201A]"
          >
            <option value="">All Genders</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-2.5 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] rounded-lg text-xs font-medium text-[#17201A]"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SOLD">SOLD</option>
            <option value="DECEASED">DECEASED</option>
            <option value="TRANSFERRED">TRANSFERRED</option>
          </select>

          <select
            value={selectedFarm}
            onChange={(e) => setSelectedFarm(e.target.value)}
            className="px-2.5 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] rounded-lg text-xs font-medium text-[#17201A]"
          >
            <option value="">All Farms</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={selectedBreed}
            onChange={(e) => setSelectedBreed(e.target.value)}
            placeholder="Filter by breed..."
            className="px-2.5 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] rounded-lg text-xs font-medium text-[#17201A] placeholder-slate-400"
          />
        </div>
      </div>

      {/* Animals Table */}
      {loading ? (
        <SkeletonTable />
      ) : animals.length === 0 ? (
        <EmptyState
          title="No Animals Found"
          description="No livestock matches your search criteria. Add your first animal to start tracking."
          actionLabel="Register New Animal"
          onAction={handleOpenAdd}
          icon={<Beef className="w-8 h-8" />}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#DDE5DE] shadow-xs overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F6F8F5] border-b border-[#DDE5DE] text-[11px] font-bold uppercase tracking-wider text-[#647067]">
                  <th className="py-3 px-4">Tag Number</th>
                  <th className="py-3 px-4">Name / Breed</th>
                  <th className="py-3 px-4">Species & Gender</th>
                  <th className="py-3 px-4">Farm Location</th>
                  <th className="py-3 px-4">Weight & DOB</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE5DE] text-xs">
                {animals.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F6F8F5]/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-[#17201A]">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7] font-extrabold flex items-center justify-center text-[10px]">
                          {a.species === 'COW' ? 'C' : 'B'}
                        </span>
                        <div>
                          <span>{a.tagNumber}</span>
                          <p className="text-[10px] text-[#647067] font-normal">{a.color}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#17201A]">{a.name}</p>
                      <p className="text-[11px] text-[#647067]">{a.breed}</p>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#17201A]">
                      <span>{a.species} ({a.gender})</span>
                    </td>
                    <td className="py-3 px-4 text-[#17201A] font-medium">{a.farm?.name || 'N/A'}</td>
                    <td className="py-3 px-4 text-[#17201A]">
                      <p className="font-semibold">{a.weight} Kg</p>
                      <p className="text-[10px] text-[#647067]">{formatDate(a.dateOfBirth)}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          a.status === 'ACTIVE'
                            ? 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                            : a.status === 'SOLD'
                            ? 'bg-slate-100 text-slate-700 border border-slate-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => navigate(`/animals/${a.id}`)}
                        className="p-1.5 rounded-lg text-[#15803D] hover:bg-[#F0FDF4]"
                        title="View Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(a)}
                        className="p-1.5 rounded-lg text-[#647067] hover:bg-slate-100"
                        title="Edit Animal"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(a.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="Delete Animal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Animal Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAnimal ? 'Edit Animal Details' : 'Register New Animal'}
        subtitle="Update livestock record parameters."
        maxWidth="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Farm *</label>
              <select
                value={formData.farmId}
                onChange={(e) => setFormData({ ...formData, farmId: parseInt(e.target.value, 10) })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Tag Number *</label>
              <input
                type="text"
                required
                value={formData.tagNumber}
                onChange={(e) => setFormData({ ...formData, tagNumber: e.target.value })}
                placeholder="TAG-1001"
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Animal Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ganga"
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Breed *</label>
              <input
                type="text"
                required
                value={formData.breed}
                onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                placeholder="Holstein Friesian"
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Species</label>
              <select
                value={formData.species}
                onChange={(e) => setFormData({ ...formData, species: e.target.value as Species })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              >
                <option value="COW">COW</option>
                <option value="BUFFALO">BUFFALO</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              >
                <option value="FEMALE">FEMALE</option>
                <option value="MALE">MALE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as AnimalStatus })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="SOLD">SOLD</option>
                <option value="DECEASED">DECEASED</option>
                <option value="TRANSFERRED">TRANSFERRED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Date of Birth</label>
              <input
                type="date"
                required
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Weight (Kg)</label>
              <input
                type="number"
                required
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Color</label>
              <input
                type="text"
                required
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="Black and White"
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Purchase Date</label>
              <input
                type="date"
                required
                value={formData.purchaseDate}
                onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Purchase Price (₹)</label>
              <input
                type="number"
                required
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 border border-[#DDE5DE] bg-white text-[#17201A] rounded-xl text-sm focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-[#DDE5DE]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DDE5DE] text-[#647067] hover:bg-[#F6F8F5] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs"
            >
              {editingAnimal ? 'Save Changes' : 'Create Animal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
