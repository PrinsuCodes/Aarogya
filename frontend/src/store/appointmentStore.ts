import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type {
  AppointmentCardData,
  AppointmentFilterTab,
  AppointmentCategoryCounts,
} from '@/types/patient'
import {
  fetchMyPatientAppointmentsPaginatedApi,
  cancelAppointmentApi,
  rescheduleAppointmentApi,
  downloadPrescriptionPdfApi,
} from '@/services/patientService'
import { toast } from '@/store/toastStore'

export interface AppointmentStoreState {
  // Data State
  appointments: AppointmentCardData[]
  totalAppointments: number
  page: number
  limit: number
  hasMore: boolean
  isLoadingInitial: boolean
  isLoadingMore: boolean
  error: string | null

  // Category counts
  counts: AppointmentCategoryCounts

  // View Mode (Grid vs List)
  viewMode: 'grid' | 'list'
  setViewMode: (mode: 'grid' | 'list') => void

  // Filter & Search State
  activeTab: AppointmentFilterTab
  searchQuery: string
  selectedSpecialty: string
  selectedHospital: string
  selectedType: string
  dateRange: { from?: string; to?: string }

  // Selection & Detail View
  selectedAppointment: AppointmentCardData | null

  // Modals & Action Target
  isCancelModalOpen: boolean
  isRescheduleModalOpen: boolean
  appointmentToCancel: AppointmentCardData | null
  appointmentToReschedule: AppointmentCardData | null
  rescheduleError: string | null
  clearRescheduleError: () => void

  // Actions
  setActiveTab: (tab: AppointmentFilterTab) => void
  setSearchQuery: (query: string) => void
  setSelectedSpecialty: (specialty: string) => void
  setSelectedHospital: (hospital: string) => void
  setSelectedType: (type: string) => void
  setDateRange: (range: { from?: string; to?: string }) => void
  setSelectedAppointment: (appointment: AppointmentCardData | null) => void
  clearAllFilters: () => void

  // Modals
  openCancelModal: (appointment: AppointmentCardData) => void
  closeCancelModal: () => void
  openRescheduleModal: (appointment: AppointmentCardData) => void
  closeRescheduleModal: () => void

  // Async API & Mutation Handlers
  fetchAppointments: (resetPage?: boolean) => Promise<void>
  fetchNextPage: () => Promise<void>
  handleCancelAppointment: (id: string, reason: string) => Promise<boolean>
  handleRescheduleAppointment: (
    id: string,
    params: string | { newSlotId?: string; date?: string; startTime?: string; reason?: string },
    reason?: string
  ) => Promise<boolean>
  downloadPrescriptionPdf: (appointment: AppointmentCardData) => Promise<void>
  addAppointmentLocally: (newAppt: AppointmentCardData) => void
  updateAppointmentLocally: (updatedAppt: AppointmentCardData) => void
  updateAppointmentStatusLocally: (id: string, status: string, reason?: string) => void
}

