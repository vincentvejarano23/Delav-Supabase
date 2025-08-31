import React, { useState, useEffect, useMemo } from 'react';
import { Service, Worker, Availability, UserProfile } from '../types';
import { SERVICE_TYPES, LIMA_DISTRICTS, COVERED_DISTRICTS, SURCHARGE_DISTRICTS, UNCOVERED_DISTRICTS, PERUVIAN_HOLIDAYS_2025_MAP } from '../constants';
import CustomSelect from './CustomSelect';
import MultiSelectTags from './MultiSelectTags';
import { PlusIcon, TrashIcon } from './icons';

interface ServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  workers: Worker[];
  availability: Availability;
  addService: (service: Omit<Service, 'id'>) => void;
  updateService: (service: Service) => void;
  selectedDate: string | null;
  serviceToEdit?: Service | null;
  serviceToReschedule?: Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement' | 'serviceStatus' | 'cancellationReason'> | null;
  assignedWorkerIdsOnDate?: string[];
  workerServiceCounts?: Record<string, number>;
  bypassAvailabilityCheck?: boolean;
  userRole: UserProfile['role'];
}

interface FormState extends Omit<Service, 'id' | 'paymentProofUrl' | 'payments' | 'totalAmount' | 'workerPay' | 'workerPaymentStatus' | 'isCancelled' | 'cancellationType' | 'reimbursement' | 'isRescheduled'> {
  totalAmount: string;
  payments: { amount: string; operationNumber: string }[];
}

const initialFormState: FormState = {
  clientName: '',
  streetAddress: '',
  district: '',
  residenceType: 'Casa',
  departmentNumber: '',
  addressReference: '',
  contactNumber: '',
  clientAtHome: true,
  hasPets: false,
  serviceDate: '',
  serviceTime: '09:00',
  serviceType: SERVICE_TYPES[0],
  workerIds: [],
  status: 'Pendiente',
  totalAmount: '',
  payments: [],
  comments: '',
};

