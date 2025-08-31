import React, { useState, useMemo } from 'react';
import { Worker, Service } from '../types';
import MessageModal from './MessageModal';
import { ClipboardDocumentListIcon } from './icons';

interface PayrollReportProps {
  workers: Worker[];
  services: Service[];
  weekStart: Date;
}

const PayrollReport: React.FC<PayrollReportProps> = ({ workers, services, weekStart }) => {
  const [isMessageModalOpen, setMessageModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  
  // The payroll period is from Saturday of the previous week to Friday of the current week.
  const payrollStartDate = useMemo(() => {
    const start = new Date(weekStart); // weekStart is Monday
    start.setDate(start.getDate() - 2); // Monday - 2 days = Saturday
    return start;
  }, [weekStart]);

  const payrollEndDate = useMemo(() => {
    const end = new Date(weekStart); // weekStart is Monday
    end.setDate(end.getDate() + 4); // Monday + 4 days = Friday
    return end;
  }, [weekStart]);

  const servicesInPeriod = useMemo(() => {
    const startStr = payrollStartDate.toISOString().split('T')[0];
    const endStr = payrollEndDate.toISOString().split('T')[0];
    return services.filter(s => s.serviceDate >= startStr && s.serviceDate <= endStr && s.workerIds.length > 0);
  }, [services, payrollStartDate, payrollEndDate]);

  const payrollData = useMemo(() => {
    const data = workers.map(worker => {
        const workerServices = servicesInPeriod.filter(s => !s.isCancelled && s.workerIds.includes(worker.id));
        const lastMinuteCancellations = servicesInPeriod.filter(s => s.isCancelled && s.cancellationType === 'last-minute' && s.workerIds.includes(worker.id));

        const totalReimbursement = lastMinuteCancellations.reduce((sum, s) => sum + (s.reimbursement || 0), 0);
        
        const serviceTypes = workerServices.map(s => s.serviceType).reduce((acc, type) => {
            acc[type] = (acc[type] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return {
            workerId: worker.id,
            workerName: worker.name,
            totalServices: workerServices.length,
            totalReimbursement,
            serviceDetails: Object.entries(serviceTypes).map(([type, count]) => `${count} ${type}`).join(', ')
        };
    }).filter(data => data.totalServices > 0 || data.totalReimbursement > 0);

    return data.sort((a,b) => b.totalServices - a.totalServices);
  }, [workers, servicesInPeriod]);

  const generatePayrollMessage = () => {
    const startFormatOptions: Intl.DateTimeFormatOptions = { day: 'numeric' };
    // If the start and end dates are in different months, show the month for the start date as well.
    if (payrollStartDate.getMonth() !== payrollEndDate.getMonth()) {
        startFormatOptions.month = 'long';
    }
    
    const weekStartStr = payrollStartDate.toLocaleDateString('es-ES', startFormatOptions);
    const weekEndStr = payrollEndDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

    let msg = `Semana del ${weekStartStr} al ${weekEndStr}\n\n`;
    payrollData.forEach(data => {
      msg += `${data.workerName} ${data.totalServices} servicio${data.totalServices !== 1 ? 's' : ''}`;
      if (data.totalReimbursement > 0) {
        msg += ` + S/ ${data.totalReimbursement.toFixed(2)} (pasaje)`;
      }
      msg += `\n`;
    });
    setMessage(msg);
    setMessageModalOpen(true);
  };
  
  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-slate-800">
          Resumen de Pagos
        </h2>
        <button 
          onClick={generatePayrollMessage}
          className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2 font-semibold"
        >
          <ClipboardDocumentListIcon />
          <span>Generar Mensaje de Pago</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Trabajador</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Total de Servicios</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Reembolsos (Pasaje)</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Detalles de Servicios</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {payrollData.length > 0 ? payrollData.map(data => (
              <tr key={data.workerId} className="hover:bg-slate-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{data.workerName}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 font-medium text-center">{data.totalServices}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                  {data.totalReimbursement > 0 ? `S/ ${data.totalReimbursement.toFixed(2)}` : 'S/ 0.00'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{data.serviceDetails || 'N/A'}</td>
              </tr>
            )) : (
              <tr>
                <td colSpan={4} className="text-center py-10 text-slate-500">No hay servicios completados en este período.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isMessageModalOpen && (
        <MessageModal
          isOpen={isMessageModalOpen}
          onClose={() => setMessageModalOpen(false)}
          title="Mensaje de Resumen de Pagos"
          message={message}
        />
      )}
    </div>
  );
};

export default PayrollReport;