import { useState, useEffect, type FC, type FormEvent } from 'react'
import { HeartPulse, Activity, Droplets, Pencil, Check, X, Loader2 } from 'lucide-react'
import { usePatientStore } from '@/store/patientStore'
import { toast } from '@/store/toastStore'

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export const PatientVitalsWidget: FC = () => {
  const { medicalHistory, profile, updateMedicalHistory, isSavingHistory } = usePatientStore()

  const vitals = medicalHistory.vitals || profile?.vitals || null
  const bloodGroup = profile?.bloodGroup || medicalHistory.bloodGroup || null
  const heartRate = vitals?.heartRate ?? null
  const bpSys = vitals?.bloodPressureSystolic ?? null
  const bpDia = vitals?.bloodPressureDiastolic ?? null
  const hasBP = bpSys !== null && bpDia !== null

  const [isEditing, setIsEditing] = useState(false)
  const [hrInput, setHrInput] = useState('')
  const [sysInput, setSysInput] = useState('')
  const [diaInput, setDiaInput] = useState('')
  const [bgInput, setBgInput] = useState('')

  useEffect(() => {
    if (isEditing) {
      setHrInput(heartRate !== null ? String(heartRate) : '')
      setSysInput(bpSys !== null ? String(bpSys) : '')
      setDiaInput(bpDia !== null ? String(bpDia) : '')
      setBgInput(bloodGroup || '')
    }
  }, [isEditing, heartRate, bpSys, bpDia, bloodGroup])

  const getBpAssessment = () => {
    if (!hasBP) return { label: 'Not set', color: 'text-slate-400' }
    if (bpSys! >= 140 || bpDia! >= 90) return { label: 'High', color: 'text-rose-600' }
    if (bpSys! >= 120 || bpDia! >= 80) return { label: 'Elevated', color: 'text-amber-600' }
    if (bpSys! < 90 || bpDia! < 60) return { label: 'Low', color: 'text-amber-600' }
    return { label: 'Optimal', color: 'text-emerald-600' }
  }

  const getOverallBadge = () => {
    if (heartRate === null && !hasBP) {
      return {
        label: 'Not Recorded',
        classes: 'text-slate-600 bg-slate-100 border-slate-200',
      }
    }
    const isAbnormal =
      (heartRate !== null && (heartRate < 50 || heartRate > 110)) ||
      (hasBP && (bpSys! >= 140 || bpDia! >= 90 || bpSys! < 90))
    if (isAbnormal) {
      return {
        label: 'Attention',
        classes: 'text-rose-700 bg-rose-50 border-rose-200',
      }
    }
    if (hasBP && (bpSys! >= 125 || bpDia! >= 82)) {
      return {
        label: 'Monitor',
        classes: 'text-amber-700 bg-amber-50 border-amber-200',
      }
    }
    return {
      label: 'Normal',
      classes: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    }
  }

  const bpAssessment = getBpAssessment()
  const overallBadge = getOverallBadge()

  const handleSaveVitals = async (e: FormEvent) => {
    e.preventDefault()

    const parsedHr = hrInput.trim() ? Number(hrInput.trim()) : null
    const parsedSys = sysInput.trim() ? Number(sysInput.trim()) : null
    const parsedDia = diaInput.trim() ? Number(diaInput.trim()) : null

    if (parsedHr !== null && (isNaN(parsedHr) || parsedHr < 30 || parsedHr > 250)) {
      toast.error('Heart rate must be between 30 and 250 bpm.', 'Invalid Heart Rate')
      return
    }
    if ((parsedSys !== null && parsedDia === null) || (parsedSys === null && parsedDia !== null)) {
      toast.error('Please enter both systolic and diastolic BP values.', 'Incomplete Blood Pressure')
      return
    }
    if (
      parsedSys !== null &&
      parsedDia !== null &&
      (isNaN(parsedSys) || isNaN(parsedDia) || parsedSys < 50 || parsedSys > 260 || parsedDia < 30 || parsedDia > 160 || parsedSys <= parsedDia)
    ) {
      toast.error('Enter valid BP values (e.g., 120 / 80).', 'Invalid Blood Pressure')
      return
    }

    const ok = await updateMedicalHistory({
      ...(bgInput ? { bloodGroup: bgInput } : {}),
      vitals: {
        ...(vitals || {}),
        heartRate: parsedHr,
        bloodPressureSystolic: parsedSys,
        bloodPressureDiastolic: parsedDia,
      },
    })

    if (ok) {
      toast.success('Your health vitals have been saved to your profile.', 'Vitals Updated')
      setIsEditing(false)
    } else {
      toast.error('Unable to save vitals. Please check your inputs and retry.', 'Save Failed')
    }
  }

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <HeartPulse className="size-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">Your Health Vitals</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${overallBadge.classes}`}>
            {overallBadge.label}
          </span>
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
            title={isEditing ? 'Cancel editing vitals' : 'Update vitals'}
          >
            {isEditing ? <X className="size-3.5" /> : <Pencil className="size-3.5" />}
          </button>
        </div>
      </div>

      {isEditing ? (
        <form onSubmit={handleSaveVitals} className="space-y-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Heart Rate (bpm)</label>
              <input
                type="number"
                min={30}
                max={250}
                placeholder="e.g. 72"
                value={hrInput}
                onChange={(e) => setHrInput(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Blood Group</label>
              <select
                value={bgInput}
                onChange={(e) => setBgInput(e.target.value)}
                className="w-full px-2 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="">Select</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Blood Pressure (Systolic / Diastolic mmHg)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={50}
                max={260}
                placeholder="Systolic (120)"
                value={sysInput}
                onChange={(e) => setSysInput(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              <input
                type="number"
                min={30}
                max={160}
                placeholder="Diastolic (80)"
                value={diaInput}
                onChange={(e) => setDiaInput(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingHistory}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
            >
              {isSavingHistory ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
              <span>Save Vitals</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-0.5">
            <p className="text-[10px] text-slate-400 font-medium">Heart Rate</p>
            <div className="flex items-baseline justify-center gap-0.5">
              <span className="text-sm sm:text-base font-extrabold text-slate-900">
                {heartRate !== null ? heartRate : '--'}
              </span>
              {heartRate !== null && <span className="text-[9px] text-slate-400">bpm</span>}
            </div>
            <Activity className={`size-3 mx-auto ${heartRate !== null ? 'text-rose-500 animate-pulse' : 'text-slate-300'}`} />
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-0.5">
            <p className="text-[10px] text-slate-400 font-medium">Blood Pressure</p>
            <div className="flex items-baseline justify-center gap-0.5">
              <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                {hasBP ? `${bpSys}/${bpDia}` : '--'}
              </span>
            </div>
            <span className={`text-[9px] font-bold ${bpAssessment.color}`}>{bpAssessment.label}</span>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-0.5">
            <p className="text-[10px] text-slate-400 font-medium">Blood Group</p>
            <div className="flex items-baseline justify-center gap-0.5">
              <span className="text-sm sm:text-base font-extrabold text-rose-600">
                {bloodGroup || '--'}
              </span>
            </div>
            <Droplets className={`size-3 mx-auto ${bloodGroup ? 'text-rose-500' : 'text-slate-300'}`} />
          </div>
        </div>
      )}

      {vitals?.updatedAt && !isEditing && (
        <p className="text-[10px] text-slate-400 text-right">
          Last recorded:{' '}
          {new Date(vitals.updatedAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </p>
      )}

      {/* Emergency SOS Banner */}
      <div className="p-3 rounded-2xl bg-gradient-to-r from-rose-50 to-amber-50/70 border border-rose-200/60 flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-rose-900">24/7 Ambulance SOS</p>
          <p className="text-[10px] text-rose-700">Call 108 or Aarogya Rapid Emergency</p>
        </div>
        <a
          href="tel:108"
          className="size-8 rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 shadow-sm transition-transform active:scale-95"
          title="Call Emergency Ambulance"
        >
          <HeartPulse className="size-4" />
        </a>
      </div>
    </div>
  )
}
