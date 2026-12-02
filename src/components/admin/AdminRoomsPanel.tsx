import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  Check,
  Power,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Star,
  CalendarClock,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  formatBDT,
  RESORT_MEDIA,
  ROOM_CATEGORIES,
  type RoomCategory,
  type RoomConfig,
} from '../../config/resortConfig';
import { ResortImage } from '../ResortImage';
import {
  adminToggleRoomDateBlock,
  deleteRoomAdmin,
  saveRoomAdmin,
  type RoomLockRecord,
} from '../../services/adminService';
import { getTodayDateString } from '../../services/bookingService';
import { uploadResortImage } from '../../utils/imageUpload';

interface AdminRoomsPanelProps {
  rooms: RoomConfig[];
  upcomingLocks: RoomLockRecord[];
  onRefresh: () => Promise<void>;
}

function createEmptyRoomDraft(): RoomConfig {
  const id = `room-${Date.now().toString(36)}`;
  return {
    id,
    slug: id,
    name: '',
    category: 'Standard',
    tagline: '',
    description: '',
    pricePerNight: 3000,
    maxGuests: 2,
    bedType: '1 King Bed',
    sizeSqFt: 320,
    viewType: 'Coastal View',
    image: RESORT_MEDIA.roomStandard,
    images: [RESORT_MEDIA.roomStandard],
    imageAlt: '',
    facilities: ['Air Conditioning', 'High-Speed Wi-Fi', 'Private Balcony', 'LED Smart TV'],
    highlights: ['Direct resort pool access', 'Daily housekeeping'],
    isActive: true,
  };
}

