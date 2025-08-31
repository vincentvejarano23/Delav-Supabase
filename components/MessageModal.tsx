import React, { useState } from 'react';
import { ClipboardDocumentCheckIcon, ClipboardIcon } from './icons';

interface MessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
}

const MessageModal: React.FC<MessageModalProps> = ({ isOpen, onClose, title, message }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-3xl">&times;</button>
        </div>
        <div className="p-6">
          <div className="bg-slate-50 p-4 rounded-md border border-slate-200 relative">
            <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans">{message}</pre>
            <button
              onClick={handleCopy}
              className="absolute top-2 right-2 bg-white p-2 rounded-md border border-slate-200 shadow-sm hover:bg-slate-100"
              aria-label="Copiar al portapapeles"
            >
              {copied ? <ClipboardDocumentCheckIcon /> : <ClipboardIcon />}
            </button>
          </div>
        </div>
        <div className="p-6 bg-slate-50 flex justify-end rounded-b-lg">
          <button onClick={onClose} className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-semibold transition-colors">Cerrar</button>
        </div>
      </div>
    </div>
  );
};

export default MessageModal;