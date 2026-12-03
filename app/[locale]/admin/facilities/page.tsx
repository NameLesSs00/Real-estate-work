'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, X, Edit2, Trash2, Loader2, 
  Search, CheckCircle2, Languages 
} from 'lucide-react';
import { getFacilities, getFacilityById, createFacility, updateFacility, deleteFacility, Facility } from '@/lib/api/facilities';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import IconPicker from '@/components/admin/IconPicker';
import { getFacilityServiceIcon } from '@/lib/icons/facilityServiceIcons';
import { useToast } from '@/lib/contexts/ToastContext';

export default function FacilitiesPage() {
  const toast = useToast();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Add Facility state
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState({ en: '', de: '', it: '' });
  const [newIcon, setNewIcon] = useState<string | null>(null);

  // Edit Facility state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState({ en: '', de: '', it: '' });
  const [editingIcon, setEditingIcon] = useState<string | null>(null);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Delete state
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchFacilities = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFacilities();
      setFacilities(data);
    } catch {
      toast.error('Failed to load facilities.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchFacilities();
  }, [fetchFacilities]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.en) return;
    setLoading(true);
    try {
      await createFacility({ name: newName, icon: newIcon });
      toast.success('Facility added successfully!');
      setNewName({ en: '', de: '', it: '' });
      setNewIcon(null);
      setShowAdd(false);
      fetchFacilities();
    } catch {
      toast.error('Failed to add facility.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setLoading(true);
    try {
      await updateFacility({ id: editingId, name: editingName, icon: editingIcon });
      toast.success('Facility updated successfully!');
      setEditingId(null);
      setEditingIcon(null);
      setShowEditModal(false);
      fetchFacilities();
    } catch {
      toast.error('Failed to update facility.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = async (facility: Facility) => {
    setEditingId(facility.id);
    setEditingIcon(facility.icon ?? null);
    setShowEditModal(true);
    
    // Fallback based on list data
    const nameObjRaw = typeof facility.name === 'object' ? facility.name : { en: facility.name, de: facility.name, it: facility.name };
    const nameObj = nameObjRaw as Record<string, string>;
    setEditingName({
      en: nameObj.en || nameObj.En || '',
      de: nameObj.de || nameObj.De || '',
      it: nameObj.it || nameObj.It || ''
    });

    try {
      setIsFetchingDetails(true);
      
      // Fetch full details for all languages
      const [enRes, deRes, itRes] = await Promise.all([
        getFacilityById(facility.id, 'en'),
        getFacilityById(facility.id, 'de'),
        getFacilityById(facility.id, 'it')
      ]);

      const enName = enRes.name as Record<string, string>;
      const deName = deRes.name as Record<string, string>;
      const itName = itRes.name as Record<string, string>;

      setEditingName({
        en: typeof enRes.name === 'string' ? enRes.name : enName?.en || enName?.En || '',
        de: typeof deRes.name === 'string' ? deRes.name : deName?.de || deName?.De || '',
        it: typeof itRes.name === 'string' ? itRes.name : itName?.it || itName?.It || ''
      });
      setEditingIcon(enRes.icon ?? facility.icon ?? null);
    } catch (e) {
      console.error('Failed to fetch full facility details:', e);
    } finally {
      setIsFetchingDetails(false);
    }
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setIsDeleting(true);
    try {
      await deleteFacility(deleteId);
      toast.success('Facility deleted successfully!');
      fetchFacilities();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to delete facility.';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const filteredFacilities = facilities.filter(f => {
    const name = typeof f.name === 'object' ? Object.values(f.name).join(' ') : String(f.name);
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const getDisplayName = (f: Facility) => {
    if (typeof f.name === 'object' && f.name !== null) {
      const nameObj = f.name as Record<string, string>;
      return nameObj.en || nameObj.de || nameObj.it || 'Unknown';
    }
    return f.name;
  };

  return (
    <div className="p-8 md:p-12 min-h-screen font-inter bg-admin-bg">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-[36px] font-bold text-brand-primary mb-2">Facilities</h1>
            <p className="text-admin-muted text-lg">Manage project and unit amenities.</p>
          </div>
          <button 
            onClick={() => setShowAdd(!showAdd)}
            className="bg-brand-primary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 hover:bg-brand-primary-hover transition-all shadow-lg active:scale-95"
          >
            {showAdd ? <X size={20} /> : <Plus size={20} />}
            {showAdd ? 'Cancel' : 'Add New Facility'}
          </button>
        </div>

        {/* Add Form */}
        <AnimatePresence>
          {showAdd && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mb-10"
            >
              <form onSubmit={handleAdd} className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <label className="text-[14px] font-bold text-brand-primary ml-1">English Name</label>
                    <input 
                      type="text" 
                      value={newName.en}
                      onChange={(e) => setNewName({...newName, en: e.target.value})}
                      placeholder="e.g. Swimming Pool"
                      className="w-full bg-admin-bg border border-gray-100 rounded-xl px-5 py-4 outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[14px] font-bold text-brand-primary ml-1">German Name</label>
                    <input 
                      type="text" 
                      value={newName.de}
                      onChange={(e) => setNewName({...newName, de: e.target.value})}
                      placeholder="e.g. Schwimmbad"
                      className="w-full bg-admin-bg border border-gray-100 rounded-xl px-5 py-4 outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[14px] font-bold text-brand-primary ml-1">Italian Name</label>
                    <input 
                      type="text" 
                      value={newName.it}
                      onChange={(e) => setNewName({...newName, it: e.target.value})}
                      placeholder="e.g. Basen"
                      className="w-full bg-admin-bg border border-gray-100 rounded-xl px-5 py-4 outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all"
                      required
                    />
                  </div>
                  <IconPicker value={newIcon} onChange={setNewIcon} />
                </div>
                <div className="flex justify-end pt-2">
                  <button 
                    disabled={loading}
                    className="bg-brand-primary text-white px-10 py-4 rounded-xl font-bold shadow-md hover:scale-105 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading && <Loader2 className="animate-spin" size={20} />}
                    Create Facility
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search */}
        <div className="relative mb-8">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search facilities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-gray-100 rounded-2xl py-4 pl-14 pr-6 text-[16px] outline-none focus:ring-4 focus:ring-brand-primary/5 shadow-sm transition-all"
          />
        </div>

        {/* List */}
        <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50/50">
              <tr className="text-brand-primary text-[14px] font-bold uppercase tracking-wider">
                <th className="px-8 py-6 w-24">ID</th>
                <th className="px-8 py-6 w-56">Icon</th>
                <th className="px-8 py-6">Name</th>
                <th className="px-8 py-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredFacilities.map((facility) => {
                const FacilityIcon = getFacilityServiceIcon(facility.icon);

                return (
                <tr key={facility.id} className="hover:bg-gray-50/30 transition-colors group">
                  <td className="px-8 py-6 font-mono text-sm text-gray-400">#{facility.id}</td>
                  <td className="px-8 py-6">
                    {FacilityIcon && (
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-primary">
                          <FacilityIcon size={20} />
                        </span>
                        <span className="text-[12px] font-semibold text-gray-400">{facility.icon ?? 'Default'}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-8 py-6">
                    <span className="font-bold text-brand-primary text-[16px]">{getDisplayName(facility)}</span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEditClick(facility)}
                        className="p-2.5 text-brand-primary/70 hover:text-brand-primary hover:bg-gray-100 rounded-xl transition-all flex items-center justify-center"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => setDeleteId(facility.id)} className="p-2.5 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
                );
              })}
              {filteredFacilities.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center text-gray-400">
                    <p className="text-lg">No facilities found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Edit Modal */}
        <AnimatePresence>
          {showEditModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => !loading && !isFetchingDetails && setShowEditModal(false)}
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              >
                {isFetchingDetails ? (
                  <div className="p-12 flex flex-col items-center justify-center gap-4">
                    <Loader2 className="animate-spin text-brand-primary" size={48} />
                    <p className="text-brand-muted font-semibold">Loading facility details...</p>
                  </div>
                ) : (
                  <form onSubmit={handleUpdate} className="p-8">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-brand-primary-soft rounded-2xl">
                          <Languages className="text-brand-primary" size={24} />
                        </div>
                        <div>
                          <h2 className="text-[28px] font-bold text-brand-primary">Edit Facility</h2>
                          <p className="text-brand-muted text-sm">Update in all languages</p>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setShowEditModal(false)}
                        disabled={loading}
                        className="p-2 hover:bg-gray-100 rounded-xl transition-all disabled:opacity-50"
                      >
                        <X size={24} className="text-gray-400" />
                      </button>
                    </div>

                    {/* Icon Picker */}
                    <div className="mb-8">
                      <label className="text-[14px] font-bold text-brand-primary ml-1 mb-3 block">Icon</label>
                      <IconPicker value={editingIcon} onChange={setEditingIcon} />
                    </div>

                    {/* Language Inputs */}
                    <div className="space-y-6 mb-8">
                      {/* English */}
                      <div className="space-y-2">
                        <label className="text-[14px] font-bold text-brand-primary ml-1 flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-bold">EN</span>
                          English Name
                        </label>
                        <input 
                          type="text" 
                          value={editingName.en}
                          onChange={(e) => setEditingName({...editingName, en: e.target.value})}
                          placeholder="e.g. Swimming Pool"
                          className="w-full bg-admin-bg border border-gray-100 rounded-xl px-5 py-4 text-[16px] outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all"
                          required
                        />
                      </div>

                      {/* German */}
                      <div className="space-y-2">
                        <label className="text-[14px] font-bold text-brand-primary ml-1 flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded text-xs font-bold">DE</span>
                          German Name
                        </label>
                        <input 
                          type="text" 
                          value={editingName.de}
                          onChange={(e) => setEditingName({...editingName, de: e.target.value})}
                          placeholder="e.g. Schwimmbad"
                          className="w-full bg-admin-bg border border-gray-100 rounded-xl px-5 py-4 text-[16px] outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all"
                          required
                        />
                      </div>

                      {/* Italian */}
                      <div className="space-y-2">
                        <label className="text-[14px] font-bold text-brand-primary ml-1 flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-bold">IT</span>
                          Italian Name
                        </label>
                        <input 
                          type="text" 
                          value={editingName.it}
                          onChange={(e) => setEditingName({...editingName, it: e.target.value})}
                          placeholder="e.g. Piscina"
                          className="w-full bg-admin-bg border border-gray-100 rounded-xl px-5 py-4 text-[16px] outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all"
                          required
                        />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                      <button 
                        type="button"
                        onClick={() => setShowEditModal(false)}
                        disabled={loading}
                        className="px-6 py-3 text-brand-muted font-bold rounded-xl hover:bg-gray-100 transition-all disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        disabled={loading}
                        className="bg-brand-primary text-white px-8 py-3 rounded-xl font-bold shadow-md hover:bg-brand-primary-hover transition-all disabled:opacity-50 flex items-center gap-2"
                      >
                        {loading && <Loader2 className="animate-spin" size={20} />}
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <ConfirmDialog
          isOpen={deleteId !== null}
          title="Delete Facility"
          message="Are you sure you want to delete this facility? This action cannot be undone."
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteId(null)}
          isLoading={isDeleting}
        />
      </div>
    </div>
  );
}
