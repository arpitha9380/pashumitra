import React, { useEffect, useState } from 'react';
import { monitoringService } from '../services/monitoringService';
import { farmService } from '../services/farmService';
import { Farm, FarmMonitoringPhoto, MonitoringCategory } from '../types';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { SkeletonCard } from '../components/Skeletons';
import { formatDate } from '../utils/formatters';
import { Camera, MapPin, Plus, Trash2, Upload, Clock, User } from 'lucide-react';

const CATEGORIES: Array<{ value: MonitoringCategory; label: string }> = [
  { value: 'HYGIENE', label: 'Hygiene' },
  { value: 'CLEANING', label: 'Cleaning' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'ANIMAL_AREA', label: 'Animal Area' },
  { value: 'FEED_STORAGE', label: 'Feed Storage' },
  { value: 'WATER_FACILITY', label: 'Water Facility' },
];

const compressImageToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1024;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
};

export const FarmMonitoring: React.FC = () => {
  const [photos, setPhotos] = useState<FarmMonitoringPhoto[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<FarmMonitoringPhoto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [farmFilter, setFarmFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    farmId: 0,
    category: 'HYGIENE' as MonitoringCategory,
    title: '',
    notes: '',
    imageUrl: '',
    locationLabel: '',
    latitude: null as number | null,
    longitude: null as number | null,
    accuracyMeters: null as number | null,
  });
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'captured' | 'unavailable'>('idle');

  const fetchFarms = async () => {
    try {
      const res = await farmService.getFarms();
      if (res.success && Array.isArray(res.data)) {
        setFarms(res.data);
        if (res.data.length > 0) {
          setFormData((prev) => ({ ...prev, farmId: prev.farmId || res.data[0].id }));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      const res = await monitoringService.getPhotos({
        farmId: farmFilter || undefined,
        category: categoryFilter || undefined,
      });
      if (res.success) setPhotos(res.data || []);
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
    fetchPhotos();
  }, [farmFilter, categoryFilter]);

  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('unavailable');
      return;
    }
    setGpsStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: parseFloat(pos.coords.latitude.toFixed(6)),
          longitude: parseFloat(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(pos.coords.accuracy),
        }));
        setGpsStatus('captured');
      },
      () => {
        setGpsStatus('unavailable');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleOpenUpload = () => {
    if (farms.length === 0) {
      alert('Please register or be assigned to a farm before uploading monitoring photographs.');
      return;
    }
    setFormData({
      farmId: farmFilter ? parseInt(farmFilter, 10) : farms[0].id,
      category: 'HYGIENE',
      title: '',
      notes: '',
      imageUrl: '',
      locationLabel: '',
      latitude: null,
      longitude: null,
      accuracyMeters: null,
    });
    setGpsStatus('idle');
    setIsModalOpen(true);
    requestGpsLocation();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setFormData((prev) => ({ ...prev, imageUrl: compressed }));
    } catch {
      alert('Could not process image file. Please try another JPEG or PNG image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.imageUrl) {
      alert('Please select or capture a photograph first.');
      return;
    }
    setSubmitting(true);
    try {
      await monitoringService.uploadPhoto({
        ...formData,
        capturedAt: new Date().toISOString(),
      });
      setIsModalOpen(false);
      fetchPhotos();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error uploading monitoring photograph');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this monitoring photograph?')) {
      try {
        await monitoringService.deletePhoto(id);
        fetchPhotos();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting photograph');
      }
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Farm Monitoring (Photo Evidence)</h2>
          <p className="text-xs text-[#647067]">
            Upload timestamped farm condition photographs with optional GPS location for remote visibility
          </p>
        </div>
        <button
          onClick={handleOpenUpload}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Photo Evidence</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategoryFilter('')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              categoryFilter === ''
                ? 'bg-[#15803D] text-white border-[#15803D]'
                : 'bg-[#F6F8F5] text-[#647067] border-[#DDE5DE]'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategoryFilter(cat.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                categoryFilter === cat.value
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-[#F6F8F5] text-[#647067] border-[#DDE5DE]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <select
          value={farmFilter}
          onChange={(e) => setFarmFilter(e.target.value)}
          className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs font-semibold text-[#17201A] w-full md:w-56"
        >
          <option value="">All Authorized Farms</option>
          {farms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : photos.length === 0 ? (
        <EmptyState
          title="No Monitoring Photographs Yet"
          description="Capture and upload farm hygiene, feed storage, water facility, or animal area photographs as timestamped evidence."
          actionLabel="Upload Photo Evidence"
          onAction={handleOpenUpload}
          icon={<Camera className="w-8 h-8" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="bg-white rounded-2xl border border-[#DDE5DE] shadow-xs overflow-hidden flex flex-col"
            >
              <div
                onClick={() => setSelectedPhoto(photo)}
                className="h-48 bg-slate-100 overflow-hidden cursor-pointer relative group"
              >
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-white/95 text-[#15803D] border border-[#DCFCE7] shadow-xs">
                  {photo.category.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#17201A]">{photo.title}</h3>
                    <button
                      onClick={() => handleDelete(photo.id)}
                      className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0"
                      title="Delete Photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-[#15803D] mt-0.5">{photo.farm?.name}</p>
                  {photo.notes && <p className="text-xs text-[#647067] mt-1 line-clamp-2">{photo.notes}</p>}
                </div>

                <div className="pt-3 border-t border-[#DDE5DE] space-y-1.5 text-[11px] text-[#647067]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {photo.uploadedBy?.name || 'Farm Staff'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDate(photo.capturedAt)}
                    </span>
                  </div>

                  {photo.latitude != null && photo.longitude != null ? (
                    <div className="flex items-center justify-between text-[#15803D] font-semibold">
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        {photo.latitude.toFixed(4)}, {photo.longitude.toFixed(4)}
                        {photo.accuracyMeters ? ` (±${photo.accuracyMeters}m)` : ''}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${photo.latitude},${photo.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline shrink-0 ml-2"
                      >
                        Map
                      </a>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-slate-400">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{photo.locationLabel || 'GPS not attached'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Upload Farm Monitoring Photograph"
        subtitle="GPS coordinates are optional and only saved when granted by your browser."
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Farm *</label>
              <select
                value={formData.farmId}
                onChange={(e) => setFormData({ ...formData, farmId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as MonitoringCategory })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1">Photo Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Morning barn floor sanitization"
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1">Select or Capture Photo *</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#DDE5DE] rounded-xl p-4 cursor-pointer hover:bg-[#F6F8F5] transition-colors">
              <Upload className="w-6 h-6 text-[#15803D] mb-1" />
              <span className="text-xs font-semibold text-[#17201A]">Click to choose photo or open camera</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {formData.imageUrl && (
              <img
                src={formData.imageUrl}
                alt="Preview"
                className="mt-3 w-full h-40 object-cover rounded-xl border border-[#DDE5DE]"
              />
            )}
          </div>

          {/* Optional GPS Status Box */}
          <div className="p-3 rounded-xl bg-[#F6F8F5] border border-[#DDE5DE] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#15803D]" />
              {gpsStatus === 'captured' && formData.latitude != null ? (
                <span className="text-[#15803D] font-semibold">
                  GPS Captured: {formData.latitude}, {formData.longitude} (±{formData.accuracyMeters}m)
                </span>
              ) : gpsStatus === 'requesting' ? (
                <span className="text-[#647067]">Requesting device GPS location...</span>
              ) : (
                <span className="text-[#647067]">
                  Location unavailable or permission not granted — upload will proceed without GPS.
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={requestGpsLocation}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#DDE5DE] font-semibold text-[#17201A] shrink-0"
            >
              Retry GPS
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Area / Location Note</label>
              <input
                type="text"
                value={formData.locationLabel}
                onChange={(e) => setFormData({ ...formData, locationLabel: e.target.value })}
                placeholder="Shed B - West Milking Bay"
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Observation Notes</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Floor washed and dry bedding spread"
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-[#DDE5DE]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE5DE] text-[#647067] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs disabled:opacity-50"
            >
              {submitting ? 'Uploading...' : 'Save Photo Evidence'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lightbox Modal */}
      <Modal
        isOpen={!!selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
        title={selectedPhoto?.title || 'Monitoring Photo'}
        subtitle={
          selectedPhoto
            ? `${selectedPhoto.farm?.name} • ${selectedPhoto.category.replace(/_/g, ' ')} • Uploaded by ${selectedPhoto.uploadedBy?.name}`
            : ''
        }
        maxWidth="2xl"
      >
        {selectedPhoto && (
          <div className="space-y-3">
            <img
              src={selectedPhoto.imageUrl}
              alt={selectedPhoto.title}
              className="w-full max-h-[60vh] object-contain rounded-xl bg-slate-900"
            />
            <div className="text-xs text-[#647067] flex flex-wrap justify-between gap-2">
              <span>Captured: {new Date(selectedPhoto.capturedAt).toLocaleString('en-IN')}</span>
              {selectedPhoto.latitude != null && selectedPhoto.longitude != null && (
                <span>
                  GPS: {selectedPhoto.latitude}, {selectedPhoto.longitude}
                </span>
              )}
            </div>
            {selectedPhoto.notes && <p className="text-xs text-[#17201A]">{selectedPhoto.notes}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
};