export function AdminRoomsPanel({ rooms, upcomingLocks, onRefresh }: AdminRoomsPanelProps) {
  const [editingRoom, setEditingRoom] = useState<RoomConfig | null>(null);
  const [availabilityRoom, setAvailabilityRoom] = useState<RoomConfig | null>(null);
  const [blockDateInput, setBlockDateInput] = useState(getTodayDateString());
  const [availabilityBusy, setAvailabilityBusy] = useState(false);

  const [isNewRoom, setIsNewRoom] = useState(false);
  const [facilityInput, setFacilityInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openAddRoom = () => {
    setEditingRoom(createEmptyRoomDraft());
    setIsNewRoom(true);
    setFacilityInput('');
    setHighlightInput('');
    setPhotoUrlInput('');
    setError(null);
  };

  const openEditRoom = (room: RoomConfig) => {
    const photos = room.images && room.images.length > 0 ? [...room.images] : [room.image];
    setEditingRoom({
      ...room,
      images: photos,
      facilities: [...room.facilities],
      highlights: [...room.highlights],
      isActive: room.isActive !== false,
    });
    setIsNewRoom(false);
    setFacilityInput('');
    setHighlightInput('');
    setPhotoUrlInput('');
    setError(null);
  };

  const handleToggleActive = async (room: RoomConfig) => {
    setBusyId(room.id);
    setError(null);
    setNotice(null);
    try {
      await saveRoomAdmin({ ...room, isActive: room.isActive === false });
      await onRefresh();
      setNotice(
        `${room.name} is now ${room.isActive === false ? 'enabled on the storefront' : 'disabled'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle room status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRoom = async (room: RoomConfig) => {
    setBusyId(room.id);
    setError(null);
    setNotice(null);
    try {
      await deleteRoomAdmin(room.id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice(`Deleted room "${room.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete room.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePhotoFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingRoom || !e.target.files || e.target.files.length === 0) return;
    setError(null);
    const currentImages = editingRoom.images ?? [];
    const remainingSlots = 5 - currentImages.length;
    if (remainingSlots <= 0) {
      setError('Maximum 5 photos per room. Remove an existing photo before uploading more.');
      e.target.value = '';
      return;
    }

    setUploadingPhotos(true);
    try {
      const files = Array.from(e.target.files).slice(0, remainingSlots);
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const res = await uploadResortImage(file, 'rooms', {
          maxWidth: 1100,
          maxDataUrlLength: 135_000,
        });
        uploadedUrls.push(res.url);
      }
      const nextImages = [...currentImages, ...uploadedUrls];
      setEditingRoom({
        ...editingRoom,
        image: nextImages[0],
        images: nextImages,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image file.');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleAddPhotoUrl = () => {
    if (!editingRoom) return;
    const url = photoUrlInput.trim();
    if (!url) return;
    const currentImages = editingRoom.images ?? [];
    if (currentImages.length >= 5) {
      setError('Maximum 5 photos per room.');
      return;
    }
    const nextImages = [...currentImages, url];
    setEditingRoom({
      ...editingRoom,
      image: nextImages[0],
      images: nextImages,
    });
    setPhotoUrlInput('');
    setError(null);
  };

  const handleSetCoverPhoto = (idx: number) => {
    if (!editingRoom || !editingRoom.images) return;
    const list = [...editingRoom.images];
    const [picked] = list.splice(idx, 1);
    const reordered = [picked, ...list];
    setEditingRoom({
      ...editingRoom,
      image: reordered[0],
      images: reordered,
    });
  };

  const handleRemovePhoto = (idx: number) => {
    if (!editingRoom || !editingRoom.images) return;
    const nextImages = editingRoom.images.filter((_, i) => i !== idx);
    setEditingRoom({
      ...editingRoom,
      image: nextImages[0] || RESORT_MEDIA.roomStandard,
      images: nextImages,
    });
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    if (!editingRoom.name.trim()) {
      setError('Please enter a room name.');
      return;
    }
    if (editingRoom.pricePerNight < 500) {
      setError('Price per night must be at least ৳500.');
      return;
    }
    if (editingRoom.maxGuests < 1 || editingRoom.maxGuests > 12) {
      setError('Maximum guest capacity must be between 1 and 12.');
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const slug =
        editingRoom.slug ||
        editingRoom.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      await saveRoomAdmin({
        ...editingRoom,
        slug,
        image: editingRoom.images?.[0] || editingRoom.image || RESORT_MEDIA.roomStandard,
        imageAlt: editingRoom.imageAlt || `${editingRoom.name} at RJ Ramada Resort`,
      });
      await onRefresh();
      setNotice(
        isNewRoom
          ? `Added new room "${editingRoom.name}".`
          : `Saved updates to "${editingRoom.name}".`
      );
      setEditingRoom(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save room.');
    } finally {
      setSaving(false);
    }
  };

  const handleBlockDate = async () => {
    if (!availabilityRoom || !blockDateInput) return;
    setAvailabilityBusy(true);
    setError(null);
    try {
      await adminToggleRoomDateBlock(availabilityRoom.id, blockDateInput, 'block');
      await onRefresh();
      setNotice(`Blocked ${availabilityRoom.name} on ${blockDateInput}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to block date.');
    } finally {
      setAvailabilityBusy(false);
    }
  };

  const handleReleaseDate = async (room: RoomConfig, dateStr: string) => {
    setAvailabilityBusy(true);
    setError(null);
    try {
      await adminToggleRoomDateBlock(room.id, dateStr, 'release');
      await onRefresh();
      setNotice(`Released date ${dateStr} for ${room.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to release date.');
    } finally {
      setAvailabilityBusy(false);
    }
  };

  const locksForAvailabilityRoom = availabilityRoom
    ? upcomingLocks.filter((l) => l.roomId === availabilityRoom.id)
    : [];

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0A2240]">
            Room &amp; Suite Inventory ({rooms.length})
          </h2>
          <p className="text-xs text-slate-500">
            Upload photos via Firebase Storage, edit pricing/facilities, or manage blocked dates.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddRoom}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-4 py-2 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Room</span>
        </button>
      </div>

      {error && !editingRoom && !availabilityRoom && (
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

      {/* Room Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => {
          const disabled = room.isActive === false;
          const photoCount = room.images?.length || 1;
          const upcomingCount = upcomingLocks.filter((l) => l.roomId === room.id).length;
          const busy = busyId === room.id;

          return (
            <article
              key={room.id}
              className={`flex flex-col overflow-hidden rounded-xl border bg-white ${
                disabled ? 'border-slate-200 opacity-75' : 'border-slate-200'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                <ResortImage
                  src={room.image}
                  alt={room.imageAlt}
                  fallbackTitle={room.name}
                  className={`h-full w-full object-cover ${disabled ? 'grayscale-[45%]' : ''}`}
                />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
                  <span className="rounded bg-[#06162B]/75 px-2 py-0.5 font-semibold backdrop-blur-xs">
                    {room.category}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-[#06162B]/75 px-2 py-0.5 font-medium backdrop-blur-xs tabular-nums">
                    <ImageIcon className="h-3 w-3" />
                    {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#0A2240]">
                      {room.name}
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Max {room.maxGuests} guests · {room.bedType} · {room.sizeSqFt} sq ft
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      disabled
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {disabled ? 'Disabled' : 'Active'}
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">
                  {room.facilities.join(' · ')}
                </p>

                <div className="mt-auto flex items-baseline justify-between border-t border-slate-100 pt-3">
                  <div>
                    <span className="text-xl font-bold text-[#0A2240] tabular-nums">
                      {formatBDT(room.pricePerNight)}
                    </span>
                    <span className="ml-1 text-xs text-slate-500">/ night</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {upcomingCount} locked {upcomingCount === 1 ? 'night' : 'nights'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditRoom(room)}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg bg-[#0A2240] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvailabilityRoom(room);
                      setBlockDateInput(getTodayDateString());
                      setError(null);
                    }}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-[#9A6A04]" />
                    <span>Dates</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleActive(room)}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] disabled:opacity-50 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{disabled ? 'Enable' : 'Disable'}</span>
                  </button>
                  {confirmDeleteId === room.id ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteRoom(room)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirm</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(room.id)}
                      aria-label={`Delete ${room.name}`}
                      className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-700 hover:bg-red-100 cursor-pointer"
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

      {/* Room Availability Manager Modal */}
      {availabilityRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-availability-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06162B]/65 sm:items-center sm:p-4"
          onClick={() => setAvailabilityRoom(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-xs font-semibold text-[#9A6A04]">Room Availability Manager</p>
                <h3
                  id="room-availability-title"
                  className="font-display text-xl font-semibold text-[#0A2240]"
                >
                  {availabilityRoom.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAvailabilityRoom(null)}
                aria-label="Close availability manager"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Manual Block Date Input */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-3">
                <p className="text-xs font-bold text-[#0A2240]">
                  Block Date for Walk-in or Maintenance
                </p>
                <div className="flex gap-2">
                  <input
                    type="date"
                    min={getTodayDateString()}
                    value={blockDateInput}
                    onChange={(e) => setBlockDateInput(e.target.value)}
                    className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={availabilityBusy || !blockDateInput}
                    onClick={() => void handleBlockDate()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white hover:bg-[#11325B] disabled:opacity-50 cursor-pointer"
                  >
                    {availabilityBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#F5B922]" />
                    )}
                    <span>Block Date</span>
                  </button>
                </div>
              </div>

              {/* Upcoming Locked Nights List */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#0A2240]">
                  Upcoming Reserved &amp; Blocked Nights ({locksForAvailabilityRoom.length})
                </p>
                {locksForAvailabilityRoom.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                    All upcoming dates are currently open for {availabilityRoom.name}.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    {locksForAvailabilityRoom.map((lock) => (
                      <div
                        key={lock.lockId}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#0A2240] tabular-nums">{lock.date}</p>
                          <p className="text-slate-500 tabular-nums">
                            {lock.bookingId === 'ADMIN-BLOCK'
                              ? 'Manual Admin Block'
                              : `Booking ${lock.bookingId} (${lock.status})`}
                          </p>
                        </div>
                        {lock.bookingId === 'ADMIN-BLOCK' ? (
                          <button
                            type="button"
                            disabled={availabilityBusy}
                            onClick={() => void handleReleaseDate(availabilityRoom, lock.date)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          >
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Release</span>
                          </button>
                        ) : (
                          <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                            Guest Stay
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Room Modal */}
      {editingRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-editor-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06162B]/65 sm:items-center sm:p-4"
          onClick={() => setEditingRoom(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3
                id="room-editor-title"
                className="font-display text-xl font-semibold text-[#0A2240]"
              >
                {isNewRoom ? 'Add New Room' : `Edit ${editingRoom.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                aria-label="Close room editor"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveRoom(e)}
              className="overflow-y-auto p-5 space-y-5"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Basic Details */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Room Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={editingRoom.name}
                    onChange={(e) => setEditingRoom({ ...editingRoom, name: e.target.value })}
                    placeholder="e.g., Executive Sea View Suite"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Category *
                  </label>
                  <select
                    value={editingRoom.category}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        category: e.target.value as RoomCategory,
                      })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                  >
                    {ROOM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Price Per Night (BDT ৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    max={500000}
                    value={editingRoom.pricePerNight}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        pricePerNight: Number(e.target.value),
                      })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Maximum Guests *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={12}
                    value={editingRoom.maxGuests}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        maxGuests: Number(e.target.value),
                      })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Bed Type
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={editingRoom.bedType}
                    onChange={(e) => setEditingRoom({ ...editingRoom, bedType: e.target.value })}
                    placeholder="e.g., 1 King Bed"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                      Size (sq ft)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={5000}
                      value={editingRoom.sizeSqFt}
                      onChange={(e) =>
                        setEditingRoom({ ...editingRoom, sizeSqFt: Number(e.target.value) })
                      }
                      className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                      View Type
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={editingRoom.viewType}
                      onChange={(e) =>
                        setEditingRoom({ ...editingRoom, viewType: e.target.value })
                      }
                      placeholder="Sea View"
                      className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                  Short Tagline
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={editingRoom.tagline}
                  onChange={(e) => setEditingRoom({ ...editingRoom, tagline: e.target.value })}
                  placeholder="Sunlit suite with private terrace overlooking Cox's Bazar"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                  Full Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={editingRoom.description}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#FAFBFD] p-3 text-sm text-[#0A2240]"
                />
              </div>

              {/* Multi-Photo Manager (Firebase Storage) */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0A2240]">
                      Room Photos ({editingRoom.images?.length ?? 0}/5)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Upload multiple photos to Firebase Storage or paste an image URL.
                    </p>
                  </div>
                  <label className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer">
                    {uploadingPhotos ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#F5B922]" />
                    )}
                    <span>Upload Photos</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingPhotos}
                      onChange={(e) => void handlePhotoFilesUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="Or paste image URL (https://… or /src/assets/images/…)"
                    className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#0A2240]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoUrl}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A2240] hover:bg-slate-50 cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>

                {editingRoom.images && editingRoom.images.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {editingRoom.images.map((src, idx) => (
                      <div
                        key={`room-photo-${idx}`}
                        className="relative overflow-hidden rounded-lg border border-slate-200 bg-white"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden">
                          <ResortImage
                            src={src}
                            alt={`Room photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-1 p-1.5">
                          {idx === 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#9A6A04]">
                              <Star className="h-3 w-3 fill-[#F5B922] text-[#F5B922]" />
                              Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetCoverPhoto(idx)}
                              className="text-[10px] font-semibold text-[#0A2240] hover:underline cursor-pointer"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            aria-label="Remove photo"
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Facilities & Highlights */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0A2240]">
                    Facilities ({editingRoom.facilities.length}/15)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={facilityInput}
                      onChange={(e) => setFacilityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (facilityInput.trim() && editingRoom.facilities.length < 15) {
                            setEditingRoom({
                              ...editingRoom,
                              facilities: [...editingRoom.facilities, facilityInput.trim()],
                            });
                            setFacilityInput('');
                          }
                        }
                      }}
                      placeholder="Add facility (e.g., Mini Fridge)"
                      className="h-10 flex-1 rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-xs text-[#0A2240]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (facilityInput.trim() && editingRoom.facilities.length < 15) {
                          setEditingRoom({
                            ...editingRoom,
                            facilities: [...editingRoom.facilities, facilityInput.trim()],
                          });
                          setFacilityInput('');
                        }
                      }}
                      className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A2240] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {editingRoom.facilities.map((fac, idx) => (
                      <span
                        key={`${fac}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-[#FAFBFD] px-2 py-1 text-xs text-[#0A2240]"
                      >
                        <span>{fac}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingRoom({
                              ...editingRoom,
                              facilities: editingRoom.facilities.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0A2240]">
                    Stay Highlights ({editingRoom.highlights.length}/8)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={highlightInput}
                      onChange={(e) => setHighlightInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (highlightInput.trim() && editingRoom.highlights.length < 8) {
                            setEditingRoom({
                              ...editingRoom,
                              highlights: [...editingRoom.highlights, highlightInput.trim()],
                            });
                            setHighlightInput('');
                          }
                        }
                      }}
                      placeholder="Add highlight"
                      className="h-10 flex-1 rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-xs text-[#0A2240]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (highlightInput.trim() && editingRoom.highlights.length < 8) {
                          setEditingRoom({
                            ...editingRoom,
                            highlights: [...editingRoom.highlights, highlightInput.trim()],
                          });
                          setHighlightInput('');
                        }
                      }}
                      className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A2240] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {editingRoom.highlights.map((hl, idx) => (
                      <span
                        key={`${hl}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-[#FAFBFD] px-2 py-1 text-xs text-[#0A2240]"
                      >
                        <span>{hl}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingRoom({
                              ...editingRoom,
                              highlights: editingRoom.highlights.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-[#0A2240] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingRoom.isActive !== false}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, isActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0A2240]"
                />
                <span>Room is Active &amp; Bookable on Storefront</span>
              </label>

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhotos}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-6 py-2 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isNewRoom ? 'Create Room' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
