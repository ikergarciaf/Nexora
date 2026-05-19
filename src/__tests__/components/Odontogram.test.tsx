import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Odontogram } from '../../components/specialties/Odontogram';

describe('Odontogram', () => {
  it('renders all 32 teeth', () => {
    render(<Odontogram isDarkMode={false} />);
    const allTeeth = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28,48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
    allTeeth.forEach(id => {
      expect(screen.getByText(id.toString())).toBeInTheDocument();
    });
  });

  it('shows initial empty state message', () => {
    render(<Odontogram isDarkMode={false} />);
    expect(screen.getByText('Sin pieza seleccionada')).toBeInTheDocument();
    expect(screen.getByText(/Toque un diente/)).toBeInTheDocument();
  });

  it('selects a tooth on click and shows editor', () => {
    render(<Odontogram isDarkMode={false} />);
    fireEvent.click(screen.getByText('11'));
    expect(screen.getByText('#11')).toBeInTheDocument();
    expect(screen.getByText('Pieza Seleccionada')).toBeInTheDocument();
    expect(screen.getByText('Sano')).toBeInTheDocument();
    expect(screen.getByText('Caries')).toBeInTheDocument();
    expect(screen.getByText('Obturado')).toBeInTheDocument();
    expect(screen.getByText('Ausente')).toBeInTheDocument();
    expect(screen.getByText('Absceso')).toBeInTheDocument();
  });

  it('changes tooth status and calls onChange', () => {
    const onChange = vi.fn();
    render(<Odontogram isDarkMode={false} onChange={onChange} />);
    fireEvent.click(screen.getByText('11'));
    fireEvent.click(screen.getByText('Caries'));
    expect(onChange).toHaveBeenCalledWith([{ id: 11, status: 'caries' }]);
  });

  it('updates existing tooth status', () => {
    const onChange = vi.fn();
    const { container } = render(<Odontogram isDarkMode={false} value={[{ id: 11, status: 'caries' }]} onChange={onChange} />);
    const tooth11 = container.querySelector('[class*="w-12 h-16"][class*="bg-red-50"]');
    expect(tooth11).toBeTruthy();
    if (tooth11) fireEvent.click(tooth11);
    fireEvent.click(screen.getByText('Sano'));
    expect(onChange).toHaveBeenCalledWith([{ id: 11, status: 'healthy' }]);
  });

  it('shows summary of modified teeth', () => {
    render(<Odontogram isDarkMode={false} value={[{ id: 11, status: 'caries' }, { id: 16, status: 'missing' }]} />);
    expect(screen.getByText('Resumen Clínico (2)')).toBeInTheDocument();
  });

  it('reset button shows confirm dialog', () => {
    const onChange = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<Odontogram isDarkMode={false} value={[{ id: 11, status: 'caries' }]} onChange={onChange} />);
    fireEvent.click(screen.getByText('Reiniciar'));
    expect(confirmSpy).toHaveBeenCalledWith('¿Reiniciar odontograma?');
    expect(onChange).toHaveBeenCalledWith([]);
    confirmSpy.mockRestore();
  });

  it('applies dark mode classes', () => {
    const { container } = render(<Odontogram isDarkMode={true} />);
    const mainDiv = container.firstChild as HTMLElement;
    expect(mainDiv.className).toContain('bg-slate-900');
  });

  it('applies light mode classes', () => {
    const { container } = render(<Odontogram isDarkMode={false} />);
    const mainDiv = container.firstChild as HTMLElement;
    expect(mainDiv.className).toContain('bg-white');
  });

  it('closes editor when clicking Cerrar Editor', () => {
    const onChange = vi.fn();
    render(<Odontogram isDarkMode={false} onChange={onChange} />);
    fireEvent.click(screen.getByText('11'));
    expect(screen.getByText('#11')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Cerrar Editor'));
    expect(screen.queryByText('#11')).not.toBeInTheDocument();
  });

  it('allows selecting multiple teeth sequentially', () => {
    render(<Odontogram isDarkMode={false} />);
    fireEvent.click(screen.getByText('11'));
    expect(screen.getByText('#11')).toBeInTheDocument();
    fireEvent.click(screen.getByText('26'));
    expect(screen.getByText('#26')).toBeInTheDocument();
    expect(screen.queryByText('#11')).not.toBeInTheDocument();
  });

  it('summary click selects that tooth', () => {
    const { container } = render(<Odontogram isDarkMode={false} value={[{ id: 18, status: 'caries' }]} />);
    const summaryBtns = container.querySelectorAll('button');
    const tooth18Btn = Array.from(summaryBtns).find(b => b.textContent === '18');
    expect(tooth18Btn).toBeTruthy();
    if (tooth18Btn) fireEvent.click(tooth18Btn);
    expect(screen.getByText('#18')).toBeInTheDocument();
  });
});
