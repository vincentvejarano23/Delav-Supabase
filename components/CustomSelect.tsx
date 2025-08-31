import React, { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon } from './icons';

interface CustomSelectProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const CustomSelect: React.FC<CustomSelectProps> = ({ options, value, onChange, placeholder = 'Seleccionar...' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  const handleOptionClick = (option: string) => {
    onChange(option);
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative mt-1" ref={selectRef}>
      <button
        type="button"
        className="w-full border-slate-300 rounded-lg shadow-sm p-2 bg-white text-slate-900 focus:ring-primary focus:border-primary transition text-left flex justify-between items-center border"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={value ? 'text-slate-900' : 'text-slate-500'}>
          {value || placeholder}
        </span>
        <ChevronDownIcon />
      </button>

      {isOpen && (
        <ul className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm custom-scrollbar">
          {options.map((option) => (
            <li
              key={option}
              className={`cursor-pointer select-none relative py-2 pl-3 pr-9 ${value === option ? 'text-white bg-primary' : 'text-slate-900 hover:bg-slate-100'}`}
              onClick={() => handleOptionClick(option)}
            >
              <span className={`block truncate ${value === option ? 'font-semibold' : 'font-normal'}`}>
                {option}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default CustomSelect;