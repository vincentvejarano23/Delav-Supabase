import React, { useState, useEffect } from 'react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmationText: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message, confirmationText }) => {
  const [input, setInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      setInput(''); // Reset input on open
    }
  }, [isOpen]);
  
  if (!isOpen) return null;

  const isConfirmed = input === confirmationText;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" aria-modal="true" role="dialog">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-error">{title}</h2>
        </div>
        <div className="p-6 space-y-4">
            <p className="text-sm text-slate-600">{message}</p>
            <div>
                <label htmlFor="confirmation_text" className="block text-sm font-medium text-slate-700 mb-1">
                    Escribe "<strong className="text-slate-900">{confirmationText}</strong>" para confirmar.
                </label>
                <input
                    id="confirmation_text"
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-error focus:border-error transition"
                    autoComplete="off"
                />
            </div>
        </div>
        <div className="p-4 bg-slate-50 flex justify-end gap-4 rounded-b-lg">
          <button 
            type="button" 
            onClick={onClose} 
            className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 font-semibold transition-colors"
          >
            Cancelar
          </button>
          <button 
            type="button"
            onClick={onConfirm}
            disabled={!isConfirmed}
            className="bg-error text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed font-semibold"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;