const ServiceModal: React.FC<ServiceModalProps> = ({ isOpen, onClose, workers, availability, addService, updateService, selectedDate, serviceToEdit, serviceToReschedule, assignedWorkerIdsOnDate = [], workerServiceCounts = {}, bypassAvailabilityCheck = false, userRole }) => {
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [baseAmount, setBaseAmount] = useState('');
  const [focusedCurrencyField, setFocusedCurrencyField] = useState<string | null>(null);

  const isRescheduling = !!serviceToReschedule;
  const isAppReadOnly = userRole === 'visitante';
  const isServiceFinishedOrCancelled = !!(serviceToEdit?.serviceStatus === 'Terminado' || serviceToEdit?.serviceStatus === 'Cancelado');
  const isReadOnly = isAppReadOnly || isServiceFinishedOrCancelled;

  const isServiceOnHoliday = useMemo(() => {
    if (!formState.serviceDate) return false;
    // Holidays are for 2025. Make sure we don't apply surcharge for other years.
    if (!formState.serviceDate.startsWith('2025')) return false; 
    return !!PERUVIAN_HOLIDAYS_2025_MAP[formState.serviceDate];
  }, [formState.serviceDate]);

  useEffect(() => {
    const isHoliday = (date: string) => date.startsWith('2025') && !!PERUVIAN_HOLIDAYS_2025_MAP[date];
    
    if (serviceToReschedule) {
        // Explicitly build the form state for rescheduling to ensure type safety
        setFormState({
            clientName: (serviceToReschedule as any).clientName,
            streetAddress: (serviceToReschedule as any).streetAddress,
            district: (serviceToReschedule as any).district,
            residenceType: (serviceToReschedule as any).residenceType,
            departmentNumber: (serviceToReschedule as any).departmentNumber || '',
            addressReference: (serviceToReschedule as any).addressReference,
            contactNumber: (serviceToReschedule as any).contactNumber,
            clientAtHome: (serviceToReschedule as any).clientAtHome,
            hasPets: (serviceToReschedule as any).hasPets,
            serviceDate: '', // Clear date for rescheduling
            serviceTime: (serviceToReschedule as any).serviceTime,
            serviceType: (serviceToReschedule as any).serviceType,
            workerIds: [], // Clear workers for rescheduling
            status: (serviceToReschedule as any).status || 'Pendiente',
            totalAmount: (serviceToReschedule as any).totalAmount?.toString() || '',
            payments: (serviceToReschedule as any).payments?.map(p => ({
                amount: String(p.amount),
                operationNumber: p.operationNumber
            })) || [],
            comments: (serviceToReschedule as any).comments || '',
        });
        setBaseAmount((serviceToReschedule as any).totalAmount?.toString() || '');
    } else if (serviceToEdit) {
        // Data Migration from old structure to new 'payments' array
        const paymentsFromService = serviceToEdit.payments?.map(p => ({
            amount: String(p.amount),
            operationNumber: p.operationNumber
        })) || [];

        if (paymentsFromService.length === 0) { // Only migrate if new structure doesn't exist
            if ((serviceToEdit as any).firstPaymentAmount) {
                paymentsFromService.push({ amount: String((serviceToEdit as any).firstPaymentAmount), operationNumber: (serviceToEdit as any).operationNumber || '' });
            }
            if ((serviceToEdit as any).secondPaymentAmount) {
                paymentsFromService.push({ amount: String((serviceToEdit as any).secondPaymentAmount), operationNumber: (serviceToEdit as any).operationNumber2 || '' });
            }
        }
        
        // Explicitly build the form state for editing
        setFormState({
            clientName: serviceToEdit.clientName,
            streetAddress: serviceToEdit.streetAddress,
            district: serviceToEdit.district,
            residenceType: serviceToEdit.residenceType,
            departmentNumber: serviceToEdit.departmentNumber || '',
            addressReference: serviceToEdit.addressReference,
            contactNumber: serviceToEdit.contactNumber,
            clientAtHome: serviceToEdit.clientAtHome,
            hasPets: serviceToEdit.hasPets,
            serviceDate: serviceToEdit.serviceDate,
            serviceTime: serviceToEdit.serviceTime,
            serviceType: serviceToEdit.serviceType,
            workerIds: serviceToEdit.workerIds,
            status: serviceToEdit.status || 'Pendiente',
            totalAmount: serviceToEdit.totalAmount?.toString() || '',
            payments: paymentsFromService,
            comments: serviceToEdit.comments || '',
        });

        const total = serviceToEdit.totalAmount || 0;
        const initialBase = isHoliday(serviceToEdit.serviceDate) ? total / 1.5 : total;
        setBaseAmount(initialBase > 0 ? initialBase.toString() : '');

    } else {
      setFormState({ ...initialFormState, serviceDate: selectedDate || '', payments: [{ amount: '', operationNumber: '' }] });
      setBaseAmount('');
    }
  }, [serviceToEdit, serviceToReschedule, selectedDate]);
  
  // Calculate total amount based on base amount and holiday
  useEffect(() => {
    const base = parseFloat(baseAmount) || 0;
    const finalTotal = isServiceOnHoliday ? base * 1.5 : base;
    
    setFormState(prev => ({ ...prev, totalAmount: String(finalTotal) }));
  }, [baseAmount, isServiceOnHoliday]);

  // Automatically calculate payment status based on amounts
  useEffect(() => {
    const total = parseFloat(formState.totalAmount);
    const paid = formState.payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    
    let newStatus = 'Pendiente';

    if (!isNaN(total) && total > 0) {
        if (paid > 0.001) {
            if (Math.abs(paid - total) < 0.01 || paid > total) {
                newStatus = 'Adelanto completo';
            } else {
                const percentage = Math.round((paid / total) * 100);
                newStatus = `Adelanto ${percentage}%`;
            }
        }
    }
    
    if (formState.status !== newStatus) {
        setFormState(prev => ({ ...prev, status: newStatus }));
    }
  }, [formState.totalAmount, formState.payments]);

  const coverageStatus = useMemo(() => {
    if (!formState.district) return null;
    if (COVERED_DISTRICTS.includes(formState.district)) {
      return { type: 'covered', message: 'Zona con cobertura.', classes: 'text-green-600' };
    }
    if (SURCHARGE_DISTRICTS.includes(formState.district)) {
      return { type: 'surcharge', message: 'Zona con recargo de S/10.', classes: 'text-amber-600' };
    }
    if (UNCOVERED_DISTRICTS.includes(formState.district)) {
      return { type: 'uncovered', message: 'Zona sin cobertura. No se puede guardar.', classes: 'text-red-600' };
    }
    return { type: 'covered', message: 'Zona con cobertura (verificar).', classes: 'text-green-600' }; // Default for other districts
  }, [formState.district]);

  const isFormValid = useMemo(() => {
    if (coverageStatus?.type === 'uncovered') return false;
    if (formState.residenceType === 'Departamento' && !formState.departmentNumber?.trim()) return false;
    if (!formState.clientName.trim() || !formState.streetAddress.trim() || !formState.district) return false;
    if (!formState.serviceDate) return false;
    return true;
  }, [formState, coverageStatus]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
        const { checked } = e.target as HTMLInputElement;
        setFormState(prev => ({ ...prev, [name]: checked }));
    } else {
        setFormState(prev => {
            const newState = { ...prev, [name]: value };
            // If the user changes the residence type to 'Casa', clear the department number.
            if (name === 'residenceType' && value === 'Casa') {
                newState.departmentNumber = '';
            }
            return newState;
        });
    }
  };

  const handlePaymentChange = (index: number, field: 'amount' | 'operationNumber', value: string) => {
      const newPayments = [...formState.payments];
      if (field === 'amount') {
          const numericValue = value.replace(/[^0-9.]/g, '');
          const parts = numericValue.split('.');
          if (parts.length > 2 || (parts[1] && parts[1].length > 2)) {
              return;
          }
          newPayments[index][field] = numericValue;
      } else {
          newPayments[index][field] = value;
      }
      setFormState(prev => ({ ...prev, payments: newPayments }));
  };

  const addPaymentField = () => {
      setFormState(prev => ({
          ...prev,
          payments: [...prev.payments, { amount: '', operationNumber: '' }]
      }));
  };

  const removePaymentField = (index: number) => {
      setFormState(prev => ({
          ...prev,
          payments: prev.payments.filter((_, i) => i !== index)
      }));
  };

  const handleWorkersChange = (newWorkerIds: string[]) => {
    setFormState(prev => ({...prev, workerIds: newWorkerIds}));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isReadOnly) return;

    // Process payments, filtering out empty ones.
    const processedPayments = formState.payments
      .filter(p => p.amount && parseFloat(p.amount) > 0)
      .map(p => ({
        amount: parseFloat(p.amount),
        operationNumber: p.operationNumber.trim(),
      }));

    // Build a clean payload for the database, trimming all text fields.
    // Send `undefined` for payments if the array is empty to avoid DB errors with `[]`.
    const servicePayload = {
      clientName: formState.clientName.trim(),
      streetAddress: formState.streetAddress.trim(),
      district: formState.district,
      residenceType: formState.residenceType,
      departmentNumber: formState.departmentNumber?.trim() || undefined,
      addressReference: formState.addressReference.trim(),
      contactNumber: formState.contactNumber.trim(),
      clientAtHome: formState.clientAtHome,
      hasPets: formState.hasPets,
      serviceDate: formState.serviceDate,
      serviceTime: formState.serviceTime,
      serviceType: formState.serviceType,
      workerIds: formState.workerIds,
      status: formState.status,
      comments: formState.comments?.trim() || undefined,
      totalAmount: formState.totalAmount ? parseFloat(formState.totalAmount) : undefined,
      payments: processedPayments.length > 0 ? processedPayments : undefined,
    };

    if (serviceToEdit) {
      // For updates, merge the new payload with the existing service data.
      const finalData: Service = {
        ...serviceToEdit,
        ...servicePayload,
      };
      updateService(finalData);
    } else {
      // For new services, add the isRescheduled flag.
      const finalServiceData = {
        ...servicePayload,
        isRescheduled: isRescheduling,
      };
      // Type assertion is safe as we've built the object to match the DB schema.
      addService(finalServiceData as Omit<Service, 'id'>);
    }
    onClose();
  };
  
  const availableWorkersForDate = useMemo(() => {
    if (bypassAvailabilityCheck) {
      return workers; 
    }
    return workers.filter(w => availability[w.id]?.includes(formState.serviceDate));
  }, [workers, availability, formState.serviceDate, bypassAvailabilityCheck]);
  
  const assignableWorkers = useMemo(() => {
      return availableWorkersForDate
          .filter(w => !assignedWorkerIdsOnDate.includes(w.id) || serviceToEdit?.workerIds.includes(w.id))
          .sort((a,b) => (workerServiceCounts[a.id] || 0) - (workerServiceCounts[b.id] || 0));
  }, [availableWorkersForDate, assignedWorkerIdsOnDate, serviceToEdit, workerServiceCounts]);

  const formatCurrency = (value: string) => {
    if (value === '' || value === null || value === undefined) return '';
    const num = parseFloat(value);
    if (isNaN(num)) return '';
    return `S/ ${num.toFixed(2)}`;
  };
  
  const handleCurrencyFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocusedCurrencyField(e.target.name);
  };

  const handleCurrencyBlur = () => {
    setFocusedCurrencyField(null);
  };
  
  const handleBaseAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    const numericValue = value.replace(/[^0-9.]/g, '');
    const parts = numericValue.split('.');
    if (parts.length > 2 || (parts[1] && parts[1].length > 2)) {
        return;
    }
    setBaseAmount(numericValue);
  };
  
  const inputClasses = "mt-1 block w-full border-slate-300 rounded-lg shadow-sm p-2 bg-white text-slate-900 focus:ring-primary focus:border-primary transition disabled:bg-slate-100 disabled:text-slate-500";
  const sectionTitleClasses = "md:col-span-2 text-lg font-semibold text-primary-dark border-b-2 border-primary-light/50 pb-2 mb-2 mt-4 first:mt-0";
  
  const modalTitle = isServiceFinishedOrCancelled
    ? `Ver Servicio ${serviceToEdit?.serviceStatus}` 
    : serviceToEdit 
        ? 'Editar Servicio' 
        : (isRescheduling ? 'Reprogramar Servicio' : 'Agregar Nuevo Servicio');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-800">{modalTitle}</h2>
        </div>
        <form onSubmit={handleSubmit}>
          <fieldset disabled={isReadOnly}>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              
              <h3 className={sectionTitleClasses}>Datos del Cliente</h3>
              <div className="md:col-span-2">
                <label htmlFor="clientName" className="block text-sm font-medium text-slate-700">Nombres completos</label>
                <input type="text" name="clientName" value={formState.clientName} onChange={handleChange} required className={inputClasses} />
              </div>
              
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-5 gap-x-4">
                <div className="md:col-span-3">
                  <label htmlFor="district" className="block text-sm font-medium text-slate-700">Distrito</label>
                  <CustomSelect 
                    options={LIMA_DISTRICTS}
                    value={formState.district}
                    onChange={(value) => setFormState(prev => ({...prev, district: value}))}
                    placeholder="Seleccione un distrito"
                  />
                  {coverageStatus && <p className={`text-xs mt-1 font-semibold ${coverageStatus.classes}`}>{coverageStatus.message}</p>}
                </div>
                 <div className="md:col-span-2">
                  <label htmlFor="residenceType" className="block text-sm font-medium text-slate-700">Tipo Residencia</label>
                  <select name="residenceType" value={formState.residenceType} onChange={handleChange} required className={inputClasses}>
                      <option value="Casa">Casa</option>
                      <option value="Departamento">Departamento</option>
                  </select>
                </div>
              </div>

              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-5 gap-x-4">
                <div className="md:col-span-4">
                  <label htmlFor="streetAddress" className="block text-sm font-medium text-slate-700">Calle / Av. / Jr.</label>
                  <input type="text" name="streetAddress" value={formState.streetAddress} onChange={handleChange} required className={inputClasses} placeholder="Ej: Av. Larco 123" />
                </div>
                {formState.residenceType === 'Departamento' && (
                  <div className="md:col-span-1">
                    <label htmlFor="departmentNumber" className="block text-sm font-medium text-slate-700">N° Dpto.</label>
                    <input type="text" name="departmentNumber" value={formState.departmentNumber || ''} onChange={handleChange} required className={inputClasses} placeholder="Ej: 502" />
                  </div>
                )}
              </div>
              
              <div className="md:col-span-2">
                <label htmlFor="addressReference" className="block text-sm font-medium text-slate-700">Referencia</label>
                <textarea name="addressReference" value={formState.addressReference} onChange={handleChange} required rows={2} className={inputClasses}></textarea>
              </div>

              <h3 className={sectionTitleClasses}>Detalles del Servicio</h3>
              <div>
                  <label htmlFor="serviceType" className="block text-sm font-medium text-slate-700">Tipo de servicio</label>
                  <select name="serviceType" value={formState.serviceType} onChange={handleChange} required className={inputClasses}>
                      {SERVICE_TYPES.map(type => (
                          <option key={type} value={type}>{type}</option>
                      ))}
                  </select>
              </div>
               <div>
                <label htmlFor="contactNumber" className="block text-sm font-medium text-slate-700">Número de contacto</label>
                <input type="tel" name="contactNumber" value={formState.contactNumber} onChange={handleChange} required className={inputClasses} />
              </div>
              <div className={`p-1 rounded-lg ${isRescheduling ? 'ring-2 ring-primary' : ''}`}>
                <label htmlFor="serviceDate" className="block text-sm font-medium text-slate-700">Fecha del servicio</label>
                <input type="date" name="serviceDate" value={formState.serviceDate} onChange={handleChange} required className={inputClasses} />
              </div>
              <div>
                <label htmlFor="serviceTime" className="block text-sm font-medium text-slate-700">Hora del servicio</label>
                <input type="time" name="serviceTime" value={formState.serviceTime} onChange={handleChange} required className={inputClasses} />
              </div>

              {isRescheduling && <p className="text-sm mt-1 text-primary font-semibold text-center md:col-span-2">Por favor, seleccione una nueva fecha para el servicio.</p>}
                         
              <div className="md:col-span-2 flex items-center gap-x-8 gap-y-2 pt-4">
                 <div className="flex items-center gap-3">
                   <input type="checkbox" id="clientAtHome" name="clientAtHome" checked={formState.clientAtHome} onChange={handleChange} className="h-5 w-5 text-primary border-slate-300 rounded focus:ring-primary disabled:bg-slate-100" />
                   <label htmlFor="clientAtHome" className="text-sm text-slate-700 font-medium">¿Cliente en casa?</label>
                 </div>
                 <div className="flex items-center gap-3">
                   <input type="checkbox" id="hasPets" name="hasPets" checked={formState.hasPets} onChange={handleChange} className="h-5 w-5 text-primary border-slate-300 rounded focus:ring-primary disabled:bg-slate-100" />
                   <label htmlFor="hasPets" className="text-sm text-slate-700 font-medium">¿Mascotas en casa?</label>
                 </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="comments" className="block text-sm font-medium text-slate-700">Comentarios</label>
                <textarea name="comments" id="comments" value={formState.comments || ''} onChange={handleChange} rows={3} className={inputClasses} placeholder="Indicaciones del cliente, motivo de cancelación/reprogramación, etc."></textarea>
              </div>

              <h3 className={sectionTitleClasses}>Pagos y Operaciones</h3>
              
              {isServiceOnHoliday && (
                  <div className="md:col-span-2 bg-amber-50 border-l-4 border-amber-400 p-3 rounded-r-lg -mb-1">
                      <p className="text-sm text-amber-700 font-semibold">
                          ¡Fecha feriada! Se aplicará un recargo automático del 50%.
                      </p>
                  </div>
              )}

              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                   <div>
                      <label htmlFor="baseAmount" className="block text-sm font-medium text-slate-700">Monto Base (S/)</label>
                      <input 
                        type="text"
                        name="baseAmount" 
                        value={focusedCurrencyField === 'baseAmount' ? baseAmount : formatCurrency(baseAmount)}
                        onChange={handleBaseAmountChange}
                        onFocus={handleCurrencyFocus} 
                        onBlur={handleCurrencyBlur} 
                        className={inputClasses} 
                        placeholder="S/ 0.00" 
                      />
                  </div>
                  <div>
                      <label htmlFor="totalAmount" className="block text-sm font-medium text-slate-700">Monto Final (con IGV)</label>
                      <input 
                        type="text"
                        name="totalAmount" 
                        value={formatCurrency(formState.totalAmount)}
                        readOnly
                        className={`${inputClasses} bg-slate-100 font-bold`} 
                      />
                  </div>
                  <div>
                      <label htmlFor="status" className="block text-sm font-medium text-slate-700">Estado de Pago Cliente</label>
                      <input type="text" name="status" id="status" value={formState.status || 'Pendiente'} className={`${inputClasses} bg-slate-100 cursor-not-allowed`} disabled />
                  </div>
              </div>

              <div className="md:col-span-2 mt-2 space-y-3">
                  {formState.payments.map((payment, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 border border-slate-200 p-3 rounded-lg relative">
                          <div>
                              <label htmlFor={`paidAmount_${index}`} className="block text-sm font-medium text-slate-700">Monto Pagado (S/)</label>
                              <input 
                                type="text"
                                name={`paidAmount_${index}`}
                                value={focusedCurrencyField === `paidAmount_${index}` ? payment.amount : formatCurrency(payment.amount)}
                                onChange={(e) => handlePaymentChange(index, 'amount', e.target.value)} 
                                onFocus={handleCurrencyFocus} 
                                onBlur={handleCurrencyBlur} 
                                className={inputClasses} 
                                placeholder="S/ 0.00"
                              />
                          </div>
                          <div>
                              <label htmlFor={`operationNumber_${index}`} className="block text-sm font-medium text-slate-700">N° de Operación</label>
                              <input 
                                  type="text" 
                                  name={`operationNumber_${index}`} 
                                  value={payment.operationNumber} 
                                  onChange={(e) => handlePaymentChange(index, 'operationNumber', e.target.value)} 
                                  className={inputClasses} 
                              />
                          </div>
                          {formState.payments.length > 1 && !isReadOnly && (
                              <button 
                                  type="button" 
                                  onClick={() => removePaymentField(index)}
                                  className="absolute -top-2 -right-2 bg-red-100 text-red-600 p-1 rounded-full hover:bg-red-200"
                                  aria-label="Eliminar pago"
                              >
                                  <TrashIcon />
                              </button>
                          )}
                      </div>
                  ))}
                  {!isReadOnly && (
                    <button type="button" onClick={addPaymentField} className="w-full mt-2 bg-primary-light/10 text-primary-dark px-4 py-2 rounded-lg hover:bg-primary-light/20 transition-colors flex items-center justify-center gap-2 text-sm font-semibold border border-dashed border-primary-light">
                        <PlusIcon />
                        <span>Agregar Pago</span>
                    </button>
                  )}
              </div>
              
              <h3 className={sectionTitleClasses}>Asignación de Personal</h3>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700">Asignar a</label>
                <MultiSelectTags
                  options={assignableWorkers}
                  selectedIds={formState.workerIds}
                  onChange={handleWorkersChange}
                  getDisplayValue={(worker) => `${worker.name} ${!bypassAvailabilityCheck ? `(${workerServiceCounts[worker.id] || 0})` : ''}`}
                />
                {availableWorkersForDate.length === 0 && !bypassAvailabilityCheck && <p className="text-xs text-amber-600 mt-1">No hay personal disponible para esta fecha.</p>}
                {availableWorkersForDate.length > 0 && assignableWorkers.length === 0 && !bypassAvailabilityCheck && <p className="text-xs text-amber-600 mt-1">Todos los trabajadores disponibles ya tienen un servicio asignado.</p>}
              </div>
            </div>
          </fieldset>
          <div className="p-6 bg-slate-50 flex justify-end gap-4 rounded-b-lg">
            {isReadOnly ? (
               <button type="button" onClick={onClose} className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-semibold transition-colors">Cerrar</button>
            ) : (
              <>
                <button type="button" onClick={onClose} className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 font-semibold transition-colors">Cancelar</button>
                <button type="submit" disabled={!isFormValid} className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-semibold transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed">{serviceToEdit ? 'Guardar Cambios' : 'Crear Servicio'}</button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServiceModal;