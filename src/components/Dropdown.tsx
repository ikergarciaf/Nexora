import { useState, useRef, useEffect, memo, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface DropdownProps {
  label: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

const Dropdown = memo(function Dropdown({ label, children, align = 'left', className = '' }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); } }}
      >
        {label}
      </div>
      {open && (
        <div
          role="menu"
          className={`absolute top-full mt-1 w-48 rounded-md shadow-lg border z-50 py-1 animate-in fade-in zoom-in-95 bg-white border-gray-200 dark:bg-[#1e293b] dark:border-[#334155] ${align === 'right' ? 'right-0' : 'left-0'}`}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
});

export const DropdownItem = memo(function DropdownItem({ onClick, children, className = '' }: { onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`w-full text-left px-4 py-1.5 text-[13px] text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#334155] dark:hover:text-white ${className}`}
    >
      {children}
    </button>
  );
});

interface SelectDropdownProps<T extends string> {
  value: T;
  options: T[];
  onChange: (value: T) => void;
  align?: 'left' | 'right';
  className?: string;
  renderLabel?: (value: T) => ReactNode;
}

export function SelectDropdown<T extends string>({ value, options, onChange, align = 'left', className = '', renderLabel }: SelectDropdownProps<T>) {
  return (
    <Dropdown label={
      <span className="flex items-center gap-1 text-[13px] font-medium">
        {renderLabel ? renderLabel(value) : value} <ChevronDown className="w-3.5 h-3.5" />
      </span>
    } align={align} className={className}>
      {options.map(option => (
        <DropdownItem key={option} onClick={() => onChange(option)}>
          {option}
        </DropdownItem>
      ))}
    </Dropdown>
  );
}

export default Dropdown;
