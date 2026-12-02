import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { rotuloPerfil, useSessaoAtiva, useSessao } from '../contexts/sessao';
import { notificacaoService } from '../services/notificacaoService';
import type { ContextoLayout } from './contextoLayout';
import { menusPorPerfil } from './menus';

export default function LayoutPrincipal() {
  const sessao = useSessaoAtiva();
  const { sair } = useSessao();
  const local = useLocation();
  const navegar = useNavigate();
  const [menuAberto, setMenuAberto] = useState(false);
  const [naoLidas, setNaoLidas] = useState(0);
  const [versaoNotificacoes, setVersaoNotificacoes] = useState(0);
  const contexto = useMemo<ContextoLayout>(() => ({ atualizarNaoLidas: () => setVersaoNotificacoes((v) => v + 1) }), []);

  const itens = menusPorPerfil[sessao.usuario.perfil];
  const atual = itens.find((item) => item.caminho === local.pathname);

  useEffect(() => {
    let ativo = true;
    notificacaoService
      .contarNaoLidas(sessao.usuario.id)
      .then((total) => {
        if (ativo) setNaoLidas(total);
      })
      .catch(() => {
        if (ativo) setNaoLidas(0);
      });
    return () => {
      ativo = false;
    };
  }, [sessao.usuario.id, local.pathname, versaoNotificacoes]);

  function sairDoSistema() {
    sair();
    navegar('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <Sidebar
        itens={itens}
        rotuloPerfil={`Área do ${rotuloPerfil[sessao.usuario.perfil].toLowerCase()}`}
        aberta={menuAberto}
        aoNavegar={() => setMenuAberto(false)}
      />
      <div className="main-shell">
        <Navbar
          tituloPagina={atual?.rotulo ?? 'Detalhes'}
          nomeUsuario={sessao.usuario.nome}
          perfil={rotuloPerfil[sessao.usuario.perfil]}
          naoLidas={naoLidas}
          aoAlternarMenu={() => setMenuAberto(!menuAberto)}
          aoSair={sairDoSistema}
        />
        <main className="main-content">
          <Outlet context={contexto} />
          <footer>
            bancatcc. <span>Do PDF à defesa, tudo em um só lugar.</span>
            <span>Sistema de agendamento de bancas</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
