import { Link } from 'react-router-dom';
import { Bell, LogOut, Menu } from 'lucide-react';
import { iniciais } from '../utils/formatar';

interface NavbarProps {
  tituloPagina: string;
  nomeUsuario: string;
  perfil: string;
  naoLidas: number;
  aoAlternarMenu: () => void;
  aoSair: () => void;
}

export default function Navbar({ tituloPagina, nomeUsuario, perfil, naoLidas, aoAlternarMenu, aoSair }: NavbarProps) {
  return (
    <header className="navbar topbar">
      <button type="button" className="icon-btn mobile-menu" aria-label="Abrir navegação" onClick={aoAlternarMenu}>
        <Menu />
      </button>
      <span className="breadcrumb-label">
        BancaTCC <span>/</span> {tituloPagina}
      </span>
      <div className="header-actions">
        <Link to="/notificacoes" className="icon-btn sino" aria-label={`Notificações, ${naoLidas} não lidas`}>
          <Bell size={19} />
          {naoLidas > 0 && <span className="contador">{naoLidas}</span>}
        </Link>
        <div className="profile">
          <span className="avatar">{iniciais(nomeUsuario)}</span>
          <div className="profile-nome">
            <strong>{nomeUsuario}</strong>
            <small>{perfil}</small>
          </div>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={aoSair}>
            <LogOut size={14} /> Sair
          </button>
        </div>
      </div>
    </header>
  );
}
