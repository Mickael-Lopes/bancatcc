import type { ReactNode } from 'react';
import Button from './Button';
import Modal from './Modal';

interface ModalConfirmacaoProps {
  show: boolean;
  titulo: string;
  children: ReactNode;
  textoConfirmar?: string;
  processando?: boolean;
  onConfirmar: () => void;
  onClose: () => void;
}

export default function ModalConfirmacao({
  show,
  titulo,
  children,
  textoConfirmar = 'Excluir',
  processando = false,
  onConfirmar,
  onClose,
}: ModalConfirmacaoProps) {
  return (
    <Modal
      show={show}
      title={titulo}
      onClose={onClose}
      rodape={
        <>
          <Button variant="outline-secondary" onClick={onClose} disabled={processando}>
            Voltar
          </Button>
          <Button variant="danger" onClick={onConfirmar} carregando={processando}>
            {textoConfirmar}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
