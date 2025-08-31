import React, { useState } from 'react';
import { Worker, UserProfile } from '../types';
import { UserPlusIcon, TrashIcon } from './icons';

interface WorkerManagementProps {
  workers: Worker[];
  addWorker: (name: string) => void;
  deleteWorker: (worker: Worker) => void;
  userRole: UserProfile['role'];
}

const WorkerManagement: React.FC<WorkerManagementProps> = ({ workers, addWorker, deleteWorker, userRole }) => {
  const [newWorkerName, setNewWorkerName] = useState('');
  const isReadOnly = userRole === 'visitante';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    addWorker(newWorkerName);
    setNewWorkerName('');
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-md max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-4 text-slate-800">Lista de Personal</h2>
      <form onSubmit={handleSubmit} className="flex gap-4 mb-6 pb-6 border-b border-slate-200">
        <input
          type="text"
          value={newWorkerName}
          onChange={(e) => setNewWorkerName(e.target.value)}
          placeholder="Nombre del nuevo trabajador"
          className="flex-grow p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition bg-white text-slate-900"
          disabled={isReadOnly}
        />
        <button
          type="submit"
          className="bg-primary hover:bg-primary-dark text-white px-5 py-2 rounded-lg transition-colors flex items-center gap-2 disabled:bg-slate-400 disabled:cursor-not-allowed font-semibold"
          disabled={!newWorkerName.trim() || isReadOnly}
        >
          <UserPlusIcon />
          <span>Agregar</span>
        </button>
      </form>
      <div className="space-y-3">
        {workers.length > 0 ? (
          workers.map((worker) => (
            <div
              key={worker.id}
              className="flex justify-between items-center p-4 bg-slate-50 rounded-lg border border-slate-200 hover:shadow-sm hover:border-primary-light transition-all duration-200"
            >
              <span className="font-medium text-slate-700">{worker.name}</span>
              <button
                onClick={() => deleteWorker(worker)}
                className="text-slate-500 hover:text-error p-2 rounded-full hover:bg-red-100 transition-colors disabled:text-slate-300 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                aria-label={`Eliminar a ${worker.name}`}
                disabled={isReadOnly}
              >
                <TrashIcon />
              </button>
            </div>
          ))
        ) : (
          <p className="text-center text-slate-500 py-4">No hay personal registrado.</p>
        )}
      </div>
    </div>
  );
};

export default WorkerManagement;