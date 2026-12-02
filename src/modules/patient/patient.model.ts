import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';

export const PATIENT_GENDERS = ['male', 'female', 'other'] as const;
export type PatientGender = (typeof PATIENT_GENDERS)[number];

export const PATIENT_CONDITIONS = [
  'diabetes',
  'hypertension',
  'cardiac',
  'asthma',
  'fracture',
  'infection',
  'cancer',
  'other',
] as const;
export type PatientCondition = (typeof PATIENT_CONDITIONS)[number];

export interface IPatient {
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email?: string;
  condition: PatientCondition;
  notes?: string;
  doctor: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type PatientDocument = HydratedDocument<IPatient>;
type PatientModel = Model<IPatient>;

const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const patientSchema = new Schema<IPatient, PatientModel>(
  {
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age must be between 0 and 120'],
      max: [120, 'Age must be between 0 and 120'],
    },
    gender: {
      type: String,
      enum: PATIENT_GENDERS,
      required: [true, 'Gender is required'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [PHONE_REGEX, 'Please provide a valid phone number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    condition: {
      type: String,
      enum: PATIENT_CONDITIONS,
      required: [true, 'Medical condition is required'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes must be at most 1000 characters'],
    },
    doctor: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Assigned doctor is required'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Query-aligned indexes (§6.3 & §9)
patientSchema.index({ doctor: 1, createdAt: -1 });
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({ createdAt: -1 });
patientSchema.index({ doctor: 1, condition: 1 });
patientSchema.index({ gender: 1, createdAt: -1 });
patientSchema.index({ name: 'text', phone: 'text' }, { name: 'patient_search_text_idx' });

export const Patient = mongoose.model<IPatient, PatientModel>('Patient', patientSchema);
