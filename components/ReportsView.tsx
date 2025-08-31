import React, { useState, useMemo } from 'react';
import { Service, Worker, UserProfile } from '../types';

interface ReportsViewProps {
  workers: Worker[];
  services: Service[];
  updateService: (service: Service) => void;
  userRole: UserProfile['role'];
}

const ReportsView: React.FC<ReportsViewProps> = ({ workers, services, updateService, userRole }) => {
  const [copySuccess, setCopySuccess] = useState('');
  const [editingCell, setEditingCell] = useState<{ serviceId: string; column: string } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const isReadOnly = userRole === 'visitante';

  const sortedServices = useMemo(() => {
    // No filtering, show all services including cancelled ones.
    return [...services].sort((a, b) => {
        const dateA = new Date(a.serviceDate).getTime();
        const dateB = new Date(b.serviceDate).getTime();
        if (dateB !== dateA) {
            return dateB - dateA;
        }
        // If dates are the same, sort by time
        return (a.serviceTime || '').localeCompare(b.serviceTime || '');
    });
  }, [services]);

  const copyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopySuccess('¡Copiado!');
      setTimeout(() => setCopySuccess(''), 1500);
    }, () => {
      setCopySuccess('Error al copiar');
      setTimeout(() => setCopySuccess(''), 1500);
    });
  };

  const handleDoubleClick = (service: Service, column: string) => {
    if (isReadOnly || service.isCancelled || service.serviceStatus === 'Cancelado') return; // Don't allow editing
    const isEditable = ['MO', 'Estado MO', 'Estado Ss', 'Ganancia'].includes(column);
    if (!isEditable) return;
    
    let currentValue = '';
    if (column === 'MO') {
        currentValue = service.workerPay?.toString() || '';
    } else if (column === 'Estado MO') {
        currentValue = service.workerPaymentStatus || 'Pendiente';
    } else if (column === 'Estado Ss') {
        currentValue = service.reportStatusSs || '';
    } else if (column === 'Ganancia') {
        currentValue = service.profit?.toString() || '';
    }

    setEditingCell({ serviceId: service.id, column });
    setEditValue(currentValue);
  };

  const handleUpdate = () => {
    if (!editingCell) return;

    const serviceToUpdate = services.find(s => s.id === editingCell.serviceId);
    if (!serviceToUpdate) return;

    let updatedField: Partial<Service> = {};

    if (editingCell.column === 'MO') {
        updatedField.workerPay = editValue ? parseFloat(editValue) : undefined;
    } else if (editingCell.column === 'Estado MO') {
        updatedField.workerPaymentStatus = editValue as 'Pagado' | 'Pendiente';
    } else if (editingCell.column === 'Estado Ss') {
        updatedField.reportStatusSs = editValue;
    } else if (editingCell.column === 'Ganancia') {
        updatedField.profit = editValue ? parseFloat(editValue) : undefined;
    }

    updateService({ ...serviceToUpdate, ...updatedField });
    setEditingCell(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleUpdate();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  };
  
  const columns = [
    'Mes', 'Fecha', 'Status', 'Cliente', 'Asistente', 'Servicio', 'Descripción', 'Dirección', 'Distrito', 'Monto con IGV', 
    'Número de Operación', 'Estado Ss', 'MO', 'Estado MO', 'Ganancia'
  ];

  const renderCellContent = (service: Service, column: string): string => {
    if (service.isCancelled && ['Estado Ss', 'MO', 'Estado MO', 'Ganancia', 'Monto con IGV', 'Número de Operación'].includes(column)) {
        return '---';
    }

    switch (column) {
      case 'Mes': return new Date(service.serviceDate + 'T00:00:00').toLocaleString('es-ES', { month: 'long' });
      case 'Fecha': return service.serviceDate;
      case 'Status': 
        if(service.serviceStatus === 'Terminado') return 'Terminado';
        if(service.serviceStatus === 'Cancelado') return 'Cancelado';
        if (service.isCancelled) {
          if (service.cancellationType === 'last-minute') return 'Cancelado (Urg.)';
          return 'Cancelado';
        }
        return 'Pendiente';
      case 'Cliente': return service.clientName;
      case 'Asistente':
        const assignedWorkers = workers.filter(w => service.workerIds.includes(w.id));
        return assignedWorkers.length > 0 ? assignedWorkers.map(w => w.name).join(', ') : 'N/A';
      case 'Servicio': return service.serviceType;
      case 'Descripción': return service.residenceType === 'Casa' ? 'Casa' : `Dpto ${service.departmentNumber || ''}`;
      case 'Dirección': return service.streetAddress;
      case 'Distrito': return service.district;
      case 'Monto con IGV': return service.totalAmount?.toFixed(2) || '';
      case 'Número de Operación':
        if (service.payments && service.payments.length > 0) {
            return service.payments.map(p => p.operationNumber).filter(Boolean).join(', ');
        }
        return '';
      case 'Estado Ss': return service.reportStatusSs || '';
      case 'MO': return service.workerPay?.toFixed(2) || '';
      case 'Estado MO': return service.workerPaymentStatus || '';
      case 'Ganancia': return service.profit?.toFixed(2) || '';
      default: return '';
    }
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="min-w-full divide-y divide-slate-200 border border-slate-200">
          <thead className="bg-slate-50 sticky top-0">
            <tr>
              {columns.map(col => (
                <th 
                  key={col} 
                  scope="col" 
                  className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap"
                  style={{
                    minWidth: ['MO', 'Estado MO', 'Estado Ss', 'Ganancia'].includes(col) ? '140px' : undefined
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {sortedServices.map(service => (
              <tr key={service.id} className={`${service.isCancelled || service.serviceStatus === 'Cancelado' ? 'bg-slate-100 text-slate-500' : 'text-slate-700 hover:bg-slate-50/50'}`}>
                {columns.map(col => {
                  const isEditing = editingCell?.serviceId === service.id && editingCell?.column === col;
                  const cellData = renderCellContent(service, col);
                  return (
                    <td 
                      key={col} 
                      className={`px-4 py-2.5 whitespace-nowrap text-sm relative ${isReadOnly ? '' : 'cursor-pointer'}`}
                      onClick={() => !isEditing && copyToClipboard(cellData)}
                      onDoubleClick={() => handleDoubleClick(service, col)}
                      title={isReadOnly ? '' : "Clic para copiar, doble clic para editar"}
                    >
                      {isEditing ? (
                        col === 'MO' || col === 'Ganancia' ? (
                          <input
                            type="number"
                            step="0.01"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleUpdate}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className="w-full p-1 border border-primary rounded-md"
                          />
                        ) : col === 'Estado MO' ? (
                          <select
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleUpdate}
                            autoFocus
                             className="w-full p-1 border border-primary rounded-md"
                          >
                            <option value="Pendiente">Pendiente</option>
                            <option value="Pagado">Pagado</option>
                          </select>
                        ) : col === 'Estado Ss' ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleUpdate}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className="w-full p-1 border border-primary rounded-md"
                          />
                        ) : (
                          cellData
                        )
                      ) : (
                        cellData
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {services.length === 0 && <p className="text-center text-slate-500 py-10">No hay servicios registrados para mostrar en el reporte.</p>}
      </div>

      {copySuccess && (
        <div className="fixed bottom-5 right-5 bg-slate-800 text-white py-2 px-4 rounded-lg shadow-lg animate-fade-in-out">
          {copySuccess}
        </div>
      )}
      <style>{`
        @keyframes fade-in-out {
          0%, 100% { opacity: 0; transform: translateY(10px); }
          10%, 90% { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-out {
          animation: fade-in-out 1.5s ease-in-out;
        }
        td input, td select {
            width: 100%;
            box-sizing: border-box;
            background-color: #fff;
            color: #000;
        }
      `}</style>
    </div>
  );
};

export default ReportsView;