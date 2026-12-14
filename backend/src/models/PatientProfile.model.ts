import mongoose, { Schema, Document, Model } from "mongoose";
import { Gender, BloodGroup } from "../constants/index.js";

export interface IMedicalReport {
  _id?: mongoose.Types.ObjectId;
  title: string;
  fileUrl: string;
  fileType: string;
  fileSize?: string;
  category?: string;
  doctorName?: string;
  hospitalName?: string;
  notes?: string;
  tags?: string[];
  isFavorite?: boolean;
  uploadedAt: Date;
}

export interface IEmergencyContact {
  name: string;
  relationship: string;
  phoneNumber: string;
}

export interface IPatientAddress {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface IPatientVitals {
  heartRate?: number | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  temperature?: number | null;
  weight?: number | null;
  oxygenSaturation?: number | null;
  updatedAt?: Date | null;
}

export interface IPatientProfile extends Document {
  userId: mongoose.Types.ObjectId;
  dateOfBirth?: Date;
  gender?: Gender;
  bloodGroup?: BloodGroup;
  address?: IPatientAddress;
  vitals?: IPatientVitals;
  allergies: string[];
  chronicDiseases: string[];
  pastSurgeries: string[];
  currentMedications: string[];
  emergencyContact?: IEmergencyContact;
  reports: IMedicalReport[];
  createdAt: Date;
  updatedAt: Date;
}

const PatientProfileSchema = new Schema<IPatientProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      unique: true,
      index: true,
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      enum: Object.values(Gender),
      default: null,
    },
    bloodGroup: {
      type: String,
      enum: Object.values(BloodGroup),
      default: null,
    },
    address: {
      street: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      zipCode: { type: String, trim: true, default: "" },
      country: { type: String, trim: true, default: "India" },
    },
    vitals: {
      heartRate: { type: Number, min: 30, max: 250, default: null },
      bloodPressureSystolic: { type: Number, min: 50, max: 260, default: null },
      bloodPressureDiastolic: { type: Number, min: 30, max: 160, default: null },
      temperature: { type: Number, min: 90, max: 110, default: null },
      weight: { type: Number, min: 1, max: 400, default: null },
      oxygenSaturation: { type: Number, min: 50, max: 100, default: null },
      updatedAt: { type: Date, default: null },
    },
    allergies: {
      type: [String],
      default: [],
    },
    chronicDiseases: {
      type: [String],
      default: [],
    },
    pastSurgeries: {
      type: [String],
      default: [],
    },
    currentMedications: {
      type: [String],
      default: [],
    },
    emergencyContact: {
      name: { type: String, trim: true, default: "" },
      relationship: { type: String, trim: true, default: "" },
      phoneNumber: { type: String, trim: true, default: "" },
    },
    reports: [
      {
        title: { type: String, required: true, trim: true },
        fileUrl: { type: String, required: true },
        fileType: { type: String, default: "PDF" },
        fileSize: { type: String, default: "245 KB" },
        category: { type: String, default: "Lab Report" },
        doctorName: { type: String, trim: true, default: "" },
        hospitalName: { type: String, trim: true, default: "" },
        notes: { type: String, trim: true, default: "" },
        tags: { type: [String], default: [] },
        isFavorite: { type: Boolean, default: false },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);

export const PatientProfile: Model<IPatientProfile> = mongoose.model<IPatientProfile>(
  "PatientProfile",
  PatientProfileSchema
);
