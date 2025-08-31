import React, { useState, useEffect } from 'react';
import { Worker, Availability } from '../types';
import { WORK_DAYS } from '../constants';

interface AvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  workers: Worker[];
  availability: Availability;
  onSave: (availability: Availability) => void;
  weekDates: Date[];
}

const AvailabilityModal: React.FC<AvailabilityModalProps> = ({ isOpen, onClose, workers, availability, onSave, weekDates }) => {
  const [localAvailability, setLocalAvailability] = useState<Availability>({});
  
  useEffect(() => {
    setLocalAvailability(availability);
  }, [availability, isOpen]);

  if (!isOpen) return null;

  const formatDate = (date: Date) => date.toISOString().split('T')[0];

  const handleCheckboxChange = (workerId: string, dateStr: string, isChecked: boolean) => {
    setLocalAvailability(prev => {
      const workerAvail = prev[workerId] ? [...prev[workerId]] : [];
      if (isChecked) {
        if (!workerAvail.includes(dateStr)) {
          workerAvail.push(dateStr);
        }
      } else {
        const index = workerAvail.indexOf(dateStr);
        if (index > -1) {
          workerAvail.splice(index, 1);
        }
      }
      return { ...prev, [workerId]: workerAvail };
    });
  };

  const handleSave = () => {
    onSave(localAvailability);
    onClose();
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-800">Gestionar Disponibilidad Semanal</h2>
        </div>
        <div className="p-6 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Personal</th>
                {weekDates.map(date => (
                  <th key={formatDate(date)} className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                    {date.toLocaleDateString('es-ES', { weekday: 'short' })}
                    <br />
                    {date.toLocaleDateString('es-ES', { day: '2-digit' })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {workers.map(worker => (
                <tr key={worker.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{worker.name}</td>
                  {weekDates.map(date => {
                    const dateStr = formatDate(date);
                    const isAvailable = localAvailability[worker.id]?.includes(dateStr) || false;
                    return (
                      <td key={dateStr} className="px-6 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={isAvailable}
                          onChange={(e) => handleCheckboxChange(worker.id, dateStr, e.target.checked)}
                          className="h-5 w-5 text-primary border-slate-300 rounded focus:ring-primary"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {workers.length === 0 && <p className="text-center text-slate-500 py-6">Agregue personal para gestionar su disponibilidad.</p>}
        </div>
        <div className="p-6 bg-slate-50 flex justify-end gap-4 rounded-b-lg">
          <button type="button" onClick={onClose} className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 font-semibold transition-colors">Cancelar</button>
          <button onClick={handleSave} className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-semibold transition-colors">Guardar Cambios</button>
        </div>
      </div>
    </div>
  );
};

export default AvailabilityModal;