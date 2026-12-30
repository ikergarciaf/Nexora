import { Loader2 } from 'lucide-react';

interface LoaderProps {
  text?: string;
  className?: string;
}

export default function Loader({ text = 'Cargando...', className = '' }: LoaderProps) {
  return (
    <div className={`flex items-center justify-center py-16 ${className}`}>
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#5469d4]" />
        <span className="text-sm text-gray-500">{text}</span>
      </div>
    </div>
  );
}
