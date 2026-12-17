import mongoose from 'mongoose';

const statusValues = [
  'CREATED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'DELAYED',
  'LOST',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: statusValues, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    shipmentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    origin: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    paperType: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: statusValues,
      default: 'CREATED',
    },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

// Auto-push initial history entry before first save
shipmentSchema.pre('save', function (next) {
  if (this.isNew) {
    this.statusHistory.push({ status: this.status, note: 'Shipment created' });
  }
  next();
});

export const STATUS_VALUES = statusValues;
export const Shipment = mongoose.model('Shipment', shipmentSchema);
