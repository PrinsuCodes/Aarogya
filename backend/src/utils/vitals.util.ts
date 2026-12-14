import { ApiError } from "./apiError.js";

export interface NormalizedVitalsInput {
  heartRate?: number | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  temperature?: number | null;
  weight?: number | null;
  oxygenSaturation?: number | null;
  updatedAt?: Date;
}

const parseOptionalNumber = (
  val: unknown,
  fieldLabel: string,
  min: number,
  max: number
): number | null | undefined => {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new ApiError(400, `${fieldLabel} must be a number between ${min} and ${max}.`);
  }
  return Math.round(num * 10) / 10;
};

/**
 * Validates and normalizes incoming patient vitals fields for persistence.
 */
export const normalizePatientVitals = (
  rawVitals: any,
  existingVitals?: any
): NormalizedVitalsInput | undefined => {
  if (!rawVitals || typeof rawVitals !== "object") return undefined;

  const result: NormalizedVitalsInput = {
    heartRate: existingVitals?.heartRate ?? null,
    bloodPressureSystolic: existingVitals?.bloodPressureSystolic ?? null,
    bloodPressureDiastolic: existingVitals?.bloodPressureDiastolic ?? null,
    temperature: existingVitals?.temperature ?? null,
    weight: existingVitals?.weight ?? null,
    oxygenSaturation: existingVitals?.oxygenSaturation ?? null,
  };

  const hr = parseOptionalNumber(rawVitals.heartRate, "Heart rate (bpm)", 30, 250);
  if (hr !== undefined) result.heartRate = hr;

  const sys = parseOptionalNumber(
    rawVitals.bloodPressureSystolic,
    "Systolic blood pressure (mmHg)",
    50,
    260
  );
  if (sys !== undefined) result.bloodPressureSystolic = sys;

  const dia = parseOptionalNumber(
    rawVitals.bloodPressureDiastolic,
    "Diastolic blood pressure (mmHg)",
    30,
    160
  );
  if (dia !== undefined) result.bloodPressureDiastolic = dia;

  const temp = parseOptionalNumber(rawVitals.temperature, "Body temperature (°F)", 90, 110);
  if (temp !== undefined) result.temperature = temp;

  const wt = parseOptionalNumber(rawVitals.weight, "Weight (kg)", 1, 400);
  if (wt !== undefined) result.weight = wt;

  const spo2 = parseOptionalNumber(rawVitals.oxygenSaturation, "Oxygen saturation (%)", 50, 100);
  if (spo2 !== undefined) result.oxygenSaturation = spo2;

  if (
    result.bloodPressureSystolic !== null &&
    result.bloodPressureSystolic !== undefined &&
    result.bloodPressureDiastolic !== null &&
    result.bloodPressureDiastolic !== undefined &&
    result.bloodPressureSystolic <= result.bloodPressureDiastolic
  ) {
    throw new ApiError(400, "Systolic blood pressure must be higher than diastolic pressure.");
  }

  result.updatedAt = new Date();
  return result;
};
