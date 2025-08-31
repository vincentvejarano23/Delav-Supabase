import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Worker } from '../types';
import { XMarkIcon } from './icons';

interface MultiSelectTagsProps {
  options: Worker[];
  selectedIds: string[];
  onChange: (selectedIds: string[]) => void;
  getDisplayValue: (option: Worker) => string;
}

const MultiSelectTags: React.FC<MultiSelectTagsProps> = ({ options, selectedIds, onChange, getDisplayValue }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});


  const selectedOptions = useMemo(() => options.filter(opt => selectedIds.includes(opt.id)), [options, selectedIds]);
  const availableOptions = useMemo(() => 
    options
      .filter(opt => !selectedIds.includes(opt.id))
      .filter(opt => opt.name.toLowerCase().includes(searchTerm.toLowerCase())),
    [options, selectedIds, searchTerm]
  );

  useEffect(() => {
    const calculatePosition = () => {
      if (isOpen && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const dropdownHeight = 240; // Corresponds to max-h-60
        
        const style: React.CSSProperties = {
            position: 'fixed',
            width: `${rect.width}px`,
            left: `${rect.left}px`,
            zIndex: 100, // Make sure it's on top
        };

        if (spaceBelow < dropdownHeight && rect.top > dropdownHeight) {
            // Not enough space below, open upwards
            style.bottom = `${window.innerHeight - rect.top}px`;
        } else {
            // Enough space below, open downwards
            style.top = `${rect.bottom + 4}px`; // 4px margin
        }
        setDropdownStyle(style);
      }
    };
    
    if (isOpen) {
        calculatePosition();
        // Add event listeners to handle scroll and resize while open
        window.addEventListener('scroll', calculatePosition, true);
        window.addEventListener('resize', calculatePosition);
    }

    // Cleanup function
    return () => {
        window.removeEventListener('scroll', calculatePosition, true);
        window.removeEventListener('resize', calculatePosition);
    };
  }, [isOpen]);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (option: Worker) => {
    onChange([...selectedIds, option.id]);
    setSearchTerm('');
    setIsOpen(false);
  };

  const handleDeselect = (optionId: string) => {
    onChange(selectedIds.filter(id => id !== optionId));
  };
  
  const handleInputClick = () => {
    setIsOpen(true);
  };

  return (
    <div className="relative mt-1" ref={containerRef}>
      <div className="flex flex-wrap gap-2 p-2 border border-slate-300 rounded-lg min-h-[42px] cursor-text" onClick={handleInputClick}>
        {selectedOptions.map(option => (
          <div key={option.id} className="bg-primary/20 text-primary-dark text-sm font-medium px-2 py-1 rounded-md flex items-center gap-1.5">
            <span>{option.name}</span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleDeselect(option.id); }}
              className="text-primary-dark hover:bg-primary/30 rounded-full"
            >
              <XMarkIcon />
            </button>
          </div>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => {setSearchTerm(e.target.value); setIsOpen(true);}}
          onFocus={() => setIsOpen(true)}
          placeholder={selectedOptions.length > 0 ? '' : 'Buscar y seleccionar...'}
          className="flex-grow p-1 outline-none bg-transparent"
        />
      </div>
      
      {isOpen && (
        <ul style={dropdownStyle} className="bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm custom-scrollbar">
          {availableOptions.length > 0 ? availableOptions.map(option => (
            <li
              key={option.id}
              className="cursor-pointer select-none relative py-2 pl-3 pr-9 text-slate-900 hover:bg-slate-100"
              onClick={() => handleSelect(option)}
            >
              <span className="block truncate font-normal">
                {getDisplayValue(option)}
              </span>
            </li>
          )) : (
            <li className="select-none relative py-2 pl-3 pr-9 text-slate-500">No hay opciones disponibles</li>
          )}
        </ul>
      )}
    </div>
  );
};

export default MultiSelectTags;
