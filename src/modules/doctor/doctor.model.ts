import mongoose, { type HydratedDocument, type Model, Schema } from 'mongoose';

export interface IDoctor {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  patientCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type DoctorDocument = HydratedDocument<IDoctor>;
type DoctorModel = Model<IDoctor>;

const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const doctorSchema = new Schema<IDoctor, DoctorModel>(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      minlength: [2, 'Specialization must be at least 2 characters'],
      maxlength: [100, 'Specialization must be at most 100 characters'],
    },
    hospital: {
      type: String,
      required: [true, 'Hospital is required'],
      trim: true,
      minlength: [2, 'Hospital must be at least 2 characters'],
      maxlength: [150, 'Hospital must be at most 150 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [PHONE_REGEX, 'Please provide a valid phone number'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    patientCount: {
      type: Number,
      default: 0,
      min: [0, 'Patient count cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

// Query-aligned indexes (§6.2 & §9)
doctorSchema.index({ createdAt: -1 });
doctorSchema.index({ specialization: 1, createdAt: -1 });
doctorSchema.index({ hospital: 1, createdAt: -1 });
doctorSchema.index({ patientCount: -1, createdAt: -1 });
doctorSchema.index({ name: 1 });
doctorSchema.index(
  { name: 'text', specialization: 'text', hospital: 'text' },
  { name: 'doctor_search_text_idx' }
);

export const Doctor = mongoose.model<IDoctor, DoctorModel>('Doctor', doctorSchema);
