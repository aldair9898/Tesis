'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

type ItemsPerPageSelectorProps = {
  value: number;
  onChange: (value: number) => void;
};

export function ItemsPerPageSelector({ value, onChange }: ItemsPerPageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const options = [5, 10, 25];

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 px-2 py-0 text-sm bg-transparent text-foreground cursor-pointer focus:outline-none hover:opacity-70 transition-opacity"
      >
        {value}
        <ChevronDown className="h-4 w-4 text-gray-600" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-16">
          {options.map((option) => (
            <button
              key={option}
              onClick={() => {
                onChange(option);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 transition-colors ${
                value === option ? 'bg-gray-100' : ''
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
