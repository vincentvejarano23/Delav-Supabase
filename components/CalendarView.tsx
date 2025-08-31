import React, { useState, useMemo, useEffect } from 'react';
import { Service, Worker, UserProfile } from '../types';
import ServiceModal from './ServiceModal';
import { PencilIcon, TrashIcon, NoSymbolIcon, ArrowPathIcon } from './icons';
import { PERUVIAN_HOLIDAYS_2025_MAP } from '../constants';

interface CalendarViewProps {
  workers: Worker[];
  services: Service[];
  addService: (service: Omit<Service, 'id'>) => void;
  updateService: (service: Service) => void;
  deleteService: (service: Service) => void;
  requestCancelService: (service: Service) => void;
  requestRescheduleService: (service: Service) => void;
  serviceToReschedule: Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement'> | null;
  setServiceToReschedule: (serviceData: Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement'> | null) => void;
  userRole: UserProfile['role'];
}

const CalendarView: React.FC<CalendarViewProps> = ({ workers, services, addService, updateService, deleteService, requestCancelService, requestRescheduleService, serviceToReschedule, setServiceToReschedule, userRole }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [assignedWorkerIdsOnDate, setAssignedWorkerIdsOnDate] = useState<string[]>([]);
  const isReadOnly = userRole === 'visitante';

  useEffect(() => {
    if (serviceToReschedule) {
      setEditingService(null);
      setSelectedDate(null);
      setIsModalOpen(true);
    }
  }, [serviceToReschedule]);

  const firstDayOfMonth = useMemo(() => new Date(currentDate.getFullYear(), currentDate.getMonth(), 1), [currentDate]);

  const calendarDays = useMemo(() => {
    const days = [];
    const startDate = new Date(firstDayOfMonth);
    const dayOfWeek = startDate.getDay();
    const startOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Start week on Monday
    startDate.setDate(startDate.getDate() - startOffset);

    for (let i = 0; i < 42; i++) {
      days.push(new Date(startDate));
      startDate.setDate(startDate.getDate() + 1);
    }
    return days;
  }, [firstDayOfMonth]);

  const goToPrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };
  
  const formatDate = (date: Date) => date.toISOString().split('T')[0];

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setServiceToReschedule(null);
  };

  const openAddModal = (date: Date) => {
    if (isReadOnly) return;
    const dateStr = formatDate(date);
    const assignedIds = services.filter(s => s.serviceDate === dateStr).flatMap(s => s.workerIds);
    setAssignedWorkerIdsOnDate(assignedIds);
    setEditingService(null);
    setSelectedDate(dateStr);
    setServiceToReschedule(null);
    setIsModalOpen(true);
  };
  
  const openEditModal = (service: Service) => {
    const assignedIds = services.filter(s => s.serviceDate === service.serviceDate && s.id !== service.id).flatMap(s => s.workerIds);
    setAssignedWorkerIdsOnDate(assignedIds);
    setEditingService(service);
    setSelectedDate(service.serviceDate);
    setServiceToReschedule(null);
    setIsModalOpen(true);
  };

  const weekDays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md">
      <div className="flex justify-between items-center mb-4">
        <button onClick={goToPrevMonth} className="p-2 rounded-md hover:bg-slate-100">&lt;</button>
        <h2 className="text-xl font-bold text-slate-800 capitalize">
          {currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
        </h2>
        <button onClick={goToNextMonth} className="p-2 rounded-md hover:bg-slate-100">&gt;</button>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
        {weekDays.map(day => (
          <div key={day} className="text-center py-2 bg-slate-50 text-xs sm:text-sm font-bold text-slate-600">{day}</div>
        ))}
        {calendarDays.map((day, index) => {
          const dateStr = formatDate(day);
          const servicesOnDay = services.filter(s => s.serviceDate === dateStr);
          const isCurrentMonth = day.getMonth() === currentDate.getMonth();
          const isToday = formatDate(new Date()) === dateStr;
          const holidayName = day.getFullYear() === 2025 ? PERUVIAN_HOLIDAYS_2025_MAP[dateStr] : undefined;

          return (
            <div
              key={index}
              className={`p-1.5 sm:p-2 min-h-[120px] flex flex-col ${holidayName ? 'bg-teal-50' : 'bg-white'} ${isCurrentMonth ? '' : 'bg-slate-50/70 text-slate-400'} ${isReadOnly ? '' : 'cursor-pointer hover:bg-slate-50'}`}
              onClick={() => openAddModal(day)}
            >
              <div className="flex items-center self-start">
                <span className={`text-xs sm:text-sm font-semibold ${isToday ? 'bg-primary text-white rounded-full h-6 w-6 flex items-center justify-center' : ''}`}>
                  {day.getDate()}
                </span>
              </div>
              <div className="mt-1 flex-grow space-y-1.5 overflow-y-auto text-xs custom-scrollbar pr-1">
                {holidayName && (
                  <div className="text-center text-teal-800 text-xs font-semibold p-1 rounded-md truncate" title={holidayName}>
                    {holidayName}
                  </div>
                )}
                {servicesOnDay.map(service => {
                  const assignedWorkers = workers.filter(w => service.workerIds.includes(w.id));
                  return (
                     <div key={service.id} onClick={(e) => { e.stopPropagation(); openEditModal(service); }}
                       className={`p-1.5 rounded-md ${service.isCancelled || service.serviceStatus === 'Cancelado' ? 'bg-slate-200 text-slate-500' : (service.serviceStatus === 'Terminado' ? 'bg-green-100 text-green-800' : 'bg-primary-light/20 text-primary-dark hover:bg-primary-light/40')} cursor-pointer`}
                     >
                       <p className={`font-bold truncate ${service.isCancelled ? 'line-through' : ''}`}>{service.clientName}</p>
                       <p className="text-xs">{service.serviceTime}</p>
                       {assignedWorkers.length > 0 && <p className="text-xs opacity-80 truncate">{assignedWorkers.map(w => w.name).join(', ')}</p>}
                     </div>
                  )
                })}
              </div>
            </div>
          );
        })}
      </div>
       {isModalOpen && (
        <ServiceModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          workers={workers}
          availability={{}} 
          addService={addService}
          updateService={updateService}
          selectedDate={selectedDate}
          serviceToEdit={editingService}
          serviceToReschedule={serviceToReschedule}
          assignedWorkerIdsOnDate={assignedWorkerIdsOnDate}
          bypassAvailabilityCheck={true}
          userRole={userRole}
        />
      )}
    </div>
  );
};

export default CalendarView;