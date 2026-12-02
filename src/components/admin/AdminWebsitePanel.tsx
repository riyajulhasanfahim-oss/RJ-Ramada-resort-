import React, { useEffect, useState } from 'react';
import {
  Upload,
  Save,
  Plus,
  Trash2,
  Power,
  Check,
  X,
  Loader2,
  AlertCircle,
  Globe,
  Images,
  RotateCcw,
  BedDouble,
} from 'lucide-react';
import type { GalleryItem, ResortSettings } from '../../config/resortConfig';
import { ResortImage } from '../ResortImage';
import {
  deleteGalleryPhotoAdmin,
  saveGalleryPhotoAdmin,
  saveSiteSettingsAdmin,
} from '../../services/adminService';
import { uploadResortImage } from '../../utils/imageUpload';

interface AdminWebsitePanelProps {
  settings: ResortSettings;
  galleryItems: GalleryItem[];
  onRefresh: () => Promise<void>;
  onNavigateRooms?: () => void;
}

const GALLERY_CATEGORIES: GalleryItem['category'][] = [
  'Resort & Pool',
  'Rooms & Suites',
  'Beachfront',
];

export function AdminWebsitePanel({
  settings,
  galleryItems,
  onRefresh,
  onNavigateRooms,
}: AdminWebsitePanelProps) {
  const [form, setForm] = useState<ResortSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Gallery Modal state
  const [editingPhoto, setEditingPhoto] = useState<GalleryItem | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingLogo(true);
    try {
      const res = await uploadResortImage(file, 'branding', {
        maxWidth: 420,
        maxDataUrlLength: 90_000,
      });
      setForm((prev) => ({ ...prev, logoImage: res.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload resort logo.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingBanner(true);
    try {
      const res = await uploadResortImage(file, 'branding', {
        maxWidth: 1400,
        maxDataUrlLength: 175_000,
      });
      setForm((prev) => ({ ...prev, heroBannerImage: res.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload hero banner image.');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!form.tagline.trim() || !form.phoneDisplay.trim()) {
      setError('Tagline and contact phone number are required.');
      return;
    }

    setSavingSettings(true);
    try {
      await saveSiteSettingsAdmin(form);
      await onRefresh();
      setNotice('Website settings, logo, banner, contact links, and booking policies saved live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save website settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const openAddGalleryPhoto = () => {
    setEditingPhoto({
      id: `gallery-${Date.now().toString(36)}`,
      title: '',
      category: 'Resort & Pool',
      caption: '',
      image: '',
      imageAlt: '',
      sortOrder: galleryItems.length + 1,
      isActive: true,
    });
    setError(null);
  };

  const handleGalleryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingPhoto) return;
    setError(null);
    setUploadingGallery(true);
    try {
      const res = await uploadResortImage(file, 'gallery', {
        maxWidth: 1100,
        maxDataUrlLength: 155_000,
      });
      setEditingPhoto({ ...editingPhoto, image: res.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload gallery image.');
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleSaveGalleryPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto) return;
    setError(null);
    setNotice(null);

    if (!editingPhoto.title.trim() || !editingPhoto.image.trim()) {
      setError('Please provide both a photo title and an uploaded image or URL.');
      return;
    }

    setSavingPhoto(true);
    try {
      await saveGalleryPhotoAdmin({
        ...editingPhoto,
        imageAlt: editingPhoto.imageAlt || `${editingPhoto.title} at ${settings.brandName}`,
      });
      await onRefresh();
      setNotice(`Saved gallery photo "${editingPhoto.title}".`);
      setEditingPhoto(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery photo.');
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleToggleGalleryPhoto = async (item: GalleryItem) => {
    setBusyPhotoId(item.id);
    setError(null);
    try {
      await saveGalleryPhotoAdmin({ ...item, isActive: item.isActive === false });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update gallery item.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleDeleteGalleryPhoto = async (item: GalleryItem) => {
    setBusyPhotoId(item.id);
    setError(null);
    try {
      await deleteGalleryPhotoAdmin(item.id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice(`Removed "${item.title}" from the gallery.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete gallery photo.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && !editingPhoto && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Section 1: Resort Logo, Banner, Contact & Booking Policies */}
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-[#0A2240]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0A2240]">
                Resort Branding, Banner, Contact &amp; Policies
              </h2>
              <p className="text-xs text-slate-500">
                Updates publish live across Home, Rooms, About, Contact, Policy, and Footer.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onNavigateRooms && (
              <button
                type="button"
                onClick={onNavigateRooms}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
              >
                <BedDouble className="h-4 w-4 text-[#9A6A04]" />
                <span>Manage Room Pricing</span>
              </button>
            )}
            <button
              type="submit"
              disabled={savingSettings || uploadingBanner || uploadingLogo}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-5 py-2 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Website Settings</span>
            </button>
          </div>
        </div>

        {/* Resort Logo Uploader */}
        <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
              {form.logoImage ? (
                <img
                  src={form.logoImage}
                  alt="Custom resort logo preview"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-[11px] font-bold text-[#0A2240] text-center leading-tight">
                  Default Crest
                </span>
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-[#0A2240]">Resort Logo</p>
              <p className="text-[11px] text-slate-500">
                Upload a custom square/transparent logo to Firebase Storage or keep the default RJ
                Ramada crest.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer">
              {uploadingLogo ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-[#F5B922]" />
              )}
              <span>Upload Logo</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingLogo}
                onChange={(e) => void handleLogoUpload(e)}
                className="sr-only"
              />
            </label>
            {form.logoImage && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoImage: '' })}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Hero Banner Preview + Upload */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <ResortImage
                src={form.heroBannerImage}
                alt="Homepage Hero Banner Preview"
                fallbackTitle={form.brandName}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-bold text-[#0A2240]">Homepage Hero Banner Image</p>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer">
                {uploadingBanner ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 text-[#F5B922]" />
                )}
                <span>Upload New Banner</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingBanner}
                  onChange={(e) => void handleBannerUpload(e)}
                  className="sr-only"
                />
              </label>
              <span className="text-xs text-slate-500">Uploaded to Firebase Storage (16:9)</span>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Or Banner Image URL
              </label>
              <input
                type="text"
                value={form.heroBannerImage}
                onChange={(e) => setForm({ ...form, heroBannerImage: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-xs text-[#0A2240]"
              />
            </div>
          </div>
        </div>

        {/* Text & Policy Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Hero Headline *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Location Label
            </label>
            <input
              type="text"
              maxLength={120}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Hero Subheadline
            </label>
            <input
              type="text"
              maxLength={300}
              value={form.heroSubtitle}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Contact Phone Number *
            </label>
            <input
              type="text"
              required
              maxLength={24}
              value={form.phoneDisplay}
              onChange={(e) => setForm({ ...form, phoneDisplay: e.target.value })}
              placeholder="01884-267928"
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              WhatsApp Number (Country Code + Digits) *
            </label>
            <input
              type="text"
              required
              maxLength={20}
              value={form.whatsappNumber}
              onChange={(e) =>
                setForm({ ...form, whatsappNumber: e.target.value.replace(/\D/g, '') })
              }
              placeholder="8801884267928"
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Reservation Desk Email
            </label>
            <input
              type="email"
              maxLength={160}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                Check-in Time
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.checkInTime}
                onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
                className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                Check-out Time
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.checkOutTime}
                onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })}
                className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Location Direction Note
            </label>
            <input
              type="text"
              maxLength={300}
              value={form.locationNote}
              onChange={(e) => setForm({ ...form, locationNote: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              About Page Heading
            </label>
            <input
              type="text"
              maxLength={140}
              value={form.aboutTitle}
              onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              About Page Story Description
            </label>
            <textarea
              rows={3}
              maxLength={1200}
              value={form.aboutDescription}
              onChange={(e) => setForm({ ...form, aboutDescription: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-[#FAFBFD] p-3 text-sm text-[#0A2240]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Pay at Hotel Booking Policy Note
            </label>
            <textarea
              rows={2}
              maxLength={600}
              value={form.payAtHotelPolicyNote}
              onChange={(e) => setForm({ ...form, payAtHotelPolicyNote: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-[#FAFBFD] p-3 text-sm text-[#0A2240]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Cancellation Policy Note
            </label>
            <textarea
              rows={2}
              maxLength={600}
              value={form.cancellationPolicyNote}
              onChange={(e) => setForm({ ...form, cancellationPolicyNote: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-[#FAFBFD] p-3 text-sm text-[#0A2240]"
            />
          </div>
        </div>
      </form>

      {/* Section 2: Resort Photo Gallery Manager */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Images className="h-5 w-5 text-[#0A2240]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0A2240]">
                Resort Photo Gallery ({galleryItems.length})
              </h2>
              <p className="text-xs text-slate-500">
                Upload to Firebase Storage, organize, hide, or delete homepage gallery images.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddGalleryPhoto}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0A2240] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#11325B] cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#F5B922]" />
            <span>Add Gallery Photo</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {galleryItems.map((item) => {
            const disabled = item.isActive === false;
            const busy = busyPhotoId === item.id;
            return (
              <article
                key={item.id}
                className={`overflow-hidden rounded-xl border border-slate-200 bg-[#FAFBFD] flex flex-col ${
                  disabled ? 'opacity-70' : ''
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <ResortImage
                    src={item.image}
                    alt={item.imageAlt}
                    fallbackTitle={item.title}
                    className={`h-full w-full object-cover ${disabled ? 'grayscale-[40%]' : ''}`}
                  />
                  <span className="absolute bottom-2 left-2.5 rounded bg-[#06162B]/75 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {item.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0A2240]">{item.title}</h3>
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      #{item.sortOrder ?? 0}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">{item.caption}</p>
                  <div className="mt-auto flex items-center gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPhoto({ ...item });
                        setError(null);
                      }}
                      className="min-h-[38px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0A2240] hover:bg-slate-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleGalleryPhoto(item)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0A2240] hover:bg-slate-50 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{disabled ? 'Show' : 'Hide'}</span>
                    </button>
                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteGalleryPhoto(item)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Add / Edit Gallery Photo Modal */}
      {editingPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-editor-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06162B]/65 sm:items-center sm:p-4"
          onClick={() => setEditingPhoto(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3
                id="gallery-editor-title"
                className="font-display text-xl font-semibold text-[#0A2240]"
              >
                Gallery Photo
              </h3>
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                aria-label="Close modal"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveGalleryPhoto(e)}
              className="p-5 space-y-4 max-h-[82vh] overflow-y-auto"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {editingPhoto.image && (
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <ResortImage
                    src={editingPhoto.image}
                    alt={editingPhoto.title || 'Preview'}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer">
                  {uploadingGallery ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#F5B922]" />
                  )}
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingGallery}
                    onChange={(e) => void handleGalleryFileUpload(e)}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={editingPhoto.image}
                  onChange={(e) => setEditingPhoto({ ...editingPhoto, image: e.target.value })}
                  placeholder="Or paste image URL"
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-xs text-[#0A2240]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                  Photo Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editingPhoto.title}
                  onChange={(e) => setEditingPhoto({ ...editingPhoto, title: e.target.value })}
                  placeholder="e.g., Sunset Infinity Pool"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Category
                  </label>
                  <select
                    value={editingPhoto.category}
                    onChange={(e) =>
                      setEditingPhoto({
                        ...editingPhoto,
                        category: e.target.value as GalleryItem['category'],
                      })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={editingPhoto.sortOrder ?? 1}
                    onChange={(e) =>
                      setEditingPhoto({
                        ...editingPhoto,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                  Caption
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={editingPhoto.caption}
                  onChange={(e) => setEditingPhoto({ ...editingPhoto, caption: e.target.value })}
                  placeholder="Short description shown on gallery card"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(null)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPhoto || uploadingGallery}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-5 py-2 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] disabled:opacity-60 cursor-pointer"
                >
                  {savingPhoto && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save Photo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
