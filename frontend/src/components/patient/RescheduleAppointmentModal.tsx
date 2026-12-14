import { useState, useMemo, useEffect, type FC } from 'react'
import {
  X,
  Calendar,
  Clock,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Sun,
  Sunset,
  Loader2,
  CalendarOff,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { fetchDoctorAvailableSlotsApi } from '@/services/patientService'
import { useAppointmentStore } from '@/store/appointmentStore'
import type { AppointmentCardData } from '@/types/patient'

interface RescheduleAppointmentModalProps {
  isOpen: boolean
  onClose: () => void
  appointment: AppointmentCardData | null
  onConfirmReschedule: (
    id: string,
    params: string | { newSlotId?: string; date?: string; startTime?: string; reason?: string },
    reason?: string
  ) => Promise<boolean>
}

interface RealSlotItem {
  date: string
  startTime: string
  endTime: string
  isAvailable: boolean
  status?: 'AVAILABLE' | 'BOOKED' | 'LOCKED' | 'UNAVAILABLE'
}

const formatTime12 = (time24?: string | null) => {
  if (!time24) return ''
  const [h, m] = time24.split(':').map(Number)
  if (isNaN(h) || isNaN(m)) return time24
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hr12 = h % 12 || 12
  return `${String(hr12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`
}

export const RescheduleAppointmentModal: FC<RescheduleAppointmentModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onConfirmReschedule,
}) => {
  const { rescheduleError, clearRescheduleError } = useAppointmentStore()

  // Keep the 7-day selector window starting from tomorrow
  const upcomingDays = useMemo(() => {
    const list = []
    const today = new Date()
    for (let i = 1; i <= 7; i++) {
      const d = new Date(today)
      d.setDate(today.getDate() + i)
      const label = d.toLocaleDateString('en-US', { weekday: 'short' })
      const dateNumMonth = d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' })
      const full = d.toLocaleDateString('en-US', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`
      list.push({ label, date: dateNumMonth, full, isoDate })
    }
    return list
  }, [isOpen])

  const isLeaveReschedule = Boolean(
    appointment &&
      (appointment.status === 'Reschedule Required' ||
        (appointment.status as string) === 'RESCHEDULE_REQUIRED' ||
        appointment.doctorLeaveReason)
  )

  const [selectedDay, setSelectedDay] = useState(() => upcomingDays[0])
  const [slots, setSlots] = useState<RealSlotItem[]>([])
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)
  const [slotsError, setSlotsError] = useState<string | null>(null)
  const [dayOnLeaveReason, setDayOnLeaveReason] = useState<string | null>(null)
  const [isWorkingDay, setIsWorkingDay] = useState(true)
  const [selectedSlot, setSelectedSlot] = useState<RealSlotItem | null>(null)
  const [rescheduleReason, setRescheduleReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Reset modal state whenever opened for a (possibly different) appointment
  useEffect(() => {
    if (!isOpen || !appointment) return
    setSelectedDay(upcomingDays[0])
    setSelectedSlot(null)
    setSlots([])
    setSlotsError(null)
    setDayOnLeaveReason(null)
    setIsWorkingDay(true)
    setRescheduleReason(
      isLeaveReschedule
        ? 'Rescheduled due to doctor unavailable / leave'
        : 'Schedule conflict with personal work'
    )
    clearRescheduleError()
  }, [isOpen, appointment?._id, isLeaveReschedule, upcomingDays, clearRescheduleError])

  // Fetch ONLY real doctor-defined slots for the selected date from backend
  useEffect(() => {
    if (!isOpen || !appointment?.doctorId || !selectedDay?.isoDate) return

    let isMounted = true

    async function loadRealDoctorSlots() {
      setIsLoadingSlots(true)
      setSlotsError(null)
      setDayOnLeaveReason(null)
      setSelectedSlot(null)

      try {
        const res = await fetchDoctorAvailableSlotsApi(
          appointment!.doctorId as string,
          selectedDay.isoDate
        )

        if (!isMounted) return

        if (!res) {
          setSlots([])
          setIsWorkingDay(false)
          setSlotsError('Unable to load doctor schedule for this date. Please try again.')
          return
        }

        if (res.onLeave) {
          setSlots([])
          setIsWorkingDay(false)
          setDayOnLeaveReason(res.leaveReason || 'Doctor is on scheduled leave on this date.')
          return
        }

        const serverSlots: RealSlotItem[] = Array.isArray(res.slots) ? res.slots : []
        setIsWorkingDay(res.isWorkingDay !== false && serverSlots.length > 0)
        setSlots(serverSlots)

        const firstAvailable = serverSlots.find((s) => s.isAvailable) || null
        setSelectedSlot(firstAvailable)
      } catch (err: any) {
        if (!isMounted) return
        setSlots([])
        setIsWorkingDay(false)
        setSlotsError(err?.message || 'Failed to fetch available slots.')
      } finally {
        if (isMounted) setIsLoadingSlots(false)
      }
    }

    loadRealDoctorSlots()

    return () => {
      isMounted = false
    }
  }, [isOpen, appointment?.doctorId, selectedDay?.isoDate])

  const { morningSlots, afternoonSlots } = useMemo(() => {
    const morning: RealSlotItem[] = []
    const afternoon: RealSlotItem[] = []

    slots.forEach((slot) => {
      const hour = parseInt((slot.startTime || '09:00').split(':')[0], 10)
      if (hour < 15) {
        morning.push(slot)
      } else {
        afternoon.push(slot)
      }
    })

    return { morningSlots: morning, afternoonSlots: afternoon }
  }, [slots])

  if (!isOpen || !appointment) return null

  const availableSlotsCount = slots.filter((s) => s.isAvailable).length

  const handleConfirm = async () => {
    if (!selectedSlot || !selectedSlot.isAvailable) return
    clearRescheduleError()
    setIsSubmitting(true)
    const success = await onConfirmReschedule(appointment._id, {
      date: selectedDay.isoDate,
      startTime: selectedSlot.startTime,
      reason: rescheduleReason,
    })
    setIsSubmitting(false)
    if (success) {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200/80 animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/80 via-white to-blue-50/30">
          <div className="flex items-center gap-2.5 text-blue-700">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
              <RefreshCw className="size-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900">
                Reschedule Appointment
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Live consultation slots defined by {appointment.doctorName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Priority Doctor Leave Notice Banner */}
          {isLeaveReschedule && (
            <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/90 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <AlertTriangle className="size-4 text-amber-600 shrink-0" />
                <span>Zero-Cost Priority Reschedule</span>
              </div>
              <p className="text-[11px] text-amber-700 leading-relaxed">
                {appointment.doctorLeaveReason || 'Doctor is on scheduled hospital leave.'}{' '}
                Your original payment of ₹{appointment.consultationFee || 500} has been protected in full.
                You can select any available slot within 7 days with{' '}
                <strong>zero additional charges</strong>.
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-amber-200/60 text-[11px] font-bold text-amber-900">
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <ShieldCheck className="size-3.5 text-emerald-600" />
                  100% Free Priority Benefit
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px]">
                  Fee: ₹0
                </span>
              </div>
            </div>
          )}

          {/* Inline Error Banner when Backend Rejects Reschedule */}
          {rescheduleError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="size-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-rose-900">Could not reschedule appointment</p>
                <p className="text-[11px] text-rose-700 leading-snug">{rescheduleError}</p>
              </div>
            </div>
          )}

          {/* Current Slot Info Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-center justify-between gap-3">
            <div>
              <p className="font-extrabold text-slate-900 text-xs sm:text-sm">{appointment.doctorName}</p>
              <p className="text-[11px] text-slate-500">{appointment.hospitalName}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] text-slate-400 uppercase font-bold">Currently Scheduled</p>
              <p className="font-bold text-blue-700 text-xs">{appointment.date}</p>
              <p className="text-[11px] text-slate-600 font-medium">{appointment.time}</p>
            </div>
          </div>

          {/* 1. Select New Date (7-Day Priority Window) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="size-3.5 text-blue-600" />
              Select New Date
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
              {upcomingDays.map((d) => {
                const isSelected = selectedDay.isoDate === d.isoDate
                return (
                  <button
                    key={d.isoDate}
                    type="button"
                    onClick={() => {
                      clearRescheduleError()
                      setSelectedDay(d)
                    }}
                    className={`p-2 rounded-2xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50/30'
                    }`}
                  >
                    <p className={`text-[10px] font-bold ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                      {d.label}
                    </p>
                    <p className="text-xs font-black">{d.date.split(' ')[0]}</p>
                    <p className={`text-[9px] font-medium ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                      {d.date.split(' ')[1]}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Real Available Doctor Slots */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="size-3.5 text-blue-600" />
                Doctor&apos;s Available Slots
              </label>
              {!isLoadingSlots && slots.length > 0 && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {availableSlotsCount} open
                </span>
              )}
            </div>

            {isLoadingSlots ? (
              <div className="py-8 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center justify-center gap-2 text-xs text-slate-500 font-medium">
                <Loader2 className="size-5 text-blue-600 animate-spin" />
                <span>Checking doctor&apos;s live schedule for {selectedDay.date}...</span>
              </div>
            ) : slotsError ? (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-1 text-xs text-rose-700">
                <AlertCircle className="size-5 text-rose-500 mx-auto" />
                <p className="font-bold text-rose-900">Schedule Unavailable</p>
                <p className="text-[11px]">{slotsError}</p>
              </div>
            ) : dayOnLeaveReason ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-1.5 text-xs text-amber-800">
                <CalendarOff className="size-5 text-amber-600 mx-auto" />
                <p className="font-bold text-amber-900">Doctor on Leave ({selectedDay.date})</p>
                <p className="text-[11px] leading-snug">{dayOnLeaveReason} Please pick another date.</p>
              </div>
            ) : !isWorkingDay || slots.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1 text-xs text-slate-500">
                <Clock className="size-5 text-slate-400 mx-auto" />
                <p className="font-bold text-slate-700">No Consultation Hours on {selectedDay.label}</p>
                <p className="text-[11px]">
                  This doctor has no scheduled slots on {selectedDay.full}. Please select another day.
                </p>
              </div>
            ) : (
              <>
                {morningSlots.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                      <Sun className="size-3 text-amber-500" />
                      Morning / Early Afternoon
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {morningSlots.map((s) => {
                        const isSelected = selectedSlot?.startTime === s.startTime
                        return (
                          <button
                            key={s.startTime}
                            type="button"
                            disabled={!s.isAvailable}
                            onClick={() => {
                              clearRescheduleError()
                              setSelectedSlot(s)
                            }}
                            className={`py-2 px-2.5 text-center rounded-xl text-xs font-bold border transition-all flex items-center justify-between ${
                              !s.isAvailable
                                ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed opacity-70'
                                : isSelected
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs cursor-pointer'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer'
                            }`}
                            title={s.isAvailable ? 'Available' : 'Already booked or unavailable'}
                          >
                            <span>{formatTime12(s.startTime)}</span>
                            {isSelected && <CheckCircle2 className="size-3.5 shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {afternoonSlots.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                      <Sunset className="size-3 text-orange-500" />
                      Afternoon / Evening Consultation
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {afternoonSlots.map((s) => {
                        const isSelected = selectedSlot?.startTime === s.startTime
                        return (
                          <button
                            key={s.startTime}
                            type="button"
                            disabled={!s.isAvailable}
                            onClick={() => {
                              clearRescheduleError()
                              setSelectedSlot(s)
                            }}
                            className={`py-2 px-2.5 text-center rounded-xl text-xs font-bold border transition-all flex items-center justify-between ${
                              !s.isAvailable
                                ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed opacity-70'
                                : isSelected
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs cursor-pointer'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer'
                            }`}
                            title={s.isAvailable ? 'Available' : 'Already booked or unavailable'}
                          >
                            <span>{formatTime12(s.startTime)}</span>
                            {isSelected && <CheckCircle2 className="size-3.5 shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {availableSlotsCount === 0 && (
                  <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-center">
                    All slots on {selectedDay.date} are currently booked. Please pick another day.
                  </p>
                )}
              </>
            )}
          </div>

          {/* 3. Reason for change */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Reason / Remarks for Reschedule
            </label>
            <input
              type="text"
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              placeholder="e.g. Rescheduled due to doctor leave..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="text-left text-xs">
            <span className="text-slate-400 font-medium block text-[10px]">New Appointment:</span>
            <span className="font-extrabold text-slate-800 text-xs">
              {selectedSlot
                ? `${selectedDay.label}, ${selectedDay.date} • ${formatTime12(selectedSlot.startTime)}`
                : 'Select an available slot'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs font-bold text-slate-700 rounded-xl h-9.5 px-3.5 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={isSubmitting || isLoadingSlots || !selectedSlot || !selectedSlot.isAvailable}
              className="text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl h-9.5 px-4.5 cursor-pointer shadow-md shadow-blue-500/20 inline-flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Rescheduling...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="size-3.5" />
                  <span>Confirm Reschedule</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
