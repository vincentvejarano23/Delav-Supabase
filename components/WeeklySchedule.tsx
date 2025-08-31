import React, { useState, useMemo } from 'react';
import { Worker, Service, Availability, UserProfile, ServiceStatus } from '../types';
import { WORK_DAYS, MIN_SERVICES_PER_WEEK } from '../constants';
import ServiceModal from './ServiceModal';
import AvailabilityModal from './AvailabilityModal';
import MessageModal from './MessageModal';
import { PlusIcon, ClipboardDocumentListIcon, CalendarDaysIcon, TrashIcon, PencilIcon, ExclamationTriangleIcon, ChevronDownIcon, ChevronUpIcon, NoSymbolIcon, ArrowPathIcon, CheckCircleIcon } from './icons';

interface WeeklyScheduleProps {
  workers: Worker[];
  services: Service[];
  availability: Availability;
  setAvailability: (value: React.SetStateAction<Availability>) => void;
  addService: (service: Omit<Service, 'id'>) => void;
  updateService: (service: Service) => void;
  deleteService: (service: Service) => void;
  requestCancelService: (service: Service) => void;
  requestRescheduleService: (service: Service) => void;
  markServiceAsFinished: (serviceId: string) => void;
  weekStart: Date;
  serviceToReschedule: Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement' | 'serviceStatus' | 'cancellationReason'> | null;
  setServiceToReschedule: (serviceData: Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement' | 'serviceStatus' | 'cancellationReason'> | null) => void;
  userRole: UserProfile['role'];
}

const getPaymentStatusInfo = (status?: string): { label: string, classes: string } => {
    const defaultStatus = { label: 'Pendiente', classes: 'bg-amber-100 text-amber-800 border-amber-300' };
    if (!status) return defaultStatus;

    if (status === 'Adelanto completo') {
        return { label: 'Adelanto completo', classes: 'bg-sky-100 text-sky-800 border-sky-300' };
    }
    if (status.startsWith('Adelanto')) {
        return { label: status, classes: 'bg-indigo-100 text-indigo-800 border-indigo-300' };
    }
    // Default to Pendiente
    return defaultStatus;
};

const getServiceDisplayInfo = (service: Service): { statusText: string; borderColorClass: string; headerColorClass: string; } => {
  const today = new Date();
  today.setHours(0,0,0,0);
  const serviceDate = new Date(service.serviceDate);
  serviceDate.setUTCHours(0,0,0,0);

  if (service.serviceStatus === 'Cancelado' || service.isCancelled) {
    return { statusText: 'CANCELADO', borderColorClass: 'border-slate-400', headerColorClass: 'bg-slate-400' };
  }
  if (service.serviceStatus === 'Terminado') {
    return { statusText: 'TERMINADO', borderColorClass: 'border-green-500', headerColorClass: 'bg-green-500' };
  }
  if (service.isRescheduled) {
    return { statusText: 'REPROGRAMADO', borderColorClass: 'border-violet-500', headerColorClass: 'bg-violet-500' };
  }
  if (service.serviceDate === today.toISOString().split('T')[0]) {
    return { statusText: 'HOY', borderColorClass: 'border-blue-500', headerColorClass: 'bg-blue-500' };
  }
  if (serviceDate < today) {
    return { statusText: 'PASADO', borderColorClass: 'border-gray-400', headerColorClass: 'bg-gray-400' };
  }
  return { statusText: 'PENDIENTE', borderColorClass: 'border-orange-500', headerColorClass: 'bg-orange-500' };
};


const WeeklySchedule: React.FC<WeeklyScheduleProps> = ({ workers, services, availability, setAvailability, addService, updateService, deleteService, requestCancelService, requestRescheduleService, markServiceAsFinished, weekStart, serviceToReschedule, setServiceToReschedule, userRole }) => {
  const [isAvailabilityModalOpen, setAvailabilityModalOpen] = useState(false);
  const [isMessageModalOpen, setMessageModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState({ title: '', message: '' });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [assignedWorkerIdsOnDate, setAssignedWorkerIdsOnDate] = useState<string[]>([]);
  const [expandedServices, setExpandedServices] = useState(new Set<string>());
  const isAppReadOnly = userRole === 'visitante';

  const toggleServiceExpansion = (serviceId: string) => {
    setExpandedServices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(serviceId)) {
        newSet.delete(serviceId);
      } else {
        newSet.add(serviceId);
      }
      return newSet;
    });
  };

  const formatDate = (date: Date) => date.toISOString().split('T')[0];
  
  const weekDates: Date[] = useMemo(() => WORK_DAYS.map(dayInfo => {
      const date = new Date(weekStart);
      const distance = dayInfo.dayIndex - 1; // Monday is 0 index in WORK_DAYS, dayIndex is 1
      date.setDate(date.getDate() + distance);
      return date;
  }), [weekStart]);

  const weeklyServices = useMemo(() => {
    const weekDateStrings = weekDates.map(formatDate);
    return services.filter(s => weekDateStrings.includes(s.serviceDate));
  }, [services, weekDates]);

  const workerServiceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    workers.forEach(w => counts[w.id] = 0);
    weeklyServices.forEach(s => {
      if (!s.isCancelled) { // Only count active services
          s.workerIds.forEach(workerId => {
              if (counts[workerId] !== undefined) {
                  counts[workerId]++;
              }
          });
      }
    });
    return counts;
  }, [weeklyServices, workers]);

  const workersNeedingServices = useMemo(() => {
    return workers
      .filter(w => workerServiceCounts[w.id] < MIN_SERVICES_PER_WEEK)
      .sort((a,b) => workerServiceCounts[a.id] - workerServiceCounts[b.id]);
  }, [workers, workerServiceCounts]);

  const openServiceModal = (date: Date) => {
    if (isAppReadOnly) return;
    const dateStr = formatDate(date);
    const assignedIds = services.filter(s => s.serviceDate === dateStr).flatMap(s => s.workerIds);
    setAssignedWorkerIdsOnDate(assignedIds);
    setEditingService(null);
    setSelectedDate(dateStr);
    setServiceToReschedule(null);
  };
  
  const openEditServiceModal = (service: Service) => {
    const assignedIds = services.filter(s => s.serviceDate === service.serviceDate && s.id !== service.id).flatMap(s => s.workerIds);
    setAssignedWorkerIdsOnDate(assignedIds);
    setEditingService(service);
    setSelectedDate(service.serviceDate);
    setServiceToReschedule(null);
  };

  const handleCloseServiceModal = () => {
    setServiceToReschedule(null);
    setEditingService(null);
    setSelectedDate(null);
  };

  const generateAvailabilityMessage = () => {
    let message = `Chicas, espero que estén muy bien. Les comparto la programación de disponibilidad para la próxima semana: 💪🏻😁\n\n`;
    
    weekDates.forEach(date => {
      const dateStr = formatDate(date);
      const availableWorkers = workers.filter(w => availability[w.id]?.includes(dateStr));
      message += `${date.toLocaleDateString('es-ES', { weekday: 'long' })}: ${availableWorkers.length > 0 ? availableWorkers.map(w => w.name).join(', ') : 'Nadie disponible'}. ${availableWorkers.length} cupos\n\n`;
    });

    message += `Por favor, recuerden que un día antes de cada servicio deberán confirmar su participación antes de las 8:00 p.m. Si no se recibe confirmación, el trabajo se asignará a otro miembro del equipo. ✅`;
    setModalContent({ title: 'Mensaje de Disponibilidad Semanal', message });
    setMessageModalOpen(true);
  };
  
  const generateAssignmentMessage = (service: Service) => {
    const assignedWorkers = workers.filter(w => service.workerIds.includes(w.id));
    if (assignedWorkers.length === 0) return;

    const workerTags = assignedWorkers.map(w => `@${w.name}`).join(' ');
    const date = new Date(service.serviceDate + 'T' + service.serviceTime);
    
    let fullAddress = `${service.streetAddress}`;
    if (service.residenceType === 'Departamento' && service.departmentNumber) {
      fullAddress += `, Dpto. ${service.departmentNumber}`;
    }
    fullAddress += `, ${service.district}`;

    let message = `${workerTags}
${service.clientName}
${fullAddress}
${service.addressReference}
Cliente en casa: ${service.clientAtHome ? 'Sí' : 'No'}.
Con mascotas: ${service.hasPets ? 'Sí' : 'No'}.
${date.toLocaleDateString('es-ES', { weekday: 'long' })} - ${service.serviceTime}
Servicio ${service.serviceType}.`;
    
    if (service.comments && service.comments.trim()) {
        message += `\n\nComentarios:\n${service.comments}`;
    }

    setModalContent({ title: 'Mensaje de Asignación de Servicio', message });
    setMessageModalOpen(true);
  };

  const shouldModalBeOpen = !!(editingService || selectedDate || serviceToReschedule);

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <button onClick={() => setAvailabilityModalOpen(true)} className="flex-1 bg-white border border-slate-300 text-slate-700 px-4 py-3 rounded-lg hover:bg-slate-50 hover:border-primary-light transition-all duration-200 flex items-center justify-center gap-2 shadow-sm font-semibold disabled:bg-slate-200 disabled:cursor-not-allowed" disabled={isAppReadOnly}>
            <CalendarDaysIcon />
            <span>Gestionar Disponibilidad</span>
          </button>
          <button onClick={generateAvailabilityMessage} className="flex-1 bg-white border border-slate-300 text-slate-700 px-4 py-3 rounded-lg hover:bg-slate-50 hover:border-primary-light transition-all duration-200 flex items-center justify-center gap-2 shadow-sm font-semibold">
            <ClipboardDocumentListIcon />
            <span>Generar Mensaje de Disponibilidad</span>
          </button>
      </div>
      
      {workersNeedingServices.length > 0 && (
          <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-6 rounded-r-lg">
              <div className="flex">
                  <div className="py-1">
                      <ExclamationTriangleIcon />
                  </div>
                  <div className="ml-3">
                      <p className="text-sm text-amber-700 font-bold">
                          Atención: Asignaciones Pendientes
                      </p>
                      <p className="text-sm text-amber-600 mt-1">
                          Los siguientes trabajadores tienen menos de {MIN_SERVICES_PER_WEEK} servicios esta semana: {' '}
                          <span className="font-semibold">{workersNeedingServices.map(w => `${w.name} (${workerServiceCounts[w.id]})`).join(', ')}</span>.
                      </p>
                  </div>
              </div>
          </div>
      )}


      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {weekDates.map(date => {
          const dateStr = formatDate(date);
          const dayServices = services.filter(s => s.serviceDate === dateStr);
          const availableWorkers = workers.filter(w => availability[w.id]?.includes(dateStr));
          const totalAssignedSlots = dayServices.reduce((sum, service) => service.isCancelled ? sum : sum + service.workerIds.length, 0);
          const isDayFull = totalAssignedSlots >= availableWorkers.length;

          return (
            <div key={dateStr} className="bg-slate-50 rounded-xl shadow-sm p-4 flex flex-col min-h-[300px] border border-slate-200">
              <div className="text-center pb-3 border-b border-slate-200 mb-3">
                <p className="font-bold text-lg text-slate-800">{date.toLocaleDateString('es-ES', { weekday: 'long' })}</p>
                <p className="text-sm text-slate-500">{date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}</p>
                <p className="text-xs font-semibold text-primary mt-1">{availableWorkers.length} cupos disponibles</p>
              </div>
              <div className="flex-grow space-y-3 overflow-y-auto pr-1 custom-scrollbar">
                {dayServices.map(service => {
                  const assignedWorkers = workers.filter(w => service.workerIds.includes(w.id));
                  const paymentStatusInfo = getPaymentStatusInfo(service.status);
                  const { statusText, borderColorClass, headerColorClass } = getServiceDisplayInfo(service);
                  const isFinishedOrCancelled = service.serviceStatus === 'Terminado' || service.serviceStatus === 'Cancelado';
                  const isExpanded = expandedServices.has(service.id);

                  const total = service.totalAmount || 0;
                  const paidAmount = service.payments ? service.payments.reduce((sum, p) => sum + p.amount, 0) : 0;
                  const remaining = total - paidAmount;
                  const hasRemainingBalance = total > 0 && remaining > 0.001;
                  
                  const operationNumbers = service.payments ? service.payments.map(p => p.operationNumber).filter(Boolean).join(', ') : '';

                  return (
                    <div key={service.id} className={`group relative rounded-lg shadow-sm border-l-4 ${borderColorClass} ${service.isCancelled ? 'bg-slate-100' : 'bg-white'}`}>
                        <div className={`absolute top-[-1px] left-[-1px] right-[-1px] px-2 py-1 text-center text-white text-xs font-bold rounded-t-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${headerColorClass}`}>
                          {statusText}
                        </div>
                        <div className="p-3 pt-7 cursor-pointer" onClick={() => toggleServiceExpansion(service.id)}>
                            <div className="flex justify-between items-start">
                                <div className="flex-1 pr-2 min-w-0">
                                    <p className={`font-bold text-slate-900 text-base truncate mb-1.5 ${service.isCancelled ? 'line-through' : ''}`}>{service.clientName}</p>
                                    <div className="space-y-1.5">
                                        <div className="flex justify-between items-center gap-2">
                                            <div className="min-w-0">
                                                {!service.isCancelled ? (
                                                    <span className={`text-xs px-2 py-0.5 font-bold rounded-full block border truncate ${paymentStatusInfo.classes}`}>
                                                        {paymentStatusInfo.label}
                                                    </span>
                                                ) : (
                                                    <>
                                                        {service.cancellationReason === 'rescheduled' && (
                                                            <span className="text-xs px-1.5 py-0.5 font-semibold rounded-full bg-violet-100 text-violet-800">
                                                                Reprogramado
                                                            </span>
                                                        )}
                                                        {(service.clientRefundNeeded || (service.reimbursement && service.reimbursement > 0)) && (
                                                            <span className="text-xs px-1.5 py-0.5 font-semibold rounded-full bg-green-100 text-green-800">
                                                                Reembolsado
                                                            </span>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            <div className="flex-shrink-0">
                                                <span className="text-xs text-slate-500 font-medium">{service.serviceTime}</span>
                                            </div>
                                        </div>
                                        <div className="flex justify-between items-center gap-2">
                                            <span className="text-sm font-semibold text-slate-600 whitespace-nowrap flex-shrink-0">
                                                {service.totalAmount ? `S/ ${service.totalAmount.toFixed(2)}` : '\u00A0'}
                                            </span>
                                            <span className="text-xs text-slate-500 font-medium truncate min-w-0 text-right">
                                                {service.district}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex-shrink-0 pt-1 text-slate-500">
                                    {isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
                                </div>
                            </div>
                        </div>
                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-96' : 'max-h-0'}`}>
                            <div className="border-t border-slate-200/70 mx-3"></div>
                            <div className="p-3 pt-2 text-sm text-slate-600 space-y-2">
                                <p><strong>Servicio:</strong> {service.serviceType}</p>
                                <p className={`font-medium ${assignedWorkers.length > 0 ? 'text-green-700' : 'text-amber-600'}`}>
                                    <strong>Asignado a:</strong> {assignedWorkers.length > 0 ? assignedWorkers.map(w => w.name).join(', ') : 'Sin asignar'}
                                </p>
                                {operationNumbers && <p><strong>Op:</strong> {operationNumbers}</p>}
                                {hasRemainingBalance && <p className="text-amber-700 font-semibold">Resta: S/ {remaining.toFixed(2)}</p>}
                                <div className="flex flex-col pt-2 mt-2 border-t border-slate-100">
                                    <div className="flex items-center gap-1">
                                        <button onClick={(e) => { e.stopPropagation(); openEditServiceModal(service); }} className="p-1.5 bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={isAppReadOnly && !isFinishedOrCancelled} title={isFinishedOrCancelled ? 'Ver Detalles' : 'Editar'}><PencilIcon /></button>
                                        <button onClick={(e) => { e.stopPropagation(); requestRescheduleService(service); }} className="p-1.5 bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={isAppReadOnly || isFinishedOrCancelled} title="Reprogramar"><ArrowPathIcon /></button>
                                        <button onClick={(e) => { e.stopPropagation(); requestCancelService(service); }} className="p-1.5 bg-slate-100 text-slate-600 hover:text-red-600 hover:bg-red-100 rounded-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={isAppReadOnly || isFinishedOrCancelled} title="Cancelar"><NoSymbolIcon /></button>
                                        <button onClick={(e) => { e.stopPropagation(); deleteService(service); }} className="p-1.5 bg-slate-100 text-slate-600 hover:text-red-600 hover:bg-red-100 rounded-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={isAppReadOnly && !isFinishedOrCancelled} title="Eliminar"><TrashIcon /></button>
                                    </div>
                                    <div className="mt-2">
                                      <button onClick={(e) => { e.stopPropagation(); generateAssignmentMessage(service); }} className="w-full text-xs bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-md py-1 px-2 disabled:opacity-50 disabled:cursor-not-allowed" disabled={isFinishedOrCancelled || assignedWorkers.length === 0}>Generar Mensaje</button>
                                    </div>
                                </div>

                                {!isFinishedOrCancelled && getServiceDisplayInfo(service).statusText === 'HOY' && (
                                    <div className="mt-2 pt-2 border-t border-slate-100">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); markServiceAsFinished(service.id); }}
                                            disabled={hasRemainingBalance || isAppReadOnly}
                                            className="w-full text-sm bg-green-100 text-green-700 hover:bg-green-200 rounded-md py-1.5 px-2 flex items-center justify-center gap-2 font-semibold disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
                                            title={hasRemainingBalance ? "Debe registrar el pago completo primero" : "Marcar servicio como terminado"}
                                        >
                                            <CheckCircleIcon />
                                            <span>Marcar como Terminado</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-auto pt-3">
                <button 
                  onClick={() => openServiceModal(date)}
                  className={`w-full bg-primary-light/10 text-primary-dark px-3 py-2 rounded-lg hover:bg-primary-light/20 transition-colors flex items-center justify-center gap-2 text-sm font-semibold border border-dashed border-primary-light ${isDayFull || isAppReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isDayFull || isAppReadOnly}
                  title={isDayFull ? "Todos los cupos disponibles están asignados" : "Agregar nuevo servicio"}
                >
                  <PlusIcon />
                  <span>{isDayFull ? 'Día Completo' : 'Agregar'}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <AvailabilityModal
        isOpen={isAvailabilityModalOpen}
        onClose={() => setAvailabilityModalOpen(false)}
        workers={workers}
        availability={availability}
        onSave={setAvailability}
        weekDates={weekDates}
      />

      {shouldModalBeOpen && (
        <ServiceModal
          isOpen={shouldModalBeOpen}
          onClose={handleCloseServiceModal}
          workers={workers}
          availability={availability}
          addService={addService}
          updateService={updateService}
          selectedDate={selectedDate}
          serviceToEdit={editingService}
          serviceToReschedule={serviceToReschedule}
          assignedWorkerIdsOnDate={assignedWorkerIdsOnDate}
          workerServiceCounts={workerServiceCounts}
          userRole={userRole}
        />
      )}
      
      {isMessageModalOpen && (
        <MessageModal
          isOpen={isMessageModalOpen}
          onClose={() => setMessageModalOpen(false)}
          title={modalContent.title}
          message={modalContent.message}
        />
      )}
    </div>
  );
};

export default WeeklySchedule;