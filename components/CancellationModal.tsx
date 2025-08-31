import React, { useState, useEffect } from 'react';
import { Service } from '../types';

interface CancellationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (details: { type: 'standard' | 'last-minute'; reimbursement: number }) => void;
  service: Service;
  markForClientRefund: (serviceId: string) => void;
}

const CancellationModal: React.FC<CancellationModalProps> = ({ isOpen, onClose, onConfirm, service, markForClientRefund }) => {
  const [type, setType] = useState<'standard' | 'last-minute'>('standard');
  const [reimbursement, setReimbursement] = useState('');
  const [isReimbursementFocused, setIsReimbursementFocused] = useState(false);
  const [step, setStep] = useState<'confirmRefund' | 'details'>('details');

  const paidAmount = service.payments ? service.payments.reduce((sum, p) => sum + p.amount, 0) : 0;

  useEffect(() => {
    if (isOpen) {
      // Reset state on open
      setType('standard');
      setReimbursement('');
      setIsReimbursementFocused(false);
      
      // Determine the initial step
      if (paidAmount > 0 && !service.clientRefundNeeded) {
        setStep('confirmRefund');
      } else {
        setStep('details');
      }
    }
  }, [isOpen, service, paidAmount]);
  
  if (!isOpen) return null;

  const handleConfirmRefund = () => {
    markForClientRefund(service.id);
    setStep('details');
  };

  const handleConfirmCancellation = () => {
    onConfirm({ type, reimbursement: parseFloat(reimbursement) || 0 });
  };

  const formatCurrency = (value: string) => {
    if (value === '' || value === null || value === undefined) return '';
    const num = parseFloat(value);
    if (isNaN(num)) return '';
    return `S/ ${num.toFixed(2)}`;
  };
  
  const handleCurrencyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numericValue = value.replace(/[^0-9.]/g, '');
    const parts = numericValue.split('.');
    if (parts.length > 2 || (parts[1] && parts[1].length > 2)) {
        return;
    }
    setReimbursement(numericValue);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" aria-modal="true" role="dialog">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-800">Cancelar Servicio de {service.clientName}</h2>
        </div>
        
        {step === 'confirmRefund' ? (
          <>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-700">
                <strong className="font-bold text-amber-700">AVISO:</strong> Este servicio tiene un adelanto de <strong className="font-bold">S/ {paidAmount.toFixed(2)}</strong>.
              </p>
              <p className="text-sm text-slate-600">
                Recuerda hacer el reembolso al cliente. Al continuar, el servicio se marcará como "Reembolsado". ¿Deseas continuar?
              </p>
            </div>
            <div className="p-4 bg-slate-50 flex justify-end gap-4 rounded-b-lg">
              <button 
                type="button" 
                onClick={onClose} 
                className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 font-semibold transition-colors"
              >
                Volver
              </button>
              <button 
                type="button"
                onClick={handleConfirmRefund}
                className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors font-semibold"
              >
                Continuar y Cancelar
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-6 space-y-4">
              <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                      Motivo de la cancelación
                  </label>
                  <div className="space-y-2">
                      <div className="flex items-center">
                          <input id="standard" name="cancellationType" type="radio" checked={type === 'standard'} onChange={() => setType('standard')} className="h-4 w-4 text-primary border-slate-300 focus:ring-primary" />
                          <label htmlFor="standard" className="ml-3 block text-sm font-medium text-slate-700">Cancelación Anticipada</label>
                      </div>
                      <div className="flex items-center">
                          <input id="last-minute" name="cancellationType" type="radio" checked={type === 'last-minute'} onChange={() => setType('last-minute')} className="h-4 w-4 text-primary border-slate-300 focus:ring-primary" />
                          <label htmlFor="last-minute" className="ml-3 block text-sm font-medium text-slate-700">Cancelación de Último Minuto</label>
                      </div>
                  </div>
              </div>

              {type === 'last-minute' && (
                <div>
                    <label htmlFor="reimbursement" className="block text-sm font-medium text-slate-700">
                        Reembolso de pasaje para Asistente (S/)
                    </label>
                    <input
                        id="reimbursement"
                        type="text"
                        value={isReimbursementFocused ? reimbursement : formatCurrency(reimbursement)}
                        onChange={handleCurrencyChange}
                        onFocus={() => setIsReimbursementFocused(true)}
                        onBlur={() => setIsReimbursementFocused(false)}
                        className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary transition"
                        placeholder="S/ 0.00"
                        autoComplete="off"
                    />
                    <p className="text-xs text-slate-500 mt-1">Opcional. Para cubrir gastos de pasaje del asistente.</p>
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-50 flex justify-end gap-4 rounded-b-lg">
              <button 
                type="button" 
                onClick={onClose} 
                className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 font-semibold transition-colors"
              >
                Volver
              </button>
              <button 
                type="button"
                onClick={handleConfirmCancellation}
                className="bg-error text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors font-semibold"
              >
                Confirmar Cancelación
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CancellationModal;