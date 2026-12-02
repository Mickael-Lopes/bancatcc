import { Link, NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { GraduationCap } from 'lucide-react';

export interface ItemMenu {
  caminho: string;
  rotulo: string;
  icone: LucideIcon;
}

interface SidebarProps {
  itens: ItemMenu[];
  rotuloPerfil: string;
  aberta: boolean;
  aoNavegar: () => void;
}

export default function Sidebar({ itens, rotuloPerfil, aberta, aoNavegar }: SidebarProps) {
  return (
    <aside className={`sidebar ${aberta ? 'is-open' : ''}`}>
      <Link className="brand" to="/" onClick={aoNavegar}>
        <span>
          <GraduationCap size={23} />
        </span>
        bancatcc<span className="brand-dot">.</span>
      </Link>
      <div className="workspace-label">{rotuloPerfil}</div>
      <nav className="nav" aria-label="Navegação principal">
        {itens.map(({ caminho, rotulo, icone: Icone }) => (
          <NavLink key={caminho} to={caminho} end={caminho === '/'} onClick={aoNavegar}>
            <Icone size={18} />
            {rotulo}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="upgrade">
          <GraduationCap size={21} />
          <h3>A reta final começa aqui.</h3>
          <p>Envie o PDF, marque a defesa e acompanhe o resultado.</p>
        </div>
        <span className="sidebar-caption">Agendamento de bancas de TCC</span>
      </div>
    </aside>
  );
}
