import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  show: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  tamanho?: 'sm' | 'lg' | 'xl';
}

export default function Modal({ show, title, onClose, children, rodape, tamanho }: ModalProps) {
  const caixa = useRef<HTMLDivElement>(null);
  const fechar = useRef(onClose);

  useEffect(() => {
    fechar.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!show) return;
    caixa.current?.focus();
    const aoPressionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar.current();
    };
    document.addEventListener('keydown', aoPressionar);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', aoPressionar);
      document.body.classList.remove('modal-open');
    };
  }, [show]);

  if (!show) return null;

  return (
    <div
      className="modal d-block modal-shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${tamanho ? `modal-${tamanho}` : ''}`}>
        <div ref={caixa} tabIndex={-1} className="modal-content" role="dialog" aria-modal="true" aria-labelledby="titulo-modal">
          <div className="modal-header">
            <h2 id="titulo-modal" className="modal-title">
              {title}
            </h2>
            <button type="button" className="icon-btn" aria-label="Fechar" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
          <div className="modal-body">{children}</div>
          {rodape && <div className="modal-footer">{rodape}</div>}
        </div>
      </div>
    </div>
  );
}