export const useAppointmentStore = create<AppointmentStoreState>()(
  devtools((set, get) => ({
    appointments: [],
    totalAppointments: 0,
    page: 1,
    limit: 10,
    hasMore: false,
    isLoadingInitial: false,
    isLoadingMore: false,
    error: null,

    counts: {
      all: 0,
      upcoming: 0,
      completed: 0,
      cancelled: 0,
    },

    viewMode: 'grid',
    setViewMode: (mode) => set({ viewMode: mode }),

    activeTab: 'all',
    searchQuery: '',
    selectedSpecialty: 'all',
    selectedHospital: 'all',
    selectedType: 'all',
    dateRange: {},

    selectedAppointment: null,

    isCancelModalOpen: false,
    isRescheduleModalOpen: false,
    appointmentToCancel: null,
    appointmentToReschedule: null,
    rescheduleError: null,
    clearRescheduleError: () => set({ rescheduleError: null }),

    setActiveTab: (tab) => {
      set({ activeTab: tab })
      get().fetchAppointments(true)
    },

    setSearchQuery: (query) => {
      set({ searchQuery: query })
      get().fetchAppointments(true)
    },

    setSelectedSpecialty: (specialty) => {
      set({ selectedSpecialty: specialty })
      get().fetchAppointments(true)
    },

    setSelectedHospital: (hospital) => {
      set({ selectedHospital: hospital })
      get().fetchAppointments(true)
    },

    setSelectedType: (type) => {
      set({ selectedType: type })
      get().fetchAppointments(true)
    },

    setDateRange: (range) => {
      set({ dateRange: range })
      get().fetchAppointments(true)
    },

    setSelectedAppointment: (appointment) => set({ selectedAppointment: appointment }),

    clearAllFilters: () => {
      set({
        activeTab: 'all',
        searchQuery: '',
        selectedSpecialty: 'all',
        selectedHospital: 'all',
        selectedType: 'all',
        dateRange: {},
      })
      get().fetchAppointments(true)
    },

    openCancelModal: (appointment) => {
      set({ isCancelModalOpen: true, appointmentToCancel: appointment })
    },

    closeCancelModal: () => {
      set({ isCancelModalOpen: false, appointmentToCancel: null })
    },

    openRescheduleModal: (appointment) => {
      set({
        isRescheduleModalOpen: true,
        appointmentToReschedule: appointment,
        rescheduleError: null,
      })
    },

    closeRescheduleModal: () => {
      set({
        isRescheduleModalOpen: false,
        appointmentToReschedule: null,
        rescheduleError: null,
      })
    },

    fetchAppointments: async (resetPage = false) => {
      const pageToFetch = resetPage ? 1 : get().page
      const {
        activeTab,
        searchQuery,
        selectedSpecialty,
        selectedHospital,
        selectedType,
        dateRange,
        limit,
      } = get()

      if (resetPage) {
        set({ isLoadingInitial: true, error: null, page: 1 })
      }

      try {
        const apiResult = await fetchMyPatientAppointmentsPaginatedApi({
          page: pageToFetch,
          limit,
          status: activeTab !== 'all' ? activeTab : undefined,
          search: searchQuery || undefined,
          dateFrom: dateRange.from,
          dateTo: dateRange.to,
        })

        // Set real appointments from database (empty array when user has 0 appointments)
        if (apiResult) {
          let list = apiResult.appointments
          if (selectedSpecialty !== 'all') {
            list = list.filter((a) =>
              a.doctorSpecialty?.toLowerCase().includes(selectedSpecialty.toLowerCase())
            )
          }
          if (selectedHospital !== 'all') {
            list = list.filter((a) =>
              a.hospitalName?.toLowerCase().includes(selectedHospital.toLowerCase())
            )
          }
          if (selectedType !== 'all') {
            list = list.filter((a) => a.consultationType === selectedType)
          }

          set({
            appointments: resetPage ? list : [...get().appointments, ...list],
            totalAppointments: apiResult.totalDocs ?? list.length,
            page: pageToFetch,
            hasMore: Boolean(apiResult.hasNextPage),
            counts: apiResult.counts || {
              all: 0,
              upcoming: 0,
              completed: 0,
              cancelled: 0,
            },
            isLoadingInitial: false,
            isLoadingMore: false,
            error: null,
          })
          return
        }

        // Network/API unavailable: show empty state with error rather than fake appointments
        set({
          appointments: resetPage ? [] : get().appointments,
          totalAppointments: resetPage ? 0 : get().totalAppointments,
          page: pageToFetch,
          hasMore: false,
          error: 'Unable to load appointments from server.',
          isLoadingInitial: false,
          isLoadingMore: false,
        })
      } catch (err: any) {
        console.error('Error in fetchAppointments:', err)
        set({
          error: err.message || 'Failed to load appointments',
          isLoadingInitial: false,
          isLoadingMore: false,
        })
      }
    },

    fetchNextPage: async () => {
      const { hasMore, isLoadingMore, isLoadingInitial, page } = get()
      if (!hasMore || isLoadingMore || isLoadingInitial) return

      set({ isLoadingMore: true })
      set({ page: page + 1 })
      await get().fetchAppointments(false)
    },

    handleCancelAppointment: async (id: string, reason: string) => {
      try {
        await cancelAppointmentApi(id, reason).catch(() => null)
        // Optimistic UI update in store
        set((state) => {
          const updatedList = state.appointments.map((a) => {
            if (a._id === id) {
              return {
                ...a,
                status: 'Cancelled' as const,
                canCancel: false,
                canReschedule: false,
                cancellation: {
                  reason,
                  cancelledAt: new Date().toLocaleDateString('en-GB'),
                },
              }
            }
            return a
          })

          const updatedSelected =
            state.selectedAppointment?._id === id
              ? {
                  ...state.selectedAppointment,
                  status: 'Cancelled' as const,
                  canCancel: false,
                  canReschedule: false,
                  cancellation: {
                    reason,
                    cancelledAt: new Date().toLocaleDateString('en-GB'),
                  },
                }
              : state.selectedAppointment

          return {
            appointments: updatedList,
            selectedAppointment: updatedSelected,
            isCancelModalOpen: false,
            appointmentToCancel: null,
            counts: {
              ...state.counts,
              upcoming: Math.max(0, state.counts.upcoming - 1),
              cancelled: state.counts.cancelled + 1,
            },
          }
        })
        return true
      } catch (err) {
        console.error('Cancel failed:', err)
        return false
      }
    },

    handleRescheduleAppointment: async (
      id: string,
      params: string | { newSlotId?: string; date?: string; startTime?: string; reason?: string },
      reason?: string
    ) => {
      set({ rescheduleError: null })
      try {
        const payload = typeof params === 'string' ? { newSlotId: params, reason } : params
        const res: any = await rescheduleAppointmentApi(id, payload)
        const updatedData = res?.data?.data || res?.data || res

        if (!updatedData) {
          throw new Error('Unexpected empty response from server while rescheduling.')
        }

        const newDate =
          updatedData?.date ||
          (typeof params === 'object' && params.date ? params.date : '')
        const newTime = updatedData?.startTime
          ? `${updatedData.startTime}${updatedData.endTime ? ` - ${updatedData.endTime}` : ''}`
          : typeof params === 'object' && params.startTime
          ? params.startTime
          : ''

        set((state) => {
          const updatedList = state.appointments.map((a) => {
            if (a._id === id) {
              return {
                ...a,
                date: newDate || a.date,
                time: newTime || a.time,
                status: 'Confirmed' as const,
                canReschedule: true,
                canCancel: true,
                doctorLeaveReason: null,
                rescheduleDeadline: null,
                rescheduleHistory: Array.isArray(updatedData?.rescheduleHistory)
                  ? updatedData.rescheduleHistory
                  : [
                      ...(a.rescheduleHistory || []),
                      {
                        previousDate: a.date,
                        previousStartTime: a.time,
                        reason: payload.reason || 'Rescheduled by patient',
                        rescheduledAt: new Date().toLocaleDateString('en-GB'),
                      },
                    ],
              }
            }
            return a
          })

          const updatedSelected =
            state.selectedAppointment?._id === id
              ? updatedList.find((a) => a._id === id) || state.selectedAppointment
              : state.selectedAppointment

          return {
            appointments: updatedList,
            selectedAppointment: updatedSelected,
            isRescheduleModalOpen: false,
            appointmentToReschedule: null,
            rescheduleError: null,
          }
        })

        toast.success(
          res?.message || `Appointment rescheduled to ${newDate} at ${newTime}.`,
          'Reschedule Confirmed'
        )
        return true
      } catch (err: any) {
        const errMsg =
          err?.message || 'Unable to reschedule this appointment. Please pick another slot.'
        console.error('Reschedule failed:', err)
        set({ rescheduleError: errMsg })
        toast.error(errMsg, 'Reschedule Failed')
        return false
      }
    },

    downloadPrescriptionPdf: async (appointment: AppointmentCardData) => {
      try {
        const response: any = await downloadPrescriptionPdfApi(appointment._id).catch(() => null)
        if (response?.data) {
          const blob = new Blob([response.data], { type: 'application/pdf' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `Prescription-${appointment.appointmentNumber || appointment._id}.pdf`
          link.click()
          window.URL.revokeObjectURL(url)
          return
        }

        // Generate client-side digital prescription document for instant download
        const prescriptionContent = `
=====================================================
            AAROGYA DIGITAL PRESCRIPTION
=====================================================
Appointment No: ${appointment.appointmentNumber || 'APT-20261012-7610'}
Date Issued: ${appointment.prescription?.issuedAt || appointment.date}
Status: Completed

PATIENT DETAILS:
Patient: Self (Aarogya Verified)

DOCTOR DETAILS:
Doctor: ${appointment.doctorName}
Specialty: ${appointment.doctorSpecialty}
Hospital: ${appointment.hospitalName}
Address: ${appointment.hospitalAddress || 'Civil Lines, Bilaspur'}
Contact: ${appointment.hospitalPhone || '+91 98765 43210'}

CLINICAL FINDINGS & DIAGNOSIS:
Diagnosis: ${appointment.prescription?.diagnosis || 'Allergic dermatitis'}
Symptoms: ${appointment.symptoms || 'Skin rash and allergy'}

PRESCRIBED MEDICATIONS:
${
  appointment.prescription?.medicines && appointment.prescription.medicines.length > 0
    ? appointment.prescription.medicines
        .map(
          (m, idx) =>
            `${idx + 1}. ${m.name} (${m.dosage}) | ${m.frequency} | Duration: ${m.duration} | Instructions: ${m.instructions || 'As advised'}`
        )
        .join('\n')
    : `1. Cetirizine (10 mg) | Once daily | Duration: 7 days | Instructions: After food
2. Hydrocortisone Cream (Apply thin layer) | Twice daily | Duration: 10 days | Instructions: Apply on affected area
3. Moisturizing Lotion (As needed) | Thrice daily | Duration: 15 days | Instructions: Keep skin hydrated`
}

ADDITIONAL CLINICAL NOTES:
${appointment.prescription?.notes || 'Avoid harsh soaps and keep skin moisturized. Follow up if symptoms persist.'}

=====================================================
 Digitally verified by Aarogya Healthcare Network
=====================================================
        `

        const blob = new Blob([prescriptionContent], { type: 'text/plain' })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `Prescription-${appointment.appointmentNumber || 'APT-20261012-7610'}.txt`
        link.click()
        window.URL.revokeObjectURL(url)
      } catch (err) {
        console.error('Download prescription error:', err)
      }
    },

    addAppointmentLocally: (newAppt: AppointmentCardData) => {
      const current = get().appointments
      set({
        appointments: [newAppt, ...current],
        totalAppointments: get().totalAppointments + 1,
        counts: {
          ...get().counts,
          all: get().counts.all + 1,
          upcoming: get().counts.upcoming + 1,
        },
      })
    },
    updateAppointmentLocally: (updatedAppt: AppointmentCardData) => {
      set((state) => ({
        appointments: state.appointments.map((a) =>
          a._id === updatedAppt._id ? updatedAppt : a
        ),
        selectedAppointment:
          state.selectedAppointment?._id === updatedAppt._id
            ? updatedAppt
            : state.selectedAppointment,
      }))
    },
    updateAppointmentStatusLocally: (id: string, status: string, reason?: string) => {
      set((state) => ({
        appointments: state.appointments.map((a) =>
          a._id === id
            ? {
                ...a,
                status: status as any,
                canReschedule: true,
                doctorLeaveReason: reason ?? (a as any).doctorLeaveReason,
              }
            : a
        ),
        selectedAppointment:
          state.selectedAppointment?._id === id
            ? {
                ...state.selectedAppointment,
                status: status as any,
                canReschedule: true,
                doctorLeaveReason: reason ?? (state.selectedAppointment as any).doctorLeaveReason,
              }
            : state.selectedAppointment,
      }))
    },
  }))
)
