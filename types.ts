// FIX: Changed interfaces to type aliases to resolve Supabase type inference issues.
export type Worker = {
  id: string;
  name: string;
};

// FIX: Changed interfaces to type aliases to resolve Supabase type inference issues.
export type UserProfile = {
  id: string;
  email?: string;
  role: 'proprietario' | 'administrador' | 'visitante';
  status: 'pending' | 'approved' | 'rejected';
};

// export type ServiceStatus = 'Adelanto completo' | 'Adelanto 50%' | 'Pendiente';

// Add this type for the final status of a service
export type ServiceStatus = 'Terminado' | 'Cancelado';

// FIX: Changed interfaces to type aliases to resolve Supabase type inference issues.
export type Service = {
  id: string;
  clientName: string;
  streetAddress: string;
  district: string;
  residenceType: 'Casa' | 'Departamento';
  departmentNumber?: string;
  addressReference: string;
  contactNumber: string;
  clientAtHome: boolean;
  hasPets: boolean;
  paymentProofUrl?: string; 
  serviceDate: string; // YYYY-MM-DD
  serviceTime: string; // HH:MM
  serviceType: string;
  workerIds: string[];
  
  // Updated payment fields
  status?: string; // Now a string for dynamic statuses e.g., "Adelanto 35%"
  totalAmount?: number;
  payments?: { amount: number; operationNumber: string }[];

  workerPay?: number; // Monto para el asistente (MO)
  workerPaymentStatus?: 'Pagado' | 'Pendiente'; // Estado del pago al asistente
  reportStatusSs?: string; // Nuevo campo para 'Estado Ss' del reporte
  profit?: number; // Nuevo campo para 'Ganancia' del reporte

  // Reschedule tag
  isRescheduled?: boolean;

  // Cancellation fields
  isCancelled?: boolean;
  cancellationType?: 'standard' | 'last-minute';
  reimbursement?: number; // For last-minute cancellation travel cost
  cancellationReason?: 'rescheduled';
  clientRefundNeeded?: boolean;

  // New status field
  serviceStatus?: ServiceStatus;
  comments?: string;
};

// Key: workerId, Value: array of available dates (YYYY-MM-DD)
export type Availability = Record<string, string[]>;

export enum View {
    Schedule = 'Agenda Semanal',
    Calendar = 'Calendario',
    Workers = 'Gestionar Personal',
    Payroll = 'Reporte de Pagos',
    Reports = 'Reporte General',
    AdminPanel = 'Panel de Administración',
}

// FIX: Changed interfaces to type aliases to resolve Supabase type inference issues.
export type AvailabilityRow = {
  id: number;
  worker_id: string;
  available_date: string;
